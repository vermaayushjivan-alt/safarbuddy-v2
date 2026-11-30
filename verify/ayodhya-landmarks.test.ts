// ROOT PATH: verify/ayodhya-landmarks.test.ts
import { describe, expect, it } from "vitest";
import {
  AYODHYA_LANDMARKS,
  MIN_HOTELS_TO_INDEX,
  formatKm,
  formatKmHi,
  getLandingLandmarks,
  getLandmarkBySlug,
  getNearbyAyodhyaLandmarks,
  haversineKm,
  hotelsNearLandmark,
} from "@/lib/geo/ayodhya-landmarks";

describe("haversineKm", () => {
  it("is 0 for the same point and symmetric", () => {
    expect(haversineKm(26.8, 82.2, 26.8, 82.2)).toBeCloseTo(0, 5);
    const a = haversineKm(26.7956, 82.1943, 26.795556, 82.201643);
    const b = haversineKm(26.795556, 82.201643, 26.7956, 82.1943);
    expect(a).toBeCloseTo(b, 6);
  });
  it("Ram Mandir -> Hanuman Garhi is roughly 0.7 km", () => {
    const d = haversineKm(26.7956, 82.1943, 26.795556, 82.201643);
    expect(d).toBeGreaterThan(0.6);
    expect(d).toBeLessThan(0.9);
  });
  it("Ram Mandir -> airport is roughly 7 km straight-line", () => {
    const d = haversineKm(26.7956, 82.1943, 26.748034, 82.150781);
    expect(d).toBeGreaterThan(6.4);
    expect(d).toBeLessThan(7.3);
  });
});

describe("getNearbyAyodhyaLandmarks", () => {
  it("returns every landmark sorted nearest-first for an Ayodhya hotel", () => {
    const list = getNearbyAyodhyaLandmarks(26.7985, 82.2);
    expect(list).toHaveLength(AYODHYA_LANDMARKS.length);
    const kms = list.map((l) => l.km);
    expect([...kms].sort((x, y) => x - y)).toEqual(kms);
    expect(list.find((l) => l.name === "Ram Mandir")).toBeTruthy();
  });
  it("returns [] for hotels outside Ayodhya (e.g. Lucknow)", () => {
    expect(getNearbyAyodhyaLandmarks(26.8467, 80.9462)).toEqual([]);
  });
  it("returns [] for missing or invalid coordinates", () => {
    expect(getNearbyAyodhyaLandmarks(null, null)).toEqual([]);
    expect(getNearbyAyodhyaLandmarks(undefined, 82.2)).toEqual([]);
    expect(getNearbyAyodhyaLandmarks(NaN, 82.2)).toEqual([]);
    expect(getNearbyAyodhyaLandmarks(200, 82.2)).toEqual([]);
  });
});

describe("formatKm", () => {
  it("formats distances", () => {
    expect(formatKm(0.8)).toBe("0.8 km");
    expect(formatKm(12)).toBe("12.0 km");
    expect(formatKm(0.04)).toBe("under 0.1 km");
  });
});

describe("landing pages data", () => {
  it("has unique slugs and the airport has no landing page", () => {
    const slugs = AYODHYA_LANDMARKS.map((l) => l.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(getLandmarkBySlug("ayodhya-airport")).toBeUndefined();
    expect(getLandmarkBySlug("ram-mandir")?.name).toBe("Ram Mandir");
    expect(getLandingLandmarks().length).toBe(AYODHYA_LANDMARKS.length - 1);
  });

  it("nearby list links only landmarks that have a landing page", () => {
    const list = getNearbyAyodhyaLandmarks(26.7985, 82.2);
    expect(list.find((l) => l.name === "Ayodhya Airport")?.slug).toBeUndefined();
    expect(list.find((l) => l.name === "Ram Mandir")?.slug).toBe("ram-mandir");
  });

  it("hotelsNearLandmark filters by radius, skips missing coords, sorts nearest-first", () => {
    const ram = getLandmarkBySlug("ram-mandir")!;
    const hotels = [
      { id: "far", latitude: 26.9, longitude: 82.4 }, // ~25 km away
      { id: "nocoords", latitude: null, longitude: null },
      { id: "b", latitude: 26.7985, longitude: 82.2 },
      { id: "a", latitude: 26.7957, longitude: 82.1945 },
    ];
    const res = hotelsNearLandmark(hotels, ram);
    expect(res.map((r) => r.hotel.id)).toEqual(["a", "b"]);
    expect(res[0].km).toBeLessThan(res[1].km);
  });

  it("thin-content threshold is a sane positive integer", () => {
    expect(Number.isInteger(MIN_HOTELS_TO_INDEX)).toBe(true);
    expect(MIN_HOTELS_TO_INDEX).toBeGreaterThanOrEqual(2);
  });
});

describe("Hindi landing data", () => {
  it("every landmark has a Hindi name and sentence in Devanagari", () => {
    for (const l of AYODHYA_LANDMARKS) {
      expect(l.nameHi).toMatch(/[\u0900-\u097F]/);
      expect(l.blurbHi).toMatch(/[\u0900-\u097F]/);
    }
  });
  it("formats Hindi distances", () => {
    expect(formatKmHi(0.8)).toBe("0.8 किमी");
    expect(formatKmHi(0.04)).toBe("0.1 किमी से कम");
  });
});
