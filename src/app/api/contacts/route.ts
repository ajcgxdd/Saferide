import { readObject, textField } from "@/lib/validation";
import { db } from "@/db";
import { commuters, trustedContacts } from "@/db/schema";
import { asc, eq, sql } from "drizzle-orm";
import { getDemoCommuter, badRequest, serverError } from "@/lib/identity";
import type { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const MAX_CONTACTS = 3;

/** GET /api/contacts — the commuter's trusted circle (max 3). */
export async function GET() {
  try {
    const commuter = await getDemoCommuter();
    if (!commuter) return Response.json([]);
    const rows = await db
      .select()
      .from(trustedContacts)
      .where(eq(trustedContacts.commuterId, commuter.id))
      .orderBy(asc(trustedContacts.createdAt))
      .limit(MAX_CONTACTS);
    return Response.json(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        relation: r.relation,
        phone: r.phone,
      })),
    );
  } catch (err) {
    return serverError(err);
  }
}

/** POST /api/contacts — add a trusted contact (hard cap enforced). */
export async function POST(req: NextRequest) {
  try {
    const commuter = await getDemoCommuter();
    if (!commuter) return badRequest("Demo commuter not seeded yet", 409);

    const body = await readObject(req);
    return await db.transaction(async (tx) => {
      await tx.select({ id: commuters.id }).from(commuters)
        .where(eq(commuters.id, commuter.id)).for("update");
      const [{ c }] = await tx
        .select({ c: sql<number>`count(*)::int` })
        .from(trustedContacts)
        .where(eq(trustedContacts.commuterId, commuter.id));
      if (c >= MAX_CONTACTS) {
        return badRequest(`Trusted contact limit reached (${MAX_CONTACTS})`, 409);
      }

      const [row] = await tx
        .insert(trustedContacts)
        .values({
          commuterId: commuter.id,
          name: textField(body.name, "name", 80),
          relation: textField(body.relation, "relation", 40, "Contact"),
          phone: textField(body.phone, "phone", 20),
        })
        .returning();
      return Response.json({ id: row.id, ok: true });
    });
  } catch (err) {
    return serverError(err);
  }
}
