import { CITY } from "./constants";

/** Deterministic PRNG (mulberry32) so the procedural map stays stable. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Great-circle distance in kilometres. */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** Approximate kilometre span of the city grid (used for px radii). */
export function boundsSpanKm(): { latKm: number; lngKm: number } {
  const b = CITY.bounds;
  const midLat = (b.minLat + b.maxLat) / 2;
  return {
    latKm: haversineKm(b.minLat, midLat, b.maxLat, midLat),
    lngKm: haversineKm(midLat, b.minLng, midLat, b.maxLng),
  };
}

/**
 * Simple equirectangular projection of lat/lng → canvas px.
 * Returns a function mapping a coordinate to x/y with even padding.
 */
export function makeProjector(width: number, height: number, padRatio = 0.07) {
  const b = CITY.bounds;
  const padX = width * padRatio;
  const padY = height * padRatio;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;
  return (lat: number, lng: number): [number, number] => {
    const nx = (lng - b.minLng) / (b.maxLng - b.minLng);
    const ny = 1 - (lat - b.minLat) / (b.maxLat - b.minLat);
    return [padX + nx * innerW, padY + ny * innerH];
  };
}

/** Convert a kilometre radius to pixels for a given canvas height. */
export function kmToPx(km: number, height: number, padRatio = 0.07): number {
  const span = boundsSpanKm().latKm;
  const innerH = height * (1 - padRatio * 2);
  return (km / span) * innerH;
}

export function clampToBounds(lat: number, lng: number): [number, number] {
  const b = CITY.bounds;
  return [
    Math.min(b.maxLat, Math.max(b.minLat, lat)),
    Math.min(b.maxLng, Math.max(b.minLng, lng)),
  ];
}

export function inBounds(lat: number, lng: number): boolean {
  const b = CITY.bounds;
  return lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng;
}
