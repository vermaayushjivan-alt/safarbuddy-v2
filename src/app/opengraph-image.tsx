// ROOT PATH: src/app/opengraph-image.tsx
// SEO-P1 — default link-preview image (WhatsApp / Facebook / Google) for any
// page that does not supply its own. Generated, so no binary asset to manage.
import { ImageResponse } from 'next/og';

export const alt = 'Chalfirr — book hotels, resorts and homestays';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 90px',
          background: '#0b2f5c',
          color: '#ffffff',
        }}
      >
        <div style={{ display: 'flex', fontSize: 120, fontWeight: 700, letterSpacing: -2 }}>
          <span>Chal</span>
          <span style={{ color: '#ff6a2b' }}>firr</span>
        </div>
        <div style={{ marginTop: 24, fontSize: 44, opacity: 0.92 }}>
          Book hotels, resorts and homestays
        </div>
        <div
          style={{
            marginTop: 48,
            display: 'flex',
            width: 160,
            height: 8,
            borderRadius: 4,
            background: '#ff6a2b',
          }}
        />
      </div>
    ),
    size
  );
}
