// ROOT PATH: src/app/hotels/near/[landmark]/page.tsx
// SEO-P3 — "Hotels near <landmark>, Ayodhya" landing pages.
//
// Built ONLY from real data: the hotels in the database that have map
// coordinates, with their real distance to the landmark and real starting
// price. Nothing is invented or templated per city.
//
// Thin-content guard: with fewer than MIN_HOTELS_TO_INDEX real hotels the page
// still works for visitors but is `noindex` and left out of the sitemap, so
// Google never sees a near-empty page. It becomes indexable automatically as
// hotels are added.
//
// URL lives under /hotels/ on purpose: that prefix is already public in
// src/proxy.ts, so no auth-middleware change is needed.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";
import { SafeImage } from "@/components/public/SafeImage";
import { getPublishedHotels } from "@/app/actions/hotel.actions";
import type { HotelRecord } from "@/lib/repositories/hotel.repository";
import { absoluteUrl, SITE_NAME } from "@/lib/seo/site";
import { slugify } from "@/lib/utils/format";
import {
  LANDING_RADIUS_KM,
  MIN_HOTELS_TO_INDEX,
  formatKm,
  getLandingLandmarks,
  getLandmarkBySlug,
  hotelsNearLandmark,
} from "@/lib/geo/ayodhya-landmarks";

const FETCH_LIMIT = 500;

async function loadHotels(): Promise<HotelRecord[]> {
  try {
    const { data } = await getPublishedHotels(1, FETCH_LIMIT);
    return data;
  } catch (error) {
    console.error("[hotels/near] could not load hotels", error);
    return [];
  }
}

function hotelHref(h: HotelRecord): string {
  const canonical = h.slug ? slugify(h.slug) : "";
  return `/hotels/${canonical.length > 0 ? canonical : String(h.id)}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ landmark: string }>;
}): Promise<Metadata> {
  const { landmark: slug } = await params;
  const landmark = getLandmarkBySlug(slug);
  if (!landmark) return { title: `Page not found | ${SITE_NAME}` };

  const near = hotelsNearLandmark(await loadHotels(), landmark);
  const indexable = near.length >= MIN_HOTELS_TO_INDEX;

  const prices = near
    .map((n) => n.hotel.starting_price)
    .filter((p): p is number => typeof p === "number" && p > 0);
  const lowest = prices.length > 0 ? Math.min(...prices) : null;

  const title = `Hotels near ${landmark.name}, Ayodhya | ${SITE_NAME}`;
  const description =
    near.length > 0
      ? `${near.length} stay${near.length === 1 ? "" : "s"} near ${landmark.name} in Ayodhya${
          lowest ? `, from ₹${lowest.toLocaleString("en-IN")} per night` : ""
        }. See real distances and book or enquire on ${SITE_NAME}.`
      : `Find stays near ${landmark.name} in Ayodhya on ${SITE_NAME}.`;
  const canonicalPath = `/hotels/near/${landmark.slug}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    robots: indexable ? undefined : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteUrl(canonicalPath),
      siteName: SITE_NAME,
      type: "website",
    },
  };
}

export default async function HotelsNearLandmarkPage({
  params,
}: {
  params: Promise<{ landmark: string }>;
}) {
  const { landmark: slug } = await params;
  const landmark = getLandmarkBySlug(slug);
  if (!landmark) notFound();

  const near = hotelsNearLandmark(await loadHotels(), landmark);
  const others = getLandingLandmarks().filter((l) => l.slug !== landmark.slug);

  const canonicalPath = `/hotels/near/${landmark.slug}`;
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Hotels", item: absoluteUrl("/hotels") },
      {
        "@type": "ListItem",
        position: 3,
        name: `Hotels near ${landmark.name}`,
        item: absoluteUrl(canonicalPath),
      },
    ],
  };
  const listJsonLd =
    near.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `Hotels near ${landmark.name}, Ayodhya`,
          itemListElement: near.map((n, i) => ({
            "@type": "ListItem",
            position: i + 1,
            url: absoluteUrl(hotelHref(n.hotel)),
            name: n.hotel.hotel_name,
          })),
        }
      : null;

  return (
    <main className="bg-cream">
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
        <nav aria-label="Breadcrumb" className="text-[12px] text-ink/55">
          <Link href="/" className="hover:underline">Home</Link>
          {" / "}
          <Link href="/hotels" className="hover:underline">Hotels</Link>
          {" / "}
          <span className="text-deep">Near {landmark.name}</span>
        </nav>

        <h1 className="mt-3 font-display text-[28px] leading-tight text-deep sm:text-[34px]">
          Hotels near {landmark.name}, Ayodhya
        </h1>
        <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-ink/70">
          {landmark.blurb}{" "}
          {near.length > 0
            ? `Here are ${near.length} stay${near.length === 1 ? "" : "s"} within ${LANDING_RADIUS_KM} km, nearest first.`
            : "We are adding stays in this area."}
        </p>

        {near.length > 0 ? (
          <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {near.map(({ hotel, km }) => {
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
                        alt={`${hotel.hotel_name}, Ayodhya`}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-deep">
                        {formatKm(km)} from {landmark.name}
                      </span>
                    </div>
                    <div className="p-5">
                      <h2 className="font-heading text-[17px] font-semibold leading-tight text-deep">
                        {hotel.hotel_name}
                      </h2>
                      <p className="mt-1 flex items-center gap-1 text-[12px] text-ink/55">
                        <MapPin size={12} aria-hidden />
                        {[hotel.city, hotel.state].filter(Boolean).join(", ") || "Ayodhya"}
                      </p>
                      <p className="mt-3 text-[12px] text-ink/50">
                        {price != null ? (
                          <>
                            Starting from{" "}
                            <span className="font-display text-[17px] text-orange">
                              ₹{price.toLocaleString("en-IN")}
                            </span>
                          </>
                        ) : (
                          "Price on request"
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
            <p className="font-heading text-[15px] font-semibold text-deep">
              No stays listed here yet
            </p>
            <Link
              href="/hotels"
              className="focus-ring mt-4 inline-block rounded-xl bg-deep px-5 py-2.5 font-heading text-[13px] font-semibold text-cream"
            >
              Browse all hotels
            </Link>
          </div>
        )}

        <p className="mt-6 text-[12px] text-ink/50">
          Distances are approximate straight-line distances from each hotel&apos;s
          map location. Actual road distance and travel time may be longer.
        </p>

        <div className="mt-10">
          <h2 className="font-heading text-[15px] font-semibold text-deep">
            More places in Ayodhya
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {others.map((l) => (
              <li key={l.slug}>
                <Link
                  href={`/hotels/near/${l.slug}`}
                  className="focus-ring inline-block rounded-full border border-deep/15 bg-white px-3.5 py-1.5 text-[13px] text-deep hover:bg-mist"
                >
                  Hotels near {l.name}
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
