// ROOT PATH: src/lib/geo/ayodhya-landmarks.ts
// SEO-P2/P3 — real, per-hotel "nearby places" data for Ayodhya hotels, and the
// data behind the /hotels/near/[landmark] landing pages.
//
// Distances are computed from each hotel's own latitude/longitude (already in
// the database) against a short list of well-known landmarks, so every page
// shows genuinely different, factual content — no invented text.
//
// Coordinates (decimal degrees) were checked against Wikipedia / Wikivoyage:
//   Ram Mandir            26.7956,   82.1943   (Wikipedia: Ram Mandir)
//   Hanuman Garhi         26.795556, 82.201643 (Wikivoyage: Faizabad)
//   Kanak Bhawan          26.798452, 82.199299 (Wikipedia: Kanak Bhawan)
//   Ram Ki Paidi          26.80937,  82.205595 (Wikivoyage: Faizabad)
//   Ayodhya Dham Junction 26.787784, 82.200604 (Wikivoyage: Faizabad)
//   Ayodhya Airport       26.748034, 82.150781 (Wikipedia: Ayodhya Airport)

export type Landmark = {
  /** URL slug for the landing page: /hotels/near/<slug> */
  slug: string;
  name: string;
  lat: number;
  lng: number;
  /** Whether this landmark gets its own "Hotels near ..." landing page. */
  landing: boolean;
  /** One short, factual sentence (checked against public sources). */
  blurb: string;
  /** Hindi name and the same factual sentence in Hindi (for /hi/ pages). */
  nameHi: string;
  blurbHi: string;
};

export const AYODHYA_LANDMARKS: readonly Landmark[] = [
  {
    slug: 'ram-mandir',
    name: 'Ram Mandir',
    lat: 26.7956,
    lng: 82.1943,
    landing: true,
    blurb:
      'Ram Mandir is the Hindu temple of Ram Lalla (the infant form of Rama) in Ayodhya, consecrated on 22 January 2024.',
    nameHi: 'राम मंदिर',
    blurbHi:
      'राम मंदिर अयोध्या में रामलला (बाल रूप में भगवान राम) का हिंदू मंदिर है, जिसकी प्राण प्रतिष्ठा 22 जनवरी 2024 को हुई।',
  },
  {
    slug: 'hanuman-garhi',
    name: 'Hanuman Garhi',
    lat: 26.795556,
    lng: 82.201643,
    landing: true,
    blurb: 'Hanuman Garhi is a temple of Hanuman in the heart of Ayodhya town.',
    nameHi: 'हनुमान गढ़ी',
    blurbHi: 'हनुमान गढ़ी अयोध्या नगर के बीचों-बीच स्थित हनुमान जी का मंदिर है।',
  },
  {
    slug: 'kanak-bhawan',
    name: 'Kanak Bhawan',
    lat: 26.798452,
    lng: 82.199299,
    landing: true,
    blurb: 'Kanak Bhawan is a temple of Rama and Sita, close to Hanuman Garhi.',
    nameHi: 'कनक भवन',
    blurbHi: 'कनक भवन भगवान राम और माता सीता का मंदिर है, जो हनुमान गढ़ी के पास है।',
  },
  {
    slug: 'ram-ki-paidi',
    name: 'Ram Ki Paidi (Saryu Ghat)',
    lat: 26.80937,
    lng: 82.205595,
    landing: true,
    blurb:
      'Ram Ki Paidi is a series of ghats on the Sarayu River, known for the Ayodhya Deepotsav held during Diwali.',
    nameHi: 'राम की पैड़ी (सरयू घाट)',
    blurbHi:
      'राम की पैड़ी सरयू नदी पर बने घाटों की श्रृंखला है, जो दीवाली पर होने वाले अयोध्या दीपोत्सव के लिए प्रसिद्ध है।',
  },
  {
    slug: 'ayodhya-railway-station',
    name: 'Ayodhya Dham Junction (railway station)',
    lat: 26.787784,
    lng: 82.200604,
    landing: true,
    blurb: 'Ayodhya Dham Junction (station code AY) is the main railway station serving Ayodhya.',
    nameHi: 'अयोध्या धाम जंक्शन (रेलवे स्टेशन)',
    blurbHi: 'अयोध्या धाम जंक्शन (स्टेशन कोड AY) अयोध्या का मुख्य रेलवे स्टेशन है।',
  },
  {
    slug: 'ayodhya-airport',
    name: 'Ayodhya Airport',
    lat: 26.748034,
    lng: 82.150781,
    landing: false,
    blurb: 'Maharishi Valmiki International Airport Ayodhya Dham (IATA: AYJ) serves Ayodhya.',
    nameHi: 'अयोध्या एयरपोर्ट',
    blurbHi: 'महर्षि वाल्मीकि अंतरराष्ट्रीय हवाई अड्डा अयोध्या धाम (IATA: AYJ) अयोध्या को हवाई सेवा देता है।',
  },
];

const RAM_MANDIR = AYODHYA_LANDMARKS[0];

/** A hotel counts as "in Ayodhya" for the nearby block if it is within this many km of Ram Mandir. */
const AYODHYA_RADIUS_KM = 30;

/** A hotel is listed on a "Hotels near X" page if it is within this many km of X. */
export const LANDING_RADIUS_KM = 8;

/**
 * Thin-content guard: a "Hotels near X" page is only submitted to search
 * engines (sitemap + indexable) when it has at least this many real hotels.
 * Below that it still works for visitors but is marked noindex.
 */
export const MIN_HOTELS_TO_INDEX = 3;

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

function validCoords(
  lat: number | null | undefined,
  lng: number | null | undefined
): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

export type NearbyLandmark = {
  name: string;
  km: number;
  /** Present only when this landmark has a landing page. */
  slug?: string;
};

/**
 * Landmarks near a hotel, nearest first. Returns [] when the coordinates are
 * missing/invalid or the hotel is not in the Ayodhya area, so the page simply
 * shows nothing instead of wrong or irrelevant data.
 */
export function getNearbyAyodhyaLandmarks(
  lat: number | null | undefined,
  lng: number | null | undefined
): NearbyLandmark[] {
  if (!validCoords(lat, lng)) return [];
  const hotelLat = lat as number;
  const hotelLng = lng as number;

  if (haversineKm(hotelLat, hotelLng, RAM_MANDIR.lat, RAM_MANDIR.lng) > AYODHYA_RADIUS_KM) {
    return [];
  }

  return AYODHYA_LANDMARKS.map((l) => ({
    name: l.name,
    km: Math.round(haversineKm(hotelLat, hotelLng, l.lat, l.lng) * 10) / 10,
    ...(l.landing ? { slug: l.slug } : {}),
  })).sort((a, b) => a.km - b.km);
}

/** Landmarks that have their own landing page. */
export function getLandingLandmarks(): Landmark[] {
  return AYODHYA_LANDMARKS.filter((l) => l.landing);
}

export function getLandmarkBySlug(slug: string): Landmark | undefined {
  return AYODHYA_LANDMARKS.find((l) => l.landing && l.slug === slug);
}

export type HotelNearLandmark<T> = { hotel: T; km: number };

/**
 * Hotels within `radiusKm` of a landmark, nearest first. Hotels without valid
 * coordinates are skipped (never guessed).
 */
export function hotelsNearLandmark<
  T extends { latitude: number | null; longitude: number | null },
>(
  hotels: readonly T[],
  landmark: Landmark,
  radiusKm: number = LANDING_RADIUS_KM
): HotelNearLandmark<T>[] {
  const out: HotelNearLandmark<T>[] = [];
  for (const hotel of hotels) {
    if (!validCoords(hotel.latitude, hotel.longitude)) continue;
    const km = haversineKm(
      hotel.latitude as number,
      hotel.longitude as number,
      landmark.lat,
      landmark.lng
    );
    if (km <= radiusKm) out.push({ hotel, km: Math.round(km * 10) / 10 });
  }
  return out.sort((a, b) => a.km - b.km);
}

/** "0.8 km" / "under 0.1 km" for display. */
export function formatKm(km: number): string {
  return km < 0.1 ? 'under 0.1 km' : `${km.toFixed(1)} km`;
}

/** Same, in Hindi: "0.8 किमी" / "0.1 किमी से कम". */
export function formatKmHi(km: number): string {
  return km < 0.1 ? '0.1 किमी से कम' : `${km.toFixed(1)} किमी`;
}
