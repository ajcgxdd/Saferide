import { readObject, validateId } from "@/lib/validation";
import { db } from "@/db";
import { sosRequests } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";
import { getDemoGuardian, badRequest, serverError } from "@/lib/identity";
import type { NextRequest } from "next/server";

const ALLOWED = ["accepted", "declined", "resolved", "cancelled"] as const;
type Allowed = (typeof ALLOWED)[number];

/** PATCH /api/sos/[id] — guardian actions & commuter cancellation. */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    validateId(id);
    const body = await readObject(req);
    const status = body.status as Allowed;
    if (!ALLOWED.includes(status)) {
      return badRequest(`status must be one of ${ALLOWED.join(", ")}`);
    }

    let guardianId: string | null = null;
    if (status === "accepted" || status === "declined") {
      guardianId = (await getDemoGuardian())?.id ?? null;
      if (!guardianId) return badRequest("Demo guardian unavailable", 409);
    }

    const allowedFrom = status === "cancelled" ? ["pending", "accepted"] as const
      : status === "resolved" ? ["accepted"] as const : ["pending"] as const;
    const [row] = await db
      .update(sosRequests)
      .set({
        status,
        ...(guardianId ? { guardianId } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(sosRequests.id, id), inArray(sosRequests.status, [...allowedFrom])))
      .returning();

    if (!row) {
      const [existing] = await db.select({ id: sosRequests.id }).from(sosRequests).where(eq(sosRequests.id, id));
      return existing ? badRequest("Alert status has changed. Refresh and try again.", 409)
        : badRequest("SOS alert not found", 404);
    }
    return Response.json({ id: row.id, status: row.status });
  } catch (err) {
    return serverError(err);
  }
}
