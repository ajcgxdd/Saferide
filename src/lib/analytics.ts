import { db } from "@/db";
import { incidentReports, sosRequests, rides, trustedContacts } from "@/db/schema";
import { sql } from "drizzle-orm";
import { CITY, INCIDENT_CATEGORIES } from "./constants";
import { haversineKm, mulberry32 } from "./geo";
import {
  kmeans,
  trainLogisticRegression,
  predictProbability,
  type LogRegModel,
  type Vec,
} from "./ml";
import type { HazardZone, ProbabilityDTO, RiskLevel, StatsDTO } from "./types";

/* ---------------------------------------------------------------------------
 * AnalyticsService — mirrors the Django analytics_app pipeline.
 * Models are cached in-process (single Node server) to avoid per-request
 * retraining between data changes or cache expiration.
 * ------------------------------------------------------------------------- */

const ZONE_TTL_MS = 60_000;
const MODEL_TTL_MS = 15 * 60_000;

let zoneCache: { at: number; zones: HazardZone[] } | null = null;
let modelCache: { at: number; model: LogRegModel; trainedOn: number } | null =
  null;

const GREEK = ["Alpha", "Beta", "Gamma", "Delta", "Epsilon", "Zeta"];

function riskLabel(pct: number): RiskLevel {
  if (pct >= 62) return "High";
  if (pct >= 34) return "Medium";
  return "Low";
}

/* ------------------------------ Hazard Zones ------------------------------ */

export async function getHazardZones(force = false): Promise<HazardZone[]> {
  if (!force && zoneCache && Date.now() - zoneCache.at < ZONE_TTL_MS) {
    return zoneCache.zones;
  }

  const rows = await db
    .select({
      lat: incidentReports.lat,
      lng: incidentReports.lng,
      category: incidentReports.category,
    })
    .from(incidentReports);

  if (rows.length < 6) {
    zoneCache = { at: Date.now(), zones: [] };
    return [];
  }

  const points: Vec[] = rows.map((r) => [r.lat, r.lng]);
  const k = Math.min(5, Math.max(3, Math.floor(rows.length / 12)));
  const { centroids, assignments } = kmeans(points, k, 11);

  type Bucket = { idx: number[] };
  const buckets: Bucket[] = centroids.map(() => ({ idx: [] }));
  assignments.forEach((c, i) => buckets[c].idx.push(i));

  const ranked = buckets
    .map((b, ci) => ({ ci, idx: b.idx }))
    .sort((a, b) => b.idx.length - a.idx.length);

  const zones: HazardZone[] = ranked.map(({ ci, idx }, rank) => {
    const [clat, clng] = centroids[ci];
    let radiusKm = 0.5;
    const catCount = new Map<string, number>();
    for (const i of idx) {
      radiusKm = Math.max(
        radiusKm,
        Math.min(2.6, haversineKm(clat, clng, points[i][0], points[i][1]) + 0.35),
      );
      const cat = rows[i].category;
      catCount.set(cat, (catCount.get(cat) ?? 0) + 1);
    }
    const topCategory =
      [...catCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Other";
    const riskLevel: RiskLevel =
      rank === 0 ? "High" : rank <= 2 ? "Medium" : "Low";
    return {
      id: `zone-${rank}`,
      label: `Zone ${GREEK[rank] ?? rank}`,
      lat: clat,
      lng: clng,
      radiusKm: Math.round(radiusKm * 100) / 100,
      incidentCount: idx.length,
      riskLevel,
      topCategory,
    };
  });

  zoneCache = { at: Date.now(), zones };
  return zones;
}

/* -------------------------- Incident Probability -------------------------- */

interface TrainingSet {
  X: number[][];
  y: number[];
}

async function buildTrainingSet(): Promise<TrainingSet> {
  const rows = await db
    .select({
      lat: incidentReports.lat,
      lng: incidentReports.lng,
      hour: sql<number>`extract(hour from ${incidentReports.occurredAt})::int`,
    })
    .from(incidentReports);

  const X: number[][] = [];
  const y: number[] = [];

  // Positive samples — every historical incident.
  for (const r of rows) {
    X.push([r.hour, r.lat, r.lng]);
    y.push(1);
  }

  // Negative samples — synthesised "safe journeys": mostly daylight hours at
  // random coordinates. Deterministic RNG keeps the model stable per boot.
  const rand = mulberry32(99);
  const b = CITY.bounds;
  const nNeg = Math.max(40, Math.floor(rows.length * 1.15));
  for (let i = 0; i < nNeg; i++) {
    const lat = b.minLat + rand() * (b.maxLat - b.minLat);
    const lng = b.minLng + rand() * (b.maxLng - b.minLng);
    const hour =
      rand() < 0.72
        ? 6 + Math.floor(rand() * 13) // 06:00–18:00
        : Math.floor(rand() * 24);
    X.push([hour, lat, lng]);
    y.push(0);
  }
  return { X, y };
}

async function getModel(): Promise<{ model: LogRegModel; trainedOn: number }> {
  if (modelCache && Date.now() - modelCache.at < MODEL_TTL_MS) {
    return modelCache;
  }
  const { X, y } = await buildTrainingSet();
  const model = trainLogisticRegression(X, y, { iters: 650, lr: 0.45 });
  modelCache = { at: Date.now(), model, trainedOn: y.length };
  return modelCache;
}

export async function getIncidentProbability(
  lat: number,
  lng: number,
  hour: number,
): Promise<ProbabilityDTO> {
  const { model, trainedOn } = await getModel();
  const p = predictProbability(model, [hour, lat, lng]);
  const pct = Math.min(97, Math.max(3, Math.round(p * 1000) / 10));
  return {
    probability: pct,
    riskLevel: riskLabel(pct),
    hour,
    lat,
    lng,
    trainedOn,
  };
}

/* --------------------------- Guardian / Global Stats ---------------------- */

export async function getStats(): Promise<StatsDTO> {
  const [counts] = await db.select({
    incidentsTotal: sql<number>`(select count(*)::int from ${incidentReports})`,
    incidents24h: sql<number>`(select count(*)::int from ${incidentReports}
      where ${incidentReports.occurredAt} >= now() - interval '24 hours')`,
    ridesTotal: sql<number>`(select count(*)::int from ${rides})`,
    contactsTotal: sql<number>`(select count(*)::int from ${trustedContacts})`,
    sosTotal: sql<number>`count(*)::int`,
    sosActive: sql<number>`(count(*) filter (where ${sosRequests.status} in ('pending', 'accepted')))::int`,
    resolutionRate: sql<number>`coalesce(round(100.0 * count(*) filter (where ${sosRequests.status} = 'resolved')
      / nullif(count(*), 0)), 100)::int`,
    avgResponseMins: sql<number>`coalesce(round(avg(extract(epoch from
      (${sosRequests.updatedAt} - ${sosRequests.createdAt})) / 60)
      filter (where ${sosRequests.status} in ('accepted', 'resolved')), 1), 0)::float8`,
  }).from(sosRequests);

  const byHourRows = await db
    .select({
      hour: sql<number>`extract(hour from ${incidentReports.occurredAt})::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(incidentReports)
    .groupBy(sql`1`);
  const hourMap = new Map(byHourRows.map((r) => [r.hour, r.count]));
  const byHour = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    count: hourMap.get(h) ?? 0,
  }));

  const catRows = await db
    .select({
      category: incidentReports.category,
      count: sql<number>`count(*)::int`,
    })
    .from(incidentReports)
    .groupBy(incidentReports.category);
  const catMap = new Map(catRows.map((r) => [r.category, r.count]));
  const byCategory = [...INCIDENT_CATEGORIES]
    .map((c) => ({ category: c as string, count: catMap.get(c) ?? 0 }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  return {
    counts,
    byHour,
    byCategory,
  };
}

/** Used by newly created data to invalidate caches immediately. */
export function invalidateAnalyticsCache() {
  zoneCache = null;
  modelCache = null;
}
