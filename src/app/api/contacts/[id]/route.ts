import { validateId } from "@/lib/validation";
import { db } from "@/db";
import { trustedContacts } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { badRequest, getDemoCommuter, serverError } from "@/lib/identity";

/** DELETE /api/contacts/[id] — remove a trusted contact. */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    validateId(id);
    const commuter = await getDemoCommuter();
    if (!commuter) return badRequest("Contact not found", 404);
    const [removed] = await db.delete(trustedContacts).where(and(
      eq(trustedContacts.id, id), eq(trustedContacts.commuterId, commuter.id),
    )).returning({ id: trustedContacts.id });
    if (!removed) return badRequest("Contact not found", 404);
    return Response.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
