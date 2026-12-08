import { getStats } from "@/lib/analytics";
import { serverError } from "@/lib/identity";

export const dynamic = "force-dynamic";

/** GET /api/stats — aggregate safety metrics for both dashboards. */
export async function GET() {
  try {
    return Response.json(await getStats());
  } catch (err) {
    return serverError(err);
  }
}
