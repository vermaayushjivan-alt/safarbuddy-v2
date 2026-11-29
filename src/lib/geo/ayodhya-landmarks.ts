// ROOT PATH: src/lib/geo/ayodhya-landmarks.ts
// SEO-P2 — real, per-hotel "nearby places" data for Ayodhya hotels.
//
// Distances are computed from the hotel's own latitude/longitude (already in
// the database) against a short list of well-known landmarks, so every hotel
// page gets genuinely different, factual content — no invented text.
//
// Coordinates (decimal degrees) were checked against Wikipedia / Wikivoyage:
//   Ram Mandir            26.7956,   82.1943   (Wikipedia: Ram Mandir)
//   Hanuman Garhi         26.795556, 82.201643 (Wikivoyage: Faizabad)
//   Kanak Bhawan          26.798452, 82.199299 (Wikipedia: Kanak Bhawan)
//   Ram Ki Paidi          26.80937,  82.205595 (Wikivoyage: Faizabad)
//   Ayodhya Dham Junction 26.787784, 82.200604 (Wikivoyage: Faizabad)
//   Ayodhya Airport       26.748034, 82.150781 (Wikipedia: Ayodhya Airport)

export type Landmark = {
  name: string;
  lat: number;
  lng: number;
};

export const AYODHYA_LANDMARKS: readonly Landmark[] = [
  { name: 'Ram Mandir', lat: 26.7956, lng: 82.1943 },
  { name: 'Hanuman Garhi', lat: 26.795556, lng: 82.201643 },
  { name: 'Kanak Bhawan', lat: 26.798452, lng: 82.199299 },
  { name: 'Ram Ki Paidi (Saryu Ghat)', lat: 26.80937, lng: 82.205595 },
  { name: 'Ayodhya Dham Junction (railway station)', lat: 26.787784, lng: 82.200604 },
  { name: 'Ayodhya Airport', lat: 26.748034, lng: 82.150781 },
];

const RAM_MANDIR = AYODHYA_LANDMARKS[0];

/** A hotel counts as "in Ayodhya" for this block if it is within this many km of Ram Mandir. */
const AYODHYA_RADIUS_KM = 30;

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Great-circle (straight-line) distance in km. */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export type NearbyLandmark = { name: string; km: number };

/**
 * Landmarks near a hotel, nearest first. Returns [] when the coordinates are
 * missing/invalid or the hotel is not in the Ayodhya area, so the page simply
 * shows nothing instead of wrong or irrelevant data.
 */
export function getNearbyAyodhyaLandmarks(
  lat: number | null | undefined,
  lng: number | null | undefined
): NearbyLandmark[] {
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) > 90 ||
    Math.abs(lng) > 180
  ) {
    return [];
  }

  if (haversineKm(lat, lng, RAM_MANDIR.lat, RAM_MANDIR.lng) > AYODHYA_RADIUS_KM) {
    return [];
  }

  return AYODHYA_LANDMARKS.map((l) => ({
    name: l.name,
    km: Math.round(haversineKm(lat, lng, l.lat, l.lng) * 10) / 10,
  })).sort((a, b) => a.km - b.km);
}

/** "0.8 km" / "under 0.1 km" for display. */
export function formatKm(km: number): string {
  return km < 0.1 ? 'under 0.1 km' : `${km.toFixed(1)} km`;
}
