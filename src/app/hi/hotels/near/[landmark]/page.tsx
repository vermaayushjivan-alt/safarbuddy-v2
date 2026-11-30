// ROOT PATH: src/app/hi/hotels/near/[landmark]/page.tsx
// SEO-P4 — Hindi version: "<landmark> के पास होटल, अयोध्या".
// Same real data and the same thin-content guard as the English page; the two
// pages point at each other with hreflang (see buildLandingMetadata).
// /hi/hotels/near/ is whitelisted as public in src/proxy.ts.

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
  return buildLandingMetadata("hi", landmark);
}

export default async function HotelsNearLandmarkHindiPage({
  params,
}: {
  params: Promise<{ landmark: string }>;
}) {
  const { landmark } = await params;
  // Checked here (before any rendering starts) so unknown slugs return a real 404.
  if (!getLandmarkBySlug(landmark)) notFound();
  return <LandmarkLanding lang="hi" slug={landmark} />;
}
