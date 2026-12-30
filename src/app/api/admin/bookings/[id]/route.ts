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
  const admin = getAdminFromRequest(req);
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

  const db = getDb();
  const now = new Date().toISOString();
  const result = db
    .prepare(
      `UPDATE bookings
       SET status = ?, internal_notes = COALESCE(?, internal_notes), updated_at = ?
       WHERE id = ?`
    )
    .run(
      parsed.data.status,
      parsed.data.internalNotes ?? null,
      now,
      bookingId
    );

  if (result.changes === 0) {
    return safeApiError("Booking record not found.", 404, correlationId);
  }

  logSecurityEvent({
    eventType: "admin_booking_updated",
    severity: "info",
    route: `/api/admin/bookings/${bookingId}`,
    ipHash: getClientIpHash(req),
    summary: `Admin #${admin.id} updated booking #${bookingId} to ${parsed.data.status}`,
    correlationId,
  });

  const updated = db
    .prepare("SELECT * FROM bookings WHERE id = ?")
    .get(bookingId);
  return NextResponse.json({ booking: updated });
}
