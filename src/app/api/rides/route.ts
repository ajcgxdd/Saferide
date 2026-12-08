import { readObject, textField, coordinate } from "@/lib/validation";
import { db } from "@/db";
import { incidentReports, rides } from "@/db/schema";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { getDemoCommuter, badRequest, serverError } from "@/lib/identity";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** GET /api/rides — rider's trips with linked incident counts. */
export async function GET() {
  try {
    const commuter = await getDemoCommuter();
    if (!commuter) return Response.json([]);

    const rows = await db
      .select()
      .from(rides)
      .where(eq(rides.commuterId, commuter.id))
      .orderBy(desc(rides.startedAt))
      .limit(25);

    const ids = rows.map((r) => r.id);
    const counts =
      ids.length === 0
        ? []
        : await db
            .select({
              rideId: incidentReports.rideId,
              c: sql<number>`count(*)::int`,
            })
            .from(incidentReports)
            .where(inArray(incidentReports.rideId, ids))
            .groupBy(incidentReports.rideId);
    const countMap = new Map(counts.map((c) => [c.rideId, c.c]));

    return Response.json(
      rows.map((r) => ({
        id: r.id,
        startLocation: r.startLocation,
        endLocation: r.endLocation,
        vehicleType: r.vehicleType,
        vehicleNumber: r.vehicleNumber,
        status: r.status,
        startedAt: r.startedAt.toISOString(),
        endedAt: r.endedAt ? r.endedAt.toISOString() : null,
        startLat: r.startLat,
        startLng: r.startLng,
        endLat: r.endLat,
        endLng: r.endLng,
        incidentCount: countMap.get(r.id) ?? 0,
      })),
    );
  } catch (err) {
    return serverError(err);
  }
}

/** POST /api/rides — start a new ride. */
export async function POST(req: NextRequest) {
  try {
    const commuter = await getDemoCommuter();
    if (!commuter) return badRequest("Demo commuter not seeded yet", 409);

    const body = await readObject(req);

    const [row] = await db
      .insert(rides)
      .values({
        commuterId: commuter.id,
        startLocation: textField(body.startLocation, "startLocation", 120),
        endLocation: textField(body.endLocation, "endLocation", 120),
        vehicleType: textField(body.vehicleType, "vehicleType", 40, "Cab"),
        vehicleNumber: textField(body.vehicleNumber, "vehicleNumber", 20, ""),
        startLat: body.startLat == null ? null : coordinate(body.startLat, "lat"),
        startLng: body.startLng == null ? null : coordinate(body.startLng, "lng"),
        endLat: body.endLat == null ? null : coordinate(body.endLat, "lat"),
        endLng: body.endLng == null ? null : coordinate(body.endLng, "lng"),
      })
      .returning();

    return Response.json({ id: row.id, ok: true });
  } catch (err) {
    return serverError(err);
  }
}
