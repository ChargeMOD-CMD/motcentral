import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, logSecurityEvent } from "@/lib/db";
import {
  generateCorrelationId,
  getClientIpHash,
  safeApiError,
  validateSameOrigin,
} from "@/lib/security";
import { adminBookingUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const correlationId = generateCorrelationId();
  const admin = await getAdminFromRequest(req);
  if (!admin) {
    return safeApiError("Authentication required.", 401, correlationId);
  }
  if (!validateSameOrigin(req)) {
    return safeApiError("Invalid request origin.", 403, correlationId);
  }

  const { id } = await context.params;
  const bookingId = Number(id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    return safeApiError("Invalid booking ID.", 400, correlationId);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON request.", 400, correlationId);
  }

  const parsed = adminBookingUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError("Invalid booking update fields.", 400, correlationId);
  }

  const db = await getDb();
  const existing = await db.queryOne<{ internal_notes: string }>(
    "SELECT internal_notes FROM bookings WHERE id = $1",
    [bookingId]
  );

  if (!existing) {
    return safeApiError("Booking record not found.", 404, correlationId);
  }

  const now = new Date().toISOString();
  const nextNotes = parsed.data.internalNotes ?? existing.internal_notes;
  const result = await db.execute(
    `UPDATE bookings
     SET status = $1, internal_notes = $2, updated_at = $3
     WHERE id = $4
     RETURNING *`,
    [parsed.data.status, nextNotes, now, bookingId]
  );

  if (result.rowCount === 0) {
    return safeApiError("Booking record not found.", 404, correlationId);
  }

  await logSecurityEvent({
    eventType: "admin_booking_updated",
    severity: "info",
    route: `/api/admin/bookings/${bookingId}`,
    ipHash: getClientIpHash(req),
    summary: `Admin #${admin.id} updated booking #${bookingId} to ${parsed.data.status}`,
    correlationId,
  });

  return NextResponse.json({ booking: result.rows[0] });
}
