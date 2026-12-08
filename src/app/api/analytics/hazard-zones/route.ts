import { getHazardZones } from "@/lib/analytics";
import { serverError } from "@/lib/identity";

export const dynamic = "force-dynamic";

/** GET /api/analytics/hazard-zones — K-Means clustered risk zones. */
export async function GET() {
  try {
    const zones = await getHazardZones();
    return Response.json({ zones, computedAt: new Date().toISOString() });
  } catch (err) {
    return serverError(err);
  }
}
