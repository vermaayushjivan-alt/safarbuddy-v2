// ROOT PATH: src/components/public/LandmarkLanding.tsx
// SEO-P4 — the body of the "Hotels near <landmark>" landing page, shared by
// the English and Hindi routes. Server component. Real data only (see
// src/lib/geo/landmark-landing.ts and the thin-content guard in
// src/lib/geo/ayodhya-landmarks.ts).

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MapPin } from 'lucide-react';
import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import { SafeImage } from '@/components/public/SafeImage';
import { absoluteUrl } from '@/lib/seo/site';
import {
  formatKm,
  formatKmHi,
  getLandingLandmarks,
  getLandmarkBySlug,
  hotelsNearLandmark,
} from '@/lib/geo/ayodhya-landmarks';
import {
  LANDING_COPY,
  hotelHref,
  landingPath,
  loadPublishedHotels,
  type LandingLang,
} from '@/lib/geo/landmark-landing';

export default async function LandmarkLanding({
  lang,
  slug,
}: {
  lang: LandingLang;
  slug: string;
}) {
  const landmark = getLandmarkBySlug(slug);
  if (!landmark) notFound();

  const c = LANDING_COPY[lang];
  const isHi = lang === 'hi';
  const name = isHi ? landmark.nameHi : landmark.name;
  const blurb = isHi ? landmark.blurbHi : landmark.blurb;
  const km = isHi ? formatKmHi : formatKm;

  const near = hotelsNearLandmark(await loadPublishedHotels(), landmark);
  const others = getLandingLandmarks().filter((l) => l.slug !== landmark.slug);
  const path = landingPath(lang, landmark.slug);
  const otherLang: LandingLang = isHi ? 'en' : 'hi';

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: c.home, item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: c.hotels, item: absoluteUrl('/hotels') },
      { '@type': 'ListItem', position: 3, name: c.h1(name), item: absoluteUrl(path) },
    ],
  };
  const listJsonLd =
    near.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: c.h1(name),
          itemListElement: near.map((n, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            url: absoluteUrl(hotelHref(n.hotel)),
            name: n.hotel.hotel_name,
          })),
        }
      : null;

  return (
    <main className="bg-cream" lang={c.htmlLang}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {listJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(listJsonLd) }}
        />
      )}

      <Navbar />

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="text-[12px] text-ink/55">
            <Link href="/" className="hover:underline">{c.home}</Link>
            {' / '}
            <Link href="/hotels" className="hover:underline">{c.hotels}</Link>
            {' / '}
            <span className="text-deep">
              {isHi ? `${name} ${c.nearPrefix}` : `${c.nearPrefix} ${name}`}
            </span>
          </nav>
          <Link
            href={landingPath(otherLang, landmark.slug)}
            hrefLang={otherLang === 'hi' ? 'hi-IN' : 'en-IN'}
            className="focus-ring rounded-full border border-deep/20 bg-white px-3.5 py-1.5 text-[12px] font-semibold text-deep hover:bg-mist"
          >
            {c.switchLabel}
          </Link>
        </div>

        <h1 className="mt-3 font-display text-[28px] leading-tight text-deep sm:text-[34px]">
          {c.h1(name)}
        </h1>
        <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-ink/70">
          {blurb} {c.intro(near.length)}
        </p>

        {near.length > 0 ? (
          <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {near.map(({ hotel, km: dist }) => {
              const price = hotel.starting_price;
              return (
                <li key={hotel.id}>
                  <Link
                    href={hotelHref(hotel)}
                    className="focus-ring group block overflow-hidden rounded-2xl bg-white shadow-[0_16px_30px_-18px_rgba(11,47,92,0.4)] transition hover:-translate-y-0.5"
                  >
                    <div className="relative h-44 overflow-hidden">
                      <SafeImage
                        src={hotel.thumbnail}
                        alt={`${hotel.hotel_name}${c.altSuffix}`}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-deep">
                        {c.away(km(dist), name)}
                      </span>
                    </div>
                    <div className="p-5">
                      <h2 className="font-heading text-[17px] font-semibold leading-tight text-deep">
                        {hotel.hotel_name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1 text-[12px] text-ink/55">
                        <MapPin size={12} aria-hidden />
                        {[hotel.city, hotel.state].filter(Boolean).join(', ') || 'Ayodhya'}
                      </p>
                      <p className="mt-3 text-[12px] text-ink/50">
                        {price != null ? (
                          <>
                            {c.from}{' '}
                            <span className="font-display text-[17px] text-orange">
                              ₹{price.toLocaleString('en-IN')}
                            </span>
                          </>
                        ) : (
                          c.onRequest
                        )}
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-deep/15 bg-mist-2 px-6 py-12 text-center">
            <p className="font-heading text-[15px] font-semibold text-deep">{c.noStays}</p>
            <Link
              href="/hotels"
              className="focus-ring mt-4 inline-block rounded-xl bg-deep px-5 py-2.5 font-heading text-[13px] font-semibold text-cream"
            >
              {c.browse}
            </Link>
          </div>
        )}

        <p className="mt-6 text-[12px] text-ink/50">{c.note}</p>

        <div className="mt-10">
          <h2 className="font-heading text-[15px] font-semibold text-deep">{c.more}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {others.map((l) => (
              <li key={l.slug}>
                <Link
                  href={landingPath(lang, l.slug)}
                  className="focus-ring inline-block rounded-full border border-deep/15 bg-white px-3.5 py-1.5 text-[13px] text-deep hover:bg-mist"
                >
                  {c.moreChip(isHi ? l.nameHi : l.name)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Footer />
    </main>
  );
}
