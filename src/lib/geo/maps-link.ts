// ROOT PATH: src/lib/geo/maps-link.ts
// MAPLINK-01 — pull a hotel's coordinates out of a Google Maps link (or a
// pasted "lat, lng" pair). Pure functions: no network, easy to test. The
// network part (following short links) lives in src/app/actions/map-link.actions.ts.

export type LatLng = { lat: number; lng: number };

/** Rough bounding box of India — catches swapped or pasted-wrong values. */
export function isInIndia(lat: number, lng: number): boolean {
  return lat >= 6 && lat <= 37.6 && lng >= 68 && lng <= 97.6;
}

function valid(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

function round6(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

function safeDecode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

const N = '(-?\\d{1,3}(?:\\.\\d+)?)';

/**
 * Best-effort coordinates from a URL or text. Order matters — the first
 * pattern is the most exact:
 *  1. !3d<lat>!4d<lng>  : the pinned place itself (what "Share" links carry)
 *  2. @<lat>,<lng>      : centre of the map view (close, but can be off the pin)
 *  3. q= / ll= / query= : explicit coordinates in the query string
 *  4. a plain "26.79, 82.19" pair (someone pasted coordinates directly)
 */
export function parseLatLngFromText(text: string): LatLng | null {
  const t = safeDecode(text);

  const patterns: RegExp[] = [
    new RegExp(`!3d${N}!4d${N}`),
    new RegExp(`@${N},${N}`),
    new RegExp(`[?&](?:q|ll|query|destination|daddr|center|sll)=${N}(?:,|\\+)\\s*${N}`, 'i'),
    new RegExp(`^\\s*\\(?\\s*${N}\\s*[,\\s]\\s*${N}\\s*\\)?\\s*$`),
  ];

  for (const re of patterns) {
    const m = t.match(re);
    if (!m) continue;
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (valid(lat, lng)) return { lat: round6(lat), lng: round6(lng) };
  }
  return null;
}

/** For page bodies only: Google embeds the position as [null,null,lat,lng]. */
export function parseLatLngFromPageBody(body: string): LatLng | null {
  const m = body.match(/\[null,null,(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)\]/);
  if (m) {
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    if (valid(lat, lng)) return { lat: round6(lat), lng: round6(lng) };
  }
  return parseLatLngFromText(body);
}

/** First https URL inside pasted text (WhatsApp "share" text has words + link). */
export function extractFirstUrl(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s<>"')]+/i);
  return m ? m[0] : null;
}

/**
 * Only Google's own map/share hosts may be fetched server-side. Anything else
 * is rejected before a request is made (prevents using this as a proxy to
 * reach internal or arbitrary hosts).
 */
const ALLOWED_HOSTS = new Set([
  'maps.app.goo.gl',
  'goo.gl',
  'g.co',
  'share.google',
  'www.google.com',
  'google.com',
  'maps.google.com',
  'www.google.co.in',
  'google.co.in',
]);

export function isAllowedMapsHost(hostname: string): boolean {
  return ALLOWED_HOSTS.has(hostname.toLowerCase());
}
