import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { safeApiError, validateSameOrigin } from "@/lib/security";
import { adminContactUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminFromRequest(req);
  if (!admin) {
    return safeApiError("Authentication required.", 401);
  }
  if (!validateSameOrigin(req)) {
    return safeApiError("Invalid request origin.", 403);
  }

  const { id } = await context.params;
  const contactId = Number(id);
  if (!Number.isInteger(contactId) || contactId <= 0) {
    return safeApiError("Invalid enquiry ID.", 400);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON payload.", 400);
  }

  const parsed = adminContactUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError("Invalid enquiry update values.", 400);
  }

  const db = await getDb();
  const existing = await db.queryOne<{ internal_notes: string }>(
    "SELECT internal_notes FROM contact_enquiries WHERE id = $1",
    [contactId]
  );

  if (!existing) {
    return safeApiError("Enquiry not found.", 404);
  }

  const nextNotes = parsed.data.internalNotes ?? existing.internal_notes;
  const result = await db.execute(
    `UPDATE contact_enquiries
     SET status = $1, internal_notes = $2, updated_at = $3
     WHERE id = $4
     RETURNING *`,
    [
      parsed.data.status,
      nextNotes,
      new Date().toISOString(),
      contactId,
    ]
  );

  if (result.rowCount === 0) {
    return safeApiError("Enquiry not found.", 404);
  }

  return NextResponse.json({ contact: result.rows[0] });
}
