import { readObject, coordinate } from "@/lib/validation";
import { db } from "@/db";
import { commuters, guardians, sosRequests } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getDemoCommuter, badRequest, serverError } from "@/lib/identity";
import { nearestArea } from "@/lib/constants";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** GET /api/sos — list alerts (?active=1 limits to pending/accepted). */
export async function GET(req: NextRequest) {
  try {
    const activeOnly = req.nextUrl.searchParams.get("active") === "1";
    const base = db
      .select({
        id: sosRequests.id,
        status: sosRequests.status,
        lat: sosRequests.lat,
        lng: sosRequests.lng,
        area: sosRequests.area,
        createdAt: sosRequests.createdAt,
        updatedAt: sosRequests.updatedAt,
        commuterName: commuters.name,
        guardianName: guardians.name,
      })
      .from(sosRequests)
      .leftJoin(commuters, eq(sosRequests.commuterId, commuters.id))
      .leftJoin(guardians, eq(sosRequests.guardianId, guardians.id))
      .orderBy(desc(sosRequests.createdAt))
      .limit(30);

    const rows = activeOnly
      ? await base.where(inArray(sosRequests.status, ["pending", "accepted"]))
      : await base;

    return Response.json(
      rows.map((r) => ({
        ...r,
        commuterName: r.commuterName ?? "Unknown commuter",
        guardianName: r.guardianName,
      })),
    );
  } catch (err) {
    return serverError(err);
  }
}

/**
 * POST /api/sos — trigger a new SOS alert.
 * Any previous active alert for the commuter is auto-cancelled (rate-limit
 * parity with the Django implementation).
 */
export async function POST(req: NextRequest) {
  try {
    const commuter = await getDemoCommuter();
    if (!commuter) return badRequest("Demo commuter not seeded yet", 409);

    const body = await readObject(req);
    const lat = coordinate(body.lat, "lat");
    const lng = coordinate(body.lng, "lng");

    const [row] = await db.transaction(async (tx) => {
      await tx.select({ id: commuters.id }).from(commuters)
        .where(eq(commuters.id, commuter.id)).for("update");
      await tx
        .update(sosRequests)
        .set({ status: "cancelled", updatedAt: new Date() })
        .where(
          and(
            eq(sosRequests.commuterId, commuter.id),
            inArray(sosRequests.status, ["pending", "accepted"]),
          ),
        );

      return tx
        .insert(sosRequests)
        .values({
          commuterId: commuter.id,
          lat,
          lng,
          area: nearestArea(lat, lng),
          status: "pending",
        })
        .returning();
    });

    return Response.json({
      id: row.id,
      status: row.status,
      lat: row.lat,
      lng: row.lng,
      area: row.area,
      commuterName: commuter.name,
      guardianName: null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    });
  } catch (err) {
    return serverError(err);
  }
}
