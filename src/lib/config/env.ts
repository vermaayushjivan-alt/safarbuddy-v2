/**
 * Environment Variables Configuration
 * 
 * WHY IT EXISTS:
 * - Validates all required environment variables at build/startup time
 * - Provides type-safe access to environment variables
 * - Prevents runtime errors from missing configuration
 * 
 * RESPONSIBILITY:
 * - Define and validate all environment variables
 * - Export typed env object for use throughout the app
 * 
 * SERVER/CLIENT: Server-only (contains secrets)
 * 
 * USED BY: All modules that need configuration (auth, payments, email, etc.)
 */

import { z } from 'zod';

/**
 * Server-side environment variables schema
 * These are only available on the server
 */
const serverEnvSchema = z.object({
  // Node
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  
  // Database
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  // GOLIVE-11: optional PEM of Supabase's CA; when set, DB TLS is verified.
  DATABASE_SSL_CA: z.string().optional(),
  
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('Invalid Supabase URL'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, 'Supabase anon key is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  
  // Cashfree
  CASHFREE_APP_ID: z.string().optional(),
  CASHFREE_SECRET_KEY: z.string().optional(),
  CASHFREE_API_VERSION: z.string().default('2023-08-01'),

  // GOLIVE-03: shared secret for /api/public/cron/reconcile-payments.
  // Optional: if unset, that endpoint stays switched off (RULE 30).
  CRON_SECRET: z.string().min(16).optional(),
  
  // Email (EMAIL-DOMAIN-01 — see src/lib/notifications/email.config.ts and
  // email.client.ts). All optional: with none of the provider credentials set,
  // sendEmail() returns { success: false } instead of throwing (RULE 30).
  //
  // FROM_EMAIL is deliberately NOT validated with .email(): it normally holds
  // a display name ("Chalfirr Travels <info@chalfirrtravels.com>"), which
  // z.string().email() would reject and crash startup.
  FROM_EMAIL: z.string().optional(), // default: Chalfirr Travels <info@chalfirrtravels.com>
  ADMIN_EMAIL: z.string().optional(), // default: info@chalfirrtravels.com (comma-separate for several)
  EMAIL_PROVIDER: z.enum(['smtp', 'resend', 'gmail']).optional(),

  // Nodemailer SMTP (e.g. Hostinger / Zoho / Google Workspace for info@chalfirrtravels.com)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_SECURE: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),

  // Resend (needs chalfirrtravels.com verified in Resend to send from it)
  RESEND_API_KEY: z.string().optional(),

  // Legacy Gmail SMTP (CONTACT-01 interim provider) — still supported.
  GMAIL_USER: z.string().optional(),
  GMAIL_APP_PASSWORD: z.string().optional(),
  
  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  
  // AI
  OPENAI_API_KEY: z.string().optional(),

  // CHAT-02 Step 1 — homepage AI assistant widget (src/app/actions/ai-assistant.actions.ts).
  // Optional, same RULE 30 pattern as the email settings above: if
  // unset, the widget still renders but replies with a graceful
  // "assistant not configured" message instead of throwing.
  ANTHROPIC_API_KEY: z.string().optional(),

  // CHAT-03 — the homepage assistant now runs on Google Gemini
  // (Google AI Studio key). Both optional (RULE 30): no key = the widget
  // replies "not set up yet". GEMINI_MODEL lets the model be changed in
  // Vercel without a code change (default gemini-2.5-flash).
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),

  // LAUNCH-02 — Cloudflare Turnstile CAPTCHA (signup + /list-your-property).
  // Both optional (RULE 30): if the secret is unset the server-side check is
  // skipped with a logged warning; if the site key is unset no widget renders.
  TURNSTILE_SECRET_KEY: z.string().optional(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),
});

/**
 * Client-side environment variables schema
 * Only NEXT_PUBLIC_ prefixed variables are available on the client
 */
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().default('Chalfirr'),
  NEXT_PUBLIC_APP_URL: z.string().url().default('http://localhost:3000'),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_CASHFREE_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  NEXT_PUBLIC_GOOGLE_MAPS_KEY: z.string().optional(),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),
});

/**
 * Validate and parse environment variables
 */
function validateEnv() {
  // On the server, validate all variables
  if (typeof window === 'undefined') {
    const parsed = serverEnvSchema.safeParse(process.env);
    
    if (!parsed.success) {
      console.error('❌ Invalid environment variables:');
      console.error(parsed.error.flatten().fieldErrors);
      throw new Error('Invalid environment variables');
    }
    
    return parsed.data;
  }
  
  // On the client, only validate public variables
  const parsed = clientEnvSchema.safeParse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_CASHFREE_ENV: process.env.NEXT_PUBLIC_CASHFREE_ENV,
    NEXT_PUBLIC_GOOGLE_MAPS_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY,
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
  });
  
  if (!parsed.success) {
    console.error('❌ Invalid client environment variables');
    throw new Error('Invalid client environment variables');
  }
  
  return parsed.data;
}

/**
 * Validated environment variables
 * Use this instead of process.env directly
 */
export const env = validateEnv();

/**
 * Type-safe environment variable access
 */
export type Env = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;
