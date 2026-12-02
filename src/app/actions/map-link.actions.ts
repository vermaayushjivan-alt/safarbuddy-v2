'use server';

// ROOT PATH: src/app/actions/map-link.actions.ts
// MAPLINK-01 — turn a Google Maps link into latitude/longitude for the admin
// hotel form. Admin-only. Short links (maps.app.goo.gl/...) are followed
// server-side, but ONLY on Google's own hosts, over https, max 5 hops, with a
// timeout — nothing else can be fetched through this.

import { requireRole } from '@/lib/auth/session';
import { runAction, type ActionResult } from '@/lib/actions/action-result';
import {
  extractFirstUrl,
  isAllowedMapsHost,
  isInIndia,
  parseLatLngFromPageBody,
  parseLatLngFromText,
  type LatLng,
} from '@/lib/geo/maps-link';

const MAX_HOPS = 5;
const TIMEOUT_MS = 7000;

async function resolveFromUrl(startUrl: string): Promise<LatLng | null> {
  let url = startUrl;

  for (let hop = 0; hop <= MAX_HOPS; hop += 1) {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }
    if (parsed.protocol !== 'https:' || !isAllowedMapsHost(parsed.hostname)) {
      throw new Error(
        'Only Google Maps links are supported. Open the hotel in Google Maps, tap Share, and copy the link.'
      );
    }

    // The URL itself may already carry the coordinates — no request needed.
    const direct = parseLatLngFromText(url);
    if (direct) return direct;

    const res = await fetch(url, {
      redirect: 'manual',
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; ChalfirrAdmin/1.0)' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const location = res.headers.get('location');
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url).toString();
      continue;
    }

    // Final page: look for coordinates inside the first part of the body.
    const body = (await res.text()).slice(0, 400_000);
    return parseLatLngFromPageBody(body);
  }

  return null;
}

export async function resolveMapsLink(
  input: string
): Promise<ActionResult<LatLng>> {
  return runAction(async () => {
    await requireRole(['admin', 'super_admin']);

    const text = String(input ?? '').trim();
    if (text.length === 0 || text.length > 2000) {
      throw new Error('Paste the hotel\u2019s Google Maps link first.');
    }

    // 1) Pasted "26.79, 82.19" or a long link that already has coordinates.
    let coords = parseLatLngFromText(text);

    // 2) A link (possibly short) inside the pasted text.
    if (!coords) {
      const url = extractFirstUrl(text);
      if (!url) {
        throw new Error(
          'That does not look like a Google Maps link. Paste the link from Google Maps \u2192 Share \u2192 Copy link.'
        );
      }
      try {
        coords = await resolveFromUrl(url);
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('Only Google')) {
          throw error;
        }
        throw new Error(
          'Could not open that link. Open it in your browser, copy the full address-bar link (or the coordinates) and paste that instead.'
        );
      }
    }

    if (!coords) {
      throw new Error(
        'Could not find a location in that link. Open it in your browser, copy the full address-bar link (or the coordinates) and paste that instead.'
      );
    }

    if (!isInIndia(coords.lat, coords.lng)) {
      throw new Error(
        'That location is outside India. Please check you copied the correct hotel.'
      );
    }

    return coords;
  });
}
