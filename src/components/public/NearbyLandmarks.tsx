// ROOT PATH: src/components/public/NearbyLandmarks.tsx
// SEO-P2 — "Nearby places" block on hotel pages. Server component, no client JS.
// Only renders when the hotel has coordinates inside the Ayodhya area.
// SEO-P3 — landmark names link to the matching "Hotels near ..." page
// (internal linking), when that landmark has one.
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { formatKm, type NearbyLandmark } from '@/lib/geo/ayodhya-landmarks';

export default function NearbyLandmarks({
  landmarks,
  hotelName,
}: {
  landmarks: NearbyLandmark[];
  hotelName: string;
}) {
  if (landmarks.length === 0) return null;

  return (
    <section aria-labelledby="nearby-heading" className="mt-10">
      <h2
        id="nearby-heading"
        className="font-display text-[22px] leading-tight text-deep"
      >
        Nearby places in Ayodhya
      </h2>
      <p className="mt-1 text-[13px] text-ink/60">
        Distance from {hotelName} to Ayodhya&apos;s main places.
      </p>

      <ul className="mt-4 divide-y divide-deep/10 rounded-2xl border border-deep/15 bg-white">
        {landmarks.map((l) => (
          <li
            key={l.name}
            className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]"
          >
            <span className="flex items-center gap-2 text-deep">
              <MapPin size={16} className="shrink-0 text-orange" aria-hidden />
              {l.slug ? (
                <Link
                  href={`/hotels/near/${l.slug}`}
                  className="focus-ring underline-offset-2 hover:underline"
                >
                  {l.name}
                </Link>
              ) : (
                l.name
              )}
            </span>
            <span className="shrink-0 font-heading font-semibold text-deep">
              {formatKm(l.km)}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-2 text-[12px] text-ink/50">
        Approximate straight-line distances. Actual road distance and travel
        time may be longer.
      </p>
    </section>
  );
}
