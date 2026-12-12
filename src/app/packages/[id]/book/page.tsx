import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import Navbar from '@/components/home/Navbar';
import Footer from '@/components/home/Footer';
import { getPackageForBooking } from '@/app/actions/package.actions';
import { getAuthUser } from '@/lib/auth/session';
import { isValidUuid } from '@/lib/utils/uuid';
import BookingForm from '@/components/booking/BookingForm';
import { SITE_NAME } from '@/lib/seo/site';
import { buildPageMetadata, composeDescription } from '@/lib/seo/metadata';

// SEO-META-01 — per-package metadata. There is no public /packages/[slug]
// detail page in this repo, so this booking route is the only per-package URL.
// It is login-gated and disallowed in robots.txt, so it is marked noindex; the
// title/description/OpenGraph still give a proper browser-tab title and a clean
// link preview when someone shares the package link (WhatsApp, etc.).
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const fallback = buildPageMetadata({
    title: `Book a Holiday Package | ${SITE_NAME}`,
    description: `Book a curated holiday package on ${SITE_NAME}.`,
    path: `/packages/${id}/book`,
    noIndex: true,
  });

  if (!isValidUuid(id)) return fallback;

  const pkg = await getPackageForBooking(id);
  // Only published packages get their details in metadata.
  if (!pkg || String(pkg.status).toUpperCase() !== 'ACTIVE') return fallback;

  const destination = pkg.city?.trim() || null;
  const duration = pkg.duration?.trim() || null;
  const price =
    pkg.starting_price != null
      ? `₹${Number(pkg.starting_price).toLocaleString('en-IN')}`
      : null;

  const title = [
    pkg.package_name,
    duration,
    destination ? `Holiday Package to ${destination}` : 'Holiday Package',
  ]
    .filter(Boolean)
    .join(' - ')
    .concat(price ? ` from ${price}` : '')
    .concat(` | ${SITE_NAME}`);

  const description = composeDescription(
    pkg.description ?? `${pkg.package_name} holiday package on ${SITE_NAME}.`,
    [
      destination ? `Destination: ${destination}.` : '',
      duration ? `Duration: ${duration}.` : '',
      price ? `Starting from ${price}.` : '',
    ],
    [
      `Check inclusions and book securely on ${SITE_NAME}.`,
      `Book securely on ${SITE_NAME}.`,
    ]
  );

  return buildPageMetadata({
    title,
    description,
    path: `/packages/${id}/book`,
    image: pkg.thumbnail,
    imageAlt: pkg.package_name,
    noIndex: true,
  });
}

// BOOKING-01 — no public /packages/[slug] listing/detail page exists yet
// (only /admin/packages is built so far), so this route is addressed by
// id.
//
// GOLIVE-06 (D1 = Option A): booking requires login. A visitor who is not
// signed in is sent to /login and brought straight back here afterwards.

export default async function PackageBookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!isValidUuid(id)) {
    notFound();
  }

  const authUser = await getAuthUser();

  if (!authUser) {
    redirect(`/login?redirectTo=${encodeURIComponent(`/packages/${id}/book`)}`);
  }

  const pkg = await getPackageForBooking(id);
  if (!pkg) {
    notFound();
  }

  return (
    <main className="bg-cream">
      <Navbar />

      <section className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="font-display text-3xl text-deep">Book {pkg.package_name}</h1>
        <p className="mt-2 text-[14px] text-ink/60">
          Confirm your travel details below. No payment is required at this step.
        </p>

        <div className="mt-8">
          <BookingForm
            mode="package"
            targetId={pkg.id}
            targetName={pkg.package_name}
            startingPrice={pkg.starting_price}
            vendorId={pkg.vendor_id ?? null}
          />
        </div>
      </section>

      <Footer />
    </main>
  );
}
