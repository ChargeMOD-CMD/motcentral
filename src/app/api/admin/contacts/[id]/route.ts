import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { safeApiError, validateSameOrigin } from "@/lib/security";
import { adminContactUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = getAdminFromRequest(req);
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

  const db = getDb();
  const result = db
    .prepare(
      `UPDATE contact_enquiries
       SET status = ?, internal_notes = COALESCE(?, internal_notes), updated_at = ?
       WHERE id = ?`
    )
    .run(
      parsed.data.status,
      parsed.data.internalNotes ?? null,
      new Date().toISOString(),
      contactId
    );

  if (result.changes === 0) {
    return safeApiError("Enquiry not found.", 404);
  }

  const updated = db
    .prepare("SELECT * FROM contact_enquiries WHERE id = ?")
    .get(contactId);
  return NextResponse.json({ contact: updated });
}
