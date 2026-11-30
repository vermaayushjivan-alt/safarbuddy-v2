// ROOT PATH: src/app/hotels/near/[landmark]/page.tsx
// SEO-P3/P4 — English "Hotels near <landmark>, Ayodhya" landing page.
// Real data only; noindex until MIN_HOTELS_TO_INDEX real hotels exist.
// URL lives under /hotels/ on purpose (already public in src/proxy.ts).
// The page body is shared with the Hindi route via <LandmarkLanding />.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LandmarkLanding from "@/components/public/LandmarkLanding";
import { getLandmarkBySlug } from "@/lib/geo/ayodhya-landmarks";
import { buildLandingMetadata } from "@/lib/geo/landmark-landing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ landmark: string }>;
}): Promise<Metadata> {
  const { landmark } = await params;
  return buildLandingMetadata("en", landmark);
}

export default async function HotelsNearLandmarkPage({
  params,
}: {
  params: Promise<{ landmark: string }>;
}) {
  const { landmark } = await params;
  // Checked here (before any rendering starts) so unknown slugs return a real 404.
  if (!getLandmarkBySlug(landmark)) notFound();
  return <LandmarkLanding lang="en" slug={landmark} />;
}
