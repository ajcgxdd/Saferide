import { InputError } from "./validation";
import { db } from "@/db";
import { commuters, guardians } from "@/db/schema";
import { eq } from "drizzle-orm";
import { DEMO } from "./constants";

/**
 * Demo-mode identity resolution. The full Django project uses session auth;
 * this Next.js port runs a single-tenant demo resolved to seeded identities.
 */
export async function getDemoCommuter() {
  const [row] = await db
    .select()
    .from(commuters)
    .where(eq(commuters.email, DEMO.commuterEmail))
    .limit(1);
  return row ?? null;
}

export async function getDemoGuardian() {
  const [row] = await db
    .select()
    .from(guardians)
    .where(eq(guardians.email, DEMO.guardianEmail))
    .limit(1);
  return row ?? null;
}

export function badRequest(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

export function serverError(err: unknown) {
  if (err instanceof InputError) return badRequest(err.message);
  // Database errors can include query parameters such as names and locations.
  console.error("[api] Request failed", err instanceof Error ? err.name : "UnknownError");
  return Response.json({ error: "Unexpected server error" }, { status: 500 });
}
