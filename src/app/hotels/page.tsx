// ROOT PATH: src/app/hotels/page.tsx
import Link from "next/link";
import type { Metadata } from "next";
import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";
import { HotelGrid } from "@/components/public/HotelGrid";
import { HotelSearchBar } from "@/components/public/HotelSearchBar";
import { NearMeButton } from "@/components/public/NearMeButton";
import { HotelFilters } from "@/components/public/HotelFilters";
import { hasSortOrFilter, parseHotelFilters } from "@/lib/hotels/search-params";
import { searchHotelsAdvanced } from "@/lib/hotels/search";
import {
  getPublishedHotels,
  searchPublishedHotels,
} from "@/app/actions/hotel.actions";
import { SITE_NAME } from "@/lib/seo/site";
import { buildPageMetadata } from "@/lib/seo/metadata";

// SEO_AUDIT.md §3.2/§4 (Phase 4/11/16 principle) — this page already
// supports a real ?city= search (HOME-HOTEL-SEARCH-01), which is a
// genuine search-intent match ("hotels in Ayodhya" etc. from the
// master prompt's target queries) worth its own title. But every
// combination of page/checkin/checkout/guests must NOT be indexed —
// that's exactly the thin/duplicate-URL risk the master prompt's own
// Phase 4/16 rules warn against, so canonical always points at the
// clean city URL (or /hotels with no query at all) and only page 1
// with a city (or no query) is indexable.
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    city?: string;
    lat?: string;
    lng?: string;
    sort?: string;
    budget?: string;
    stars?: string;
  }>;
}): Promise<Metadata> {
  const params = await searchParams;

  // GOLIVE-14: "near me" results depend on the visitor's location: never index them.
  if (params.lat && params.lng) {
    return buildPageMetadata({
      title: `Hotels near you | ${SITE_NAME}`,
      description: `Find hotels near your current location on ${SITE_NAME}. Compare rooms, prices and availability.`,
      path: "/hotels",
      noIndex: true,
    });
  }

  // GOLIVE-16: sorted / filtered views are duplicates of the main list: never index them.
  if (hasSortOrFilter(params)) {
    return buildPageMetadata({
      title: `Hotels | ${SITE_NAME}`,
      description: `Browse and book hotels across India on ${SITE_NAME}. Compare rooms, prices and availability.`,
      path: "/hotels",
      noIndex: true,
    });
  }

  const page = Number(params.page ?? "1") || 1;
  const city = params.city?.trim();

  const title = city
    ? `Hotels in ${city} - Compare Prices & Book Online | ${SITE_NAME}`
    : `Hotels in India - Compare Prices & Book Online | ${SITE_NAME}`;
  const description = city
    ? `Browse and book hotels in ${city} on ${SITE_NAME}. Compare rooms, photos, prices and availability, and reserve your stay online at a fair price.`
    : `Browse and book hotels, resorts and homestays across India on ${SITE_NAME}. Compare rooms, photos, prices and availability, and reserve online.`;

  // Canonical always points at the clean city URL (or /hotels with no query at
  // all). Page 1 of a city search (or the unfiltered list) is a real, unique,
  // useful page; every other page is a paginated slice with no independent
  // search value — index the canonical URL instead.
  const canonicalPath = city
    ? `/hotels?city=${encodeURIComponent(city)}`
    : "/hotels";

  return buildPageMetadata({
    title,
    description,
    path: canonicalPath,
    noIndex: page > 1,
  });
}

// PUBLIC-01 — public listing page for the AUTH-06 `/hotels` allowlist
// entry. Server component, no auth required. Mirrors
// src/app/destinations/page.tsx exactly.
//
// HOME-HOTEL-SEARCH-01: now accepts city/checkin/checkout/guests from
// the homepage hero box (or this page's own search bar). city drives a
// real ilike search via searchPublishedHotels(); checkin/checkout/guests
// have no backing availability filter yet (ROOM-04 inventory is
// per-room, not queryable by date range at the hotel-list level — not
// invented here per RULE 7), so they are carried through as-is to each
// hotel's detail/booking link, per RULE 12 rather than silently dropped.

function buildQuery(params: Record<string, string | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v != null && v.length > 0
  ) as [string, string][];
  if (entries.length === 0) return "";
  return `?${new URLSearchParams(entries).toString()}`;
}

export default async function HotelsPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    city?: string;
    checkin?: string;
    checkout?: string;
    guests?: string;
    lat?: string;
    lng?: string;
    sort?: string;
    budget?: string;
    stars?: string;
  }>;
}) {
  const params = await searchParams;
  const page = Number(params.page ?? "1") || 1;
  const city = params.city ?? "";

  // GOLIVE-14/16: ?lat=&lng= (near me), ?sort=, ?budget=, ?stars=. Anything but
  // the plain list goes through the advanced search (SQL function, migration 043);
  // the plain list keeps using the original queries.
  const filters = parseHotelFilters({
    sort: params.sort,
    budget: params.budget,
    stars: params.stars,
    lat: params.lat,
    lng: params.lng,
  });
  const isNearMe = filters.nearMe != null;

  const advanced = filters.advanced
    ? await searchHotelsAdvanced({ city, filters, page, pageSize: 16 })
    : null;

  const { data: hotels, total, totalPages, hasNext, hasPrev } = advanced
    ? {
        data: advanced.hotels,
        total: advanced.total,
        totalPages: advanced.totalPages,
        hasNext: advanced.hasNext,
        hasPrev: advanced.hasPrev,
      }
    : city
      ? await searchPublishedHotels(city, page, 16)
      : await getPublishedHotels(page, 16);

  const stayQuery = buildQuery({
    checkin: params.checkin,
    checkout: params.checkout,
    guests: params.guests,
  });

  const pageQuery = (targetPage: number) =>
    buildQuery({
      page: String(targetPage),
      city: params.city,
      checkin: params.checkin,
      checkout: params.checkout,
      guests: params.guests,
      lat: params.lat,
      lng: params.lng,
      sort: params.sort,
      budget: params.budget,
      stars: params.stars,
    });

  return (
    <main className="bg-cream">
      <Navbar />

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-8">
          <span className="font-heading text-[13px] font-semibold uppercase tracking-wide text-orange">
            Stays for every trip
          </span>
          <h1 className="mt-1 font-display text-3xl text-deep">
            {isNearMe ? "Hotels near you" : city ? `Hotels in ${city}` : "All Hotels"}
          </h1>
          <p className="mt-2 max-w-md text-[14px] text-ink/60">
            {advanced?.error
              ? advanced.error
              : total === 0 && filters.advanced
                ? isNearMe
                  ? "No Chalfirr hotels within 100 km match this. Try changing the filters or search by city."
                  : "No hotels match these filters. Try changing them."
                : isNearMe
                  ? `${total} hotel${total === 1 ? "" : "s"} within 100 km.`
                  : `${total} hotel${total === 1 ? "" : "s"}${city || filters.advanced ? " found" : " to explore"}.`}
          </p>
          <div className="mt-4">
            <NearMeButton />
          </div>
        </div>

        <HotelSearchBar
          initialCity={params.city ?? ""}
          initialCheckIn={params.checkin ?? ""}
          initialCheckOut={params.checkout ?? ""}
          initialGuests={params.guests ?? ""}
        />

        <HotelFilters
          hasLocation={isNearMe}
          current={{
            city: params.city ?? "",
            checkin: params.checkin ?? "",
            checkout: params.checkout ?? "",
            guests: params.guests ?? "",
            lat: params.lat ?? "",
            lng: params.lng ?? "",
            sort: filters.sort,
            budget: filters.budget,
            stars: filters.stars,
          }}
        />

        <div className="mt-8">
          <HotelGrid hotels={hotels} stayQuery={stayQuery} />
        </div>

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <Link
              href={`/hotels${pageQuery(page - 1)}`}
              aria-disabled={!hasPrev}
              className={`focus-ring rounded-full border border-deep/15 px-4 py-2 text-[13px] font-semibold text-deep ${
                hasPrev ? "hover:bg-mist" : "pointer-events-none opacity-40"
              }`}
            >
              Previous
            </Link>
            <span className="text-[13px] text-ink/60">
              Page {page} of {totalPages}
            </span>
            <Link
              href={`/hotels${pageQuery(page + 1)}`}
              aria-disabled={!hasNext}
              className={`focus-ring rounded-full border border-deep/15 px-4 py-2 text-[13px] font-semibold text-deep ${
                hasNext ? "hover:bg-mist" : "pointer-events-none opacity-40"
              }`}
            >
              Next
            </Link>
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
