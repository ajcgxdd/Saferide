import { readObject, coordinate, textField } from "@/lib/validation";
import { db } from "@/db";
import { incidentReports } from "@/db/schema";
import { desc } from "drizzle-orm";
import {
  getDemoCommuter,
  badRequest,
  serverError,
} from "@/lib/identity";
import { INCIDENT_CATEGORIES, nearestArea } from "@/lib/constants";
import { invalidateAnalyticsCache } from "@/lib/analytics";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** GET /api/incidents — recent incident reports (?limit=). */
export async function GET(req: NextRequest) {
  try {
    const limit = Math.min(
      200,
      Math.max(1, Math.trunc(Number(req.nextUrl.searchParams.get("limit") ?? 80)) || 80),
    );
    const rows = await db
      .select()
      .from(incidentReports)
      .orderBy(desc(incidentReports.occurredAt))
      .limit(limit);
    return Response.json(
      rows.map((r) => ({
        id: r.id,
        category: r.category,
        description: r.description,
        area: r.area,
        lat: r.lat,
        lng: r.lng,
        occurredAt: r.occurredAt.toISOString(),
      })),
    );
  } catch (err) {
    return serverError(err);
  }
}

/** POST /api/incidents — file a new report (feeds the ML pipeline). */
export async function POST(req: NextRequest) {
  try {
    const body = await readObject(req);
    const category = typeof body.category === "string" ? body.category : "";
    if (body.anonymous !== undefined && typeof body.anonymous !== "boolean") return badRequest("anonymous must be a boolean");
    if (!INCIDENT_CATEGORIES.includes(category as (typeof INCIDENT_CATEGORIES)[number])) {
      return badRequest(
        `category must be one of ${INCIDENT_CATEGORIES.join(", ")}`,
      );
    }
    const lat = coordinate(body.lat, "lat");
    const lng = coordinate(body.lng, "lng");

    let commuterId: string | null = null;
    if (!body.anonymous) {
      commuterId = (await getDemoCommuter())?.id ?? null;
    }

    const [row] = await db
      .insert(incidentReports)
      .values({
        commuterId,
        category,
        description: textField(body.description, "description", 500, ""),
        area: nearestArea(lat, lng),
        lat,
        lng,
        occurredAt: new Date(),
      })
      .returning();

    invalidateAnalyticsCache();
    return Response.json({ id: row.id, ok: true });
  } catch (err) {
    return serverError(err);
  }
}
