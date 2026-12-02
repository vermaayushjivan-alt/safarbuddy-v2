// ROOT PATH: verify/maps-link.test.ts
import { describe, expect, it } from "vitest";
import {
  extractFirstUrl,
  isAllowedMapsHost,
  isInIndia,
  parseLatLngFromPageBody,
  parseLatLngFromText,
} from "@/lib/geo/maps-link";

describe("parseLatLngFromText", () => {
  it("prefers the pinned place (!3d!4d) over the map-centre (@)", () => {
    const url =
      "https://www.google.com/maps/place/Hotel/@26.7960,82.1950,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x1!8m2!3d26.795811!4d82.194312";
    expect(parseLatLngFromText(url)).toEqual({ lat: 26.795811, lng: 82.194312 });
  });
  it("reads @lat,lng when there is no pin", () => {
    expect(
      parseLatLngFromText("https://www.google.com/maps/@26.7956,82.1943,15z")
    ).toEqual({ lat: 26.7956, lng: 82.1943 });
  });
  it("reads q= / ll= query forms, including an encoded comma", () => {
    expect(parseLatLngFromText("https://maps.google.com/?q=26.7956,82.1943")).toEqual({ lat: 26.7956, lng: 82.1943 });
    expect(parseLatLngFromText("https://www.google.com/maps?q=26.7956%2C82.1943")).toEqual({ lat: 26.7956, lng: 82.1943 });
  });
  it("accepts pasted plain coordinates", () => {
    expect(parseLatLngFromText("26.7956, 82.1943")).toEqual({ lat: 26.7956, lng: 82.1943 });
    expect(parseLatLngFromText(" (26.7956 82.1943) ")).toEqual({ lat: 26.7956, lng: 82.1943 });
  });
  it("returns null when there is nothing usable", () => {
    expect(parseLatLngFromText("https://maps.app.goo.gl/abc123")).toBeNull();
    expect(parseLatLngFromText("hello")).toBeNull();
    expect(parseLatLngFromText("999.1, 200.2")).toBeNull();
  });
});

describe("page body + helpers", () => {
  it("reads Google's embedded [null,null,lat,lng]", () => {
    expect(parseLatLngFromPageBody('x[null,null,26.795811,82.194312]y')).toEqual({ lat: 26.795811, lng: 82.194312 });
  });
  it("extracts the first URL from shared text", () => {
    expect(extractFirstUrl("Hotel X https://maps.app.goo.gl/AbC12 thanks")).toBe("https://maps.app.goo.gl/AbC12");
    expect(extractFirstUrl("no link here")).toBeNull();
  });
  it("only allows Google hosts (SSRF guard)", () => {
    expect(isAllowedMapsHost("maps.app.goo.gl")).toBe(true);
    expect(isAllowedMapsHost("www.google.com")).toBe(true);
    expect(isAllowedMapsHost("evil.example.com")).toBe(false);
    expect(isAllowedMapsHost("localhost")).toBe(false);
    expect(isAllowedMapsHost("169.254.169.254")).toBe(false);
    expect(isAllowedMapsHost("google.com.evil.com")).toBe(false);
  });
  it("flags locations outside India", () => {
    expect(isInIndia(26.7956, 82.1943)).toBe(true);
    expect(isInIndia(51.5, -0.12)).toBe(false);
    expect(isInIndia(82.1943, 26.7956)).toBe(false); // swapped
  });
});
