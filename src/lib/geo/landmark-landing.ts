// ROOT PATH: src/lib/geo/landmark-landing.ts
// SEO-P4 — shared logic for the "Hotels near <landmark>" landing pages in
// English (/hotels/near/<slug>) and Hindi (/hi/hotels/near/<slug>).
// Server-only helpers: data loading, copy, URLs and page metadata.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedHotels } from '@/app/actions/hotel.actions';
import type { HotelRecord } from '@/lib/repositories/hotel.repository';
import { absoluteUrl, SITE_NAME } from '@/lib/seo/site';
import { slugify } from '@/lib/utils/format';
import {
  LANDING_RADIUS_KM,
  MIN_HOTELS_TO_INDEX,
  getLandmarkBySlug,
  hotelsNearLandmark,
} from '@/lib/geo/ayodhya-landmarks';

export type LandingLang = 'en' | 'hi';

const FETCH_LIMIT = 500;

export async function loadPublishedHotels(): Promise<HotelRecord[]> {
  try {
    const { data } = await getPublishedHotels(1, FETCH_LIMIT);
    return data;
  } catch (error) {
    console.error('[hotels/near] could not load hotels', error);
    return [];
  }
}

export function hotelHref(h: HotelRecord): string {
  const canonical = h.slug ? slugify(h.slug) : '';
  return `/hotels/${canonical.length > 0 ? canonical : String(h.id)}`;
}

export function landingPath(lang: LandingLang, slug: string): string {
  return lang === 'hi' ? `/hi/hotels/near/${slug}` : `/hotels/near/${slug}`;
}

/** hreflang pair: both versions point at each other (and x-default = English). */
export function landingAlternates(slug: string) {
  return {
    'en-IN': landingPath('en', slug),
    'hi-IN': landingPath('hi', slug),
    'x-default': landingPath('en', slug),
  };
}

export const LANDING_COPY = {
  en: {
    locale: 'en_IN',
    htmlLang: 'en-IN',
    home: 'Home',
    hotels: 'Hotels',
    nearPrefix: 'Near',
    h1: (name: string) => `Hotels near ${name}, Ayodhya`,
    title: (name: string) => `Hotels near ${name}, Ayodhya | ${SITE_NAME}`,
    description: (n: number, name: string, lowest: number | null) =>
      n > 0
        ? `${n} stay${n === 1 ? '' : 's'} near ${name} in Ayodhya${
            lowest ? `, from ₹${lowest.toLocaleString('en-IN')} per night` : ''
          }. See real distances and book or enquire on ${SITE_NAME}.`
        : `Find stays near ${name} in Ayodhya on ${SITE_NAME}.`,
    intro: (n: number) =>
      n > 0
        ? `Here ${n === 1 ? 'is 1 stay' : `are ${n} stays`} within ${LANDING_RADIUS_KM} km, nearest first.`
        : 'We are adding stays in this area.',
    away: (km: string, name: string) => `${km} from ${name}`,
    from: 'Starting from',
    onRequest: 'Price on request',
    noStays: 'No stays listed here yet',
    browse: 'Browse all hotels',
    note:
      "Distances are approximate straight-line distances from each hotel's map location. Actual road distance and travel time may be longer.",
    more: 'More places in Ayodhya',
    moreChip: (name: string) => `Hotels near ${name}`,
    switchLabel: 'हिन्दी में देखें',
    altSuffix: ', Ayodhya',
  },
  hi: {
    locale: 'hi_IN',
    htmlLang: 'hi',
    home: 'होम',
    hotels: 'होटल',
    nearPrefix: 'के पास',
    h1: (name: string) => `${name}, अयोध्या के पास होटल`,
    title: (name: string) => `${name} के पास होटल, अयोध्या | ${SITE_NAME}`,
    description: (n: number, name: string, lowest: number | null) =>
      n > 0
        ? `अयोध्या में ${name} के पास ${n} ठहराव${
            lowest ? `, ₹${lowest.toLocaleString('en-IN')} प्रति रात से शुरू` : ''
          }। असली दूरी देखें और ${SITE_NAME} पर बुक करें या पूछताछ करें।`
        : `${SITE_NAME} पर अयोध्या में ${name} के पास ठहरने की जगह खोजें।`,
    intro: (n: number) =>
      n > 0
        ? `${LANDING_RADIUS_KM} किमी के भीतर ${n} ठहराव, सबसे नज़दीकी पहले।`
        : 'हम इस इलाके में जल्द ही ठहराव जोड़ रहे हैं।',
    away: (km: string, name: string) => `${name} से ${km}`,
    from: 'शुरुआती कीमत',
    onRequest: 'कीमत पूछने पर',
    noStays: 'यहाँ अभी कोई ठहराव सूचीबद्ध नहीं है',
    browse: 'सभी होटल देखें',
    note:
      'दूरी हर होटल की मैप लोकेशन से सीधी रेखा में लगभग मापी गई है। सड़क की असली दूरी और यात्रा का समय इससे ज़्यादा हो सकता है।',
    more: 'अयोध्या के अन्य स्थान',
    moreChip: (name: string) => `${name} के पास होटल`,
    switchLabel: 'View in English',
    altSuffix: ', अयोध्या',
  },
} as const;

export async function buildLandingMetadata(
  lang: LandingLang,
  slug: string
): Promise<Metadata> {
  const landmark = getLandmarkBySlug(slug);
  // A real 404 (not a 200 "soft 404") for unknown landmark slugs.
  if (!landmark) notFound();

  const c = LANDING_COPY[lang];
  const name = lang === 'hi' ? landmark.nameHi : landmark.name;
  const near = hotelsNearLandmark(await loadPublishedHotels(), landmark);
  const indexable = near.length >= MIN_HOTELS_TO_INDEX;

  const prices = near
    .map((n) => n.hotel.starting_price)
    .filter((p): p is number => typeof p === 'number' && p > 0);
  const lowest = prices.length > 0 ? Math.min(...prices) : null;

  const title = c.title(name);
  const description = c.description(near.length, name, lowest);
  const path = landingPath(lang, slug);

  return {
    title,
    description,
    alternates: { canonical: path, languages: landingAlternates(slug) },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(path),
      siteName: SITE_NAME,
      type: 'website',
      locale: c.locale,
    },
  };
}
