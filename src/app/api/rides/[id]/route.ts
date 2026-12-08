import { readObject, validateId, coordinate } from "@/lib/validation";
import { db } from "@/db";
import { rides } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getDemoCommuter, badRequest, serverError } from "@/lib/identity";
import type { NextRequest } from "next/server";

/**
 * PATCH /api/rides/[id]
 *  - { action: "end" }            → mark completed
 *  - { lat, lng }                 → live GPS update (start coords track last fix)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    validateId(id);
    const body = await readObject(req);

    const commuter = await getDemoCommuter();
    if (!commuter) return badRequest("Ride not found", 404);
    const owner = and(eq(rides.id, id), eq(rides.commuterId, commuter.id));
    if (body.action !== undefined && body.action !== "end") return badRequest("Unknown ride action");
    const ending = body.action === "end";
    const changes = ending
      ? { status: "completed" as const, endedAt: new Date() }
      : { startLat: coordinate(body.lat, "lat"), startLng: coordinate(body.lng, "lng") };
    const [row] = await db.update(rides).set(changes)
      .where(and(owner, eq(rides.status, "active"))).returning({ status: rides.status });
    if (row) return Response.json(ending ? { id, status: row.status } : { id, ok: true });

    const [existing] = await db.select({ status: rides.status }).from(rides).where(owner);
    if (!existing) return badRequest("Ride not found", 404);
    if (ending) return Response.json({ id, status: existing.status });
    return badRequest("Ride already completed", 409);
  } catch (err) {
    return serverError(err);
  }
}
