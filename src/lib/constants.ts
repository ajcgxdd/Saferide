/**
 * Shared domain constants for SafeRide.
 * The demo city grid is anchored around central Delhi coordinates,
 * matching the original Django project's dataset.
 */

export const CITY = {
  name: "New Delhi",
  bounds: {
    minLat: 28.5,
    maxLat: 28.68,
    minLng: 77.16,
    maxLng: 77.27,
  },
} as const;

export type Hotspot = {
  name: string;
  lat: number;
  lng: number;
};

/** Named districts rendered on the map and used as report/ride anchors. */
export const HOTSPOTS: Hotspot[] = [
  { name: "Connaught Place", lat: 28.6312, lng: 77.2196 },
  { name: "Khan Market", lat: 28.6004, lng: 77.2274 },
  { name: "Lajpat Nagar", lat: 28.5677, lng: 77.2434 },
  { name: "Hauz Khas", lat: 28.5494, lng: 77.1947 },
  { name: "Karol Bagh", lat: 28.6521, lng: 77.1906 },
  { name: "Chandni Chowk", lat: 28.6562, lng: 77.231 },
  { name: "AIIMS", lat: 28.5672, lng: 77.21 },
  { name: "Saket", lat: 28.5245, lng: 77.2066 },
];

/** The five zone anchors the seeded incident clusters orbit around. */
export const CLUSTER_ANCHORS: Hotspot[] = [
  HOTSPOTS[0], // Connaught Place
  HOTSPOTS[1], // Khan Market
  HOTSPOTS[2], // Lajpat Nagar
  HOTSPOTS[4], // Karol Bagh
  HOTSPOTS[5], // Chandni Chowk
];

export const INCIDENT_CATEGORIES = [
  "Harassment",
  "Catcalling",
  "Theft",
  "Stalking",
  "Suspicious Activity",
  "Assault",
] as const;

export type IncidentCategory = (typeof INCIDENT_CATEGORIES)[number];

/** Category → accent color used across map markers, chips and charts. */
export const CATEGORY_COLORS: Record<string, string> = {
  Harassment: "#ff3e63",
  Catcalling: "#a78bfa",
  Theft: "#ffb454",
  Stalking: "#5aa8ff",
  "Suspicious Activity": "#36dba7",
  Assault: "#ff7ad9",
};

export const RISK_COLORS = {
  High: "#ff3e63",
  Medium: "#ffb454",
  Low: "#36dba7",
} as const;

/** Resolve the nearest named hotspot to a coordinate (for area labelling). */
export function nearestArea(lat: number, lng: number): string {
  let best = HOTSPOTS[0];
  let bestD = Number.POSITIVE_INFINITY;
  for (const h of HOTSPOTS) {
    const d = (h.lat - lat) ** 2 + (h.lng - lng) ** 2;
    if (d < bestD) {
      bestD = d;
      best = h;
    }
  }
  return best.name;
}

/** Demo identities used by the seeded single-tenant demo mode. */
export const DEMO = {
  commuterEmail: "aanya@saferide.app",
  guardianEmail: "meera@saferide.app",
};
