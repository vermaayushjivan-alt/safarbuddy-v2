import type { MetadataRoute } from 'next';

// MOBILE-01: lets phones "Add to Home screen" / install Chalfirr so it
// opens full-screen like an app. Uses the valid -2 icons (public/icon-192.png
// and icon-512.png were empty files in the uploaded project).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Chalfirr - Your Travel Companion',
    short_name: 'Chalfirr',
    description: 'Book hotels, resorts, homestays and holiday packages with Chalfirr.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#fbf9f4',
    theme_color: '#0b2f5c',
    icons: [
      { src: '/icon-192-2.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512-2.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      // SPLASH-01: full-bleed version so Android launchers can crop it to any
      // shape (circle/squircle) without clipping the logo.
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
