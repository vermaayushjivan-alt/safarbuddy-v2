import type { Metadata } from "next";
import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";
import { OfferGrid } from "@/components/public/OfferGrid";
import { getActiveOffers } from "@/app/actions/offer.actions";
import { SITE_NAME } from "@/lib/seo/site";
import { buildPageMetadata } from "@/lib/seo/metadata";

// Public /offers listing ("View all offers" on the homepage strip).
// Server component, no auth; /offers is allowlisted in src/proxy.ts.
// Offers are edited in the admin panel and must show up without a redeploy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: `Hotel Offers & Deals in India - Discounts on Stays | ${SITE_NAME}`,
  description: `Browse live hotel offers and discounts on ${SITE_NAME}. Pick an offer to see the eligible hotels and book your stay at a better price.`,
  path: "/offers",
});

export default async function OffersPage() {
  // The homepage strip uses the default limit (5); this page asks for more
  // so "View all offers" really shows all of them.
  const offers = await getActiveOffers(50);

  return (
    <main className="bg-cream">
      <Navbar />

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-8">
          <span className="font-heading text-[13px] font-semibold uppercase tracking-wide text-orange">
            Deals &amp; discounts
          </span>
          <h1 className="mt-1 font-display text-3xl text-deep">All Offers</h1>
          <p className="mt-2 max-w-md text-[14px] text-ink/60">
            {offers.length} live offer{offers.length === 1 ? "" : "s"} to explore.
          </p>
        </div>

        <OfferGrid offers={offers} />
      </section>

      <Footer />
    </main>
  );
}
