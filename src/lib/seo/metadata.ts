// ROOT PATH: src/lib/seo/metadata.ts
//
// SEO-META-01: shared builders for page-level metadata, so every public page
// gets the same complete set (title, description, canonical, OpenGraph,
// Twitter) instead of each page re-implementing it.
//
// Why images are always set: in Next.js a page that defines its own
// `openGraph` object REPLACES the root layout's openGraph (including the
// default image from src/app/opengraph-image.tsx). So every page that sets
// openGraph here also sets an image — its own, or the site default.

import type { Metadata } from 'next';
import { absoluteUrl, SITE_NAME } from './site';

const DEFAULT_OG_IMAGE = '/opengraph-image';

export const META_DESCRIPTION_MIN = 150;
export const META_DESCRIPTION_MAX = 160;

/** Strips HTML tags / markdown noise and collapses whitespace. */
export function cleanText(input: string | null | undefined): string {
  return (input ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[*_`#>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cuts `text` to at most `max` chars: at a sentence end if that keeps >= 60 chars, else at a word with "…". */
function clampText(text: string, max: number): string {
  if (text.length <= max) return text;

  const window = text.slice(0, max);
  const sentenceEnd = Math.max(
    window.lastIndexOf('. '),
    window.lastIndexOf('! '),
    window.lastIndexOf('? ')
  );
  if (sentenceEnd >= 60) return window.slice(0, sentenceEnd + 1).trim();
  if (/[.!?]$/.test(window) && window.length >= 60) return window.trim();

  const room = max - 1; // leave one char for the ellipsis
  const cut = text.slice(0, room);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace >= 40 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s,;:.\-–—]+$/, '')}…`;
}

/**
 * Builds a meta description of 150–160 characters (when the material allows).
 *
 * - `lead`    the main sentence(s) (e.g. the hotel's own description); trimmed
 *             first if the total is too long.
 * - `extras`  facts appended after the lead, highest priority first (city/state,
 *             price...). Lowest-priority extras are dropped if they cannot fit.
 * - `fillers` optional closing sentences of different lengths; if the result
 *             is still shorter than `min`, ONE of them is appended (the first that
 *             reaches `min`, else the longest that fits).
 */
export function composeDescription(
  lead: string,
  extras: string[],
  fillers: string[] = [],
  min: number = META_DESCRIPTION_MIN,
  max: number = META_DESCRIPTION_MAX
): string {
  const join = (parts: string[]) => parts.filter(Boolean).join(' ');
  const leadText = cleanText(lead);
  const tail = extras.map(cleanText).filter(Boolean);

  // Keep at least a short lead; drop the least important extras to make room.
  const minLead = Math.min(leadText.length, 40);
  while (tail.length > 0 && join(tail).length + 1 + minLead > max) tail.pop();

  const tailText = join(tail);
  const room = max - (tailText ? tailText.length + 1 : 0);
  const head = leadText ? clampText(leadText, room) : '';
  let out = join([head, tailText]);

  // Still short? Add ONE closing sentence: the first filler that lands the
  // total inside [min, max]; otherwise the longest one that still fits.
  if (out.length < min) {
    const candidates = fillers
      .map(cleanText)
      .filter(Boolean)
      .map((filler) => join([out, filler]))
      .filter((next) => next.length <= max);
    const inRange = candidates.find((next) => next.length >= min);
    const longest = candidates.sort((a, b) => b.length - a.length)[0];
    out = inRange ?? longest ?? out;
  }

  return out.length > max ? clampText(out, max) : out;
}

export interface PageMetaInput {
  title: string;
  description: string;
  /** Path (with optional query) used for the canonical URL, e.g. "/hotels?city=Ayodhya". */
  path: string;
  /** Absolute or site-relative image URL; falls back to the generated default. */
  image?: string | null;
  imageAlt?: string;
  noIndex?: boolean;
}

/** Complete metadata for one page: title, description, canonical, OpenGraph, Twitter. */
export function buildPageMetadata(input: PageMetaInput): Metadata {
  const { title, description, path, noIndex } = input;
  const image = input.image || DEFAULT_OG_IMAGE;
  const images = [{ url: image, alt: input.imageAlt ?? title }];

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: absoluteUrl(path),
      siteName: SITE_NAME,
      type: 'website',
      locale: 'en_IN',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    robots: noIndex ? { index: false, follow: true } : undefined,
  };
}

// ---------------------------------------------------------------------------
// Hotel detail
// ---------------------------------------------------------------------------

export interface HotelSeoInput {
  name: string;
  slug: string;
  city: string | null;
  state: string | null;
  description: string | null;
  startingPrice: number | null;
  image: string | null;
  /** Optional short sentence, e.g. "About 1.2 km from Ram Mandir." */
  extraFact?: string | null;
}

export function buildHotelMetadata(hotel: HotelSeoInput): Metadata {
  const city = hotel.city?.trim() || null;
  const state = hotel.state?.trim() || null;
  // "Goa, Goa" reads badly: drop a state that repeats the city.
  const where = [city, state && state !== city ? state : null]
    .filter(Boolean)
    .join(', ');

  const title = city
    ? `${hotel.name} in ${city} - Best Price, Photos & Reviews | ${SITE_NAME}`
    : `${hotel.name} - Best Price, Photos & Reviews | ${SITE_NAME}`;

  const ownDescription = cleanText(hotel.description);
  const lead =
    ownDescription ||
    (where ? `Book ${hotel.name} in ${where}.` : `Book ${hotel.name}.`);

  // Highest priority first: where it is, what it costs, a distance fact.
  // (When the hotel has no description, the lead already names the location.)
  const extras = [
    ownDescription && where ? `Located in ${where}.` : '',
    hotel.startingPrice != null
      ? `Rooms from ₹${hotel.startingPrice.toLocaleString('en-IN')} per night.`
      : '',
    hotel.extraFact ?? '',
  ];

  // Closing sentence, only used when the description is still under 150
  // characters. Different lengths so one of them lands inside 150-160.
  const fillers = [
    `See photos and guest reviews, compare rooms and book securely on ${SITE_NAME}.`,
    `See photos and guest reviews, then book securely on ${SITE_NAME}.`,
    `Compare rooms and book securely on ${SITE_NAME}.`,
    `Book securely on ${SITE_NAME}.`,
  ];

  const description = composeDescription(lead, extras, fillers);

  return buildPageMetadata({
    title,
    description,
    path: `/hotels/${hotel.slug}`,
    image: hotel.image,
    imageAlt: `${hotel.name}${city ? `, ${city}` : ''}`,
  });
}
