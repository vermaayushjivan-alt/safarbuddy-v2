import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Analytics } from '@vercel/analytics/next';
import { RootProvider } from '@/components/providers/RootProvider';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import InstallPrompt from '@/components/layout/InstallPrompt';
import MetaPixel from '@/components/analytics/MetaPixel';
import AppSplash, { SPLASH_FLAG_SCRIPT } from '@/components/layout/AppSplash';
import { getSiteUrl, SITE_NAME, ORG_CONTACT } from '@/lib/seo/site';

const inter = Inter({ subsets: ['latin'] });

// SEO_AUDIT.md §3.4 — metadataBase was never set, so any relative URL
// passed to alternates.canonical / openGraph.url in a page-level
// generateMetadata() (added across src/app/hotels, /destinations,
// /packages, homepage in this session) would fail to resolve to an
// absolute URL. This is what makes those canonical/OG tags actually
// work correctly.
// MOBILE-01: viewport-fit=cover lets the page use the full phone screen
// (notch / home-bar safe areas are handled with env(safe-area-inset-*)).
// Zoom is intentionally NOT disabled (accessibility).
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0b2f5c',
};

export const metadata: Metadata = {
  applicationName: 'Chalfirr',
  appleWebApp: {
    capable: true,
    title: 'Chalfirr',
    statusBarStyle: 'default',
  },
  metadataBase: new URL(getSiteUrl()),
  title: 'Chalfirr - Your Travel Companion',
  description: 'Book hotels, resorts, homestays and holiday packages with Chalfirr.',
  // SEO-P1: site-wide defaults for link previews (WhatsApp / Facebook / ads).
  // The default image comes from src/app/opengraph-image.tsx.
  openGraph: {
    siteName: 'Chalfirr',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', type: 'image/png' },
      // SPLASH-01: icon-192.png / icon-512.png are 1-byte placeholder files;
      // the real icons are the -2 files (same ones the PWA manifest uses).
      { url: '/icon-192-2.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512-2.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

// SEO_AUDIT.md §3.3 — site-wide Organization/WebSite JSON-LD, present
// on every page via the root layout. Built only from real, existing
// contact data already shown in the site footer (src/data/home.ts
// footerContact) — no invented founding date, social profiles, or
// legal-entity details (RULE 11).
const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: getSiteUrl(),
  email: ORG_CONTACT.email,
  telephone: ORG_CONTACT.phone,
  address: ORG_CONTACT.address,
  // SEO-P1: real file already in /public (helps Google pick the brand logo).
  logo: `${getSiteUrl()}/icon-512-2.png`,
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: getSiteUrl(),
  potentialAction: {
    '@type': 'SearchAction',
    target: `${getSiteUrl()}/hotels?city={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <body className={inter.className}>
        {/* SPLASH-01: animated launch screen, installed app only. The script
            marks <html> before first paint; the overlay is display:none otherwise. */}
        <script dangerouslySetInnerHTML={{ __html: SPLASH_FLAG_SCRIPT }} />
        <AppSplash />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        <RootProvider>
          {children}
          <MobileBottomNav />
          <InstallPrompt />
        </RootProvider>
        {/* GOLIVE-18: cookieless page-view analytics. Switch it on in the
            Vercel dashboard (project -> Analytics); harmless until then. */}
        <Analytics />
        {/* PILOT-02: Meta Pixel — public pages only, off until
            NEXT_PUBLIC_META_PIXEL_ID is set in Vercel. */}
        <MetaPixel />
      </body>
    </html>
  );
}
