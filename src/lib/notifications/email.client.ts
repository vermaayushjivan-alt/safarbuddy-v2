import nodemailer, { type Transporter } from 'nodemailer';
import { Resend } from 'resend';
import {
  extractEmailAddress,
  getFromEmail,
  splitAddresses,
} from './email.config';

// EMAIL-DOMAIN-01: provider-agnostic sender. sendEmail()'s interface is
// unchanged, so dispatch.ts and every other caller keep working as before.
//
// The sender is always FROM_EMAIL (default "Chalfirr Travels
// <info@chalfirrtravels.com>", see email.config.ts) — nothing here hardcodes
// a Gmail address any more.
//
// Provider selection (first match wins):
//   1. EMAIL_PROVIDER=smtp | resend | gmail   (explicit override)
//   2. SMTP_HOST + SMTP_USER + SMTP_PASS      -> "smtp"   (Nodemailer, any SMTP
//                                                host: Hostinger, Zoho, Google
//                                                Workspace, SES, ...)
//   3. GMAIL_USER + GMAIL_APP_PASSWORD        -> "gmail"  (previous behaviour)
//   4. RESEND_API_KEY                         -> "resend" (needs chalfirrtravels.com
//                                                verified in Resend)
//
// Env vars read here (all optional individually, see .env.example):
//   EMAIL_PROVIDER, SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS,
//   RESEND_API_KEY, GMAIL_USER, GMAIL_APP_PASSWORD, FROM_EMAIL.
//
// Reads process.env directly (same pattern as cashfree.client.ts).
//
// Every caller must handle sendEmail() returning { success: false } — this
// must never throw into a caller that isn't expecting it (see dispatch.ts).

export interface SendEmailInput {
  // One address, or several separated by commas (ADMIN_EMAIL may hold a list).
  to: string;
  subject: string;
  html: string;
  // CUSTOMER-NOTIFY-01: lets a caller attach the invoice PDF directly to the
  // customer's confirmation email (guest-checkout customers have no other way
  // to get the invoice).
  attachments?: { filename: string; content: Buffer; contentType?: string }[];
}

export type SendEmailResult =
  | { success: true }
  | { success: false; error: string };

export type EmailProvider = 'smtp' | 'resend' | 'gmail';

const PROVIDERS: readonly EmailProvider[] = ['smtp', 'resend', 'gmail'];

function envValue(name: string): string | undefined {
  const v = (process.env[name] ?? '').trim().replace(/^["']+|["']+$/g, '').trim();
  return v.length > 0 ? v : undefined;
}

function isConfigured(provider: EmailProvider): boolean {
  switch (provider) {
    case 'smtp':
      return !!(envValue('SMTP_HOST') && envValue('SMTP_USER') && envValue('SMTP_PASS'));
    case 'gmail':
      return !!(envValue('GMAIL_USER') && envValue('GMAIL_APP_PASSWORD'));
    case 'resend':
      return !!envValue('RESEND_API_KEY');
  }
}

/** Which provider will be used right now, or null when none is configured. */
export function resolveEmailProvider(): EmailProvider | null {
  const forced = envValue('EMAIL_PROVIDER')?.toLowerCase();
  if (forced) {
    if ((PROVIDERS as readonly string[]).includes(forced)) {
      return isConfigured(forced as EmailProvider) ? (forced as EmailProvider) : null;
    }
    console.error(
      `[email] EMAIL_PROVIDER="${forced}" is not one of smtp | resend | gmail — ignoring it`
    );
  }
  if (isConfigured('smtp')) return 'smtp';
  if (isConfigured('gmail')) return 'gmail';
  if (isConfigured('resend')) return 'resend';
  return null;
}

/**
 * Nodemailer transporter for the "smtp" and "gmail" providers (null for
 * "resend" / unconfigured). Exported so the auto-publish cron can reuse the
 * exact same credentials with a connection pool.
 */
export function createSmtpTransporter(options?: {
  pool?: boolean;
  maxConnections?: number;
}): Transporter | null {
  const provider = resolveEmailProvider();
  const pool = options?.pool
    ? { pool: true, maxConnections: options.maxConnections ?? 3 }
    : {};

  if (provider === 'smtp') {
    const port = Number(envValue('SMTP_PORT')) || 465;
    const secureRaw = envValue('SMTP_SECURE')?.toLowerCase();
    // Port 465 = implicit TLS (secure: true). 587/25 = STARTTLS (secure: false).
    const secure = secureRaw ? secureRaw === 'true' || secureRaw === '1' : port === 465;
    return nodemailer.createTransport({
      host: envValue('SMTP_HOST'),
      port,
      secure,
      auth: { user: envValue('SMTP_USER'), pass: envValue('SMTP_PASS') },
      ...pool,
    });
  }

  if (provider === 'gmail') {
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user: envValue('GMAIL_USER'), pass: envValue('GMAIL_APP_PASSWORD') },
      ...pool,
    });
  }

  return null;
}

export async function sendEmail(
  input: SendEmailInput
): Promise<SendEmailResult> {
  const provider = resolveEmailProvider();

  if (!provider) {
    return {
      success: false,
      error:
        'No email provider configured. Set SMTP_HOST/SMTP_USER/SMTP_PASS, or RESEND_API_KEY, or GMAIL_USER/GMAIL_APP_PASSWORD (see .env.example).',
    };
  }

  const from = getFromEmail();
  const replyTo = extractEmailAddress(from);

  try {
    if (provider === 'resend') {
      const resend = new Resend(envValue('RESEND_API_KEY'));
      const { error } = await resend.emails.send({
        from,
        to: splitAddresses(input.to),
        reply_to: replyTo,
        subject: input.subject,
        html: input.html,
        attachments: input.attachments?.map((a) => ({
          filename: a.filename,
          content: a.content,
        })),
      });
      if (error) {
        return { success: false, error: `${error.name}: ${error.message}` };
      }
      return { success: true };
    }

    const transporter = createSmtpTransporter();
    if (!transporter) {
      return { success: false, error: `Could not create a ${provider} transporter.` };
    }

    await transporter.sendMail({
      from,
      replyTo,
      to: input.to,
      subject: input.subject,
      html: input.html,
      attachments: input.attachments,
    });

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : `Unknown error sending email via ${provider}`,
    };
  }
}
