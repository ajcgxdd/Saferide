import { seedIfEmpty } from "@/lib/seed";
import { invalidateAnalyticsCache } from "@/lib/analytics";
import { badRequest, serverError } from "@/lib/identity";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

/** POST /api/seed — populate synthetic demo data (idempotent). */
export async function POST(req: NextRequest) {
  try {
    const force = req.nextUrl.searchParams.get("force") === "1";
    if (force) return badRequest("Forced seeding is disabled", 403);
    const result = await seedIfEmpty();
    if (result.seeded) invalidateAnalyticsCache();
    return Response.json(result);
  } catch (err) {
    return serverError(err);
  }
}


