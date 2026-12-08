import { coordinate } from "@/lib/validation";
import { getIncidentProbability } from "@/lib/analytics";
import { badRequest, serverError } from "@/lib/identity";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/analytics/incident-probability?lat=&lng=&hour=
 * Logistic-regression incident probability for a place + time.
 */
export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams;
    const lat = coordinate(q.get("lat"), "lat");
    const lng = coordinate(q.get("lng"), "lng");
    const hour =
      q.get("hour") === null ? new Date().getHours() : Number(q.get("hour"));
    if (!Number.isFinite(hour) || q.get("hour")?.trim() === "") {
      return badRequest("hour must be a number");
    }
    const result = await getIncidentProbability(lat, lng, Math.max(0, Math.min(23, Math.round(hour))));
    return Response.json(result);
  } catch (err) {
    return serverError(err);
  }
}
