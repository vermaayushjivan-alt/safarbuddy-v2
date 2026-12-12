// ROOT PATH: src/lib/notifications/email.config.ts
//
// Single source of truth for WHO emails come from and WHERE admin alerts go.
// Every email path (booking confirmations, hotel/vendor alerts, enquiry and
// support alerts, refund emails, campaigns, the auto-publish cron) reads these
// two helpers instead of hardcoding a Gmail address or reading an env var
// directly.
//
// Vercel env vars:
//   FROM_EMAIL   sender shown to the recipient. Default below.
//                Accepts "Name <addr@domain>" or a bare address.
//   ADMIN_EMAIL  where owner/admin alerts are delivered. Default below.
//                Several addresses can be comma-separated.

export const DEFAULT_FROM_EMAIL = 'Chalfirr Travels <info@chalfirrtravels.com>';
export const DEFAULT_ADMIN_EMAIL = 'info@chalfirrtravels.com';

// Vercel values sometimes arrive wrapped in quotes or with stray whitespace.
function clean(value: string | undefined): string | undefined {
  const v = (value ?? '').trim().replace(/^["']+|["']+$/g, '').trim();
  return v.length > 0 ? v : undefined;
}

export function getFromEmail(): string {
  return clean(process.env.FROM_EMAIL) ?? DEFAULT_FROM_EMAIL;
}

export function getAdminEmail(): string {
  return clean(process.env.ADMIN_EMAIL) ?? DEFAULT_ADMIN_EMAIL;
}

/** "Chalfirr Travels <info@x.com>" -> "info@x.com"; a bare address is returned as-is. */
export function extractEmailAddress(from: string): string {
  const match = /<([^<>]+)>/.exec(from);
  return (match ? match[1] : from).trim();
}

/** "a@x.com, b@x.com" -> ["a@x.com", "b@x.com"] */
export function splitAddresses(value: string): string[] {
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}
