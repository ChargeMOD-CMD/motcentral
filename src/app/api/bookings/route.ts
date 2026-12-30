import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getBusinessConfig, getDb, logSecurityEvent } from "@/lib/db";
import { sendBookingConfirmationEmail } from "@/lib/mailer";
import {
  checkRateLimit,
  generateCorrelationId,
  getClientIpHash,
  safeApiError,
  sha256Hex,
  validateSameOrigin,
} from "@/lib/security";
import { bookingRequestSchema, normalizeUkVrm } from "@/lib/validation";

function generateBookingReference(): string {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}${String(d.getDate()).padStart(2, "0")}`;
  const rand = randomBytes(2).toString("hex").toUpperCase();
  return `MCR-${ymd}-${rand}`;
}

export async function POST(req: NextRequest) {
  const correlationId = generateCorrelationId();
  const ipHash = getClientIpHash(req);

  if (!validateSameOrigin(req)) {
    await logSecurityEvent({
      eventType: "csrf_origin_mismatch",
      severity: "warn",
      route: "/api/bookings",
      ipHash,
      summary: "Rejected cross-origin booking POST",
      correlationId,
    });
    return safeApiError("Invalid request origin.", 403, correlationId);
  }

  const limit = checkRateLimit(req, "bookings_post", 8, 10 * 60_000);
  if (!limit.allowed) {
    await logSecurityEvent({
      eventType: "rate_limit_exceeded",
      severity: "warn",
      route: "/api/bookings",
      ipHash,
      summary: "Booking submission rate limit hit",
      correlationId,
    });
    return NextResponse.json(
      {
        error: "Too many booking requests submitted. Please try again shortly.",
        correlationId,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Malformed JSON payload.", 400, correlationId);
  }

  // Honeypot trap
  if (
    typeof body === "object" &&
    body !== null &&
    "website" in body &&
    String((body as { website?: unknown }).website ?? "").length > 0
  ) {
    await logSecurityEvent({
      eventType: "honeypot_triggered",
      severity: "info",
      route: "/api/bookings",
      ipHash,
      summary: "Bot honeypot triggered on booking endpoint",
      correlationId,
    });
    return safeApiError("Submission could not be accepted.", 400, correlationId);
  }

  const parsed = bookingRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please review the highlighted form fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
        correlationId,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const normalizedVrm = normalizeUkVrm(data.vrm);
  const [config, db] = await Promise.all([getBusinessConfig(), getDb()]);

  // Duplicate submission protection within 15 minutes
  const payloadHash = sha256Hex(
    JSON.stringify({
      s: data.serviceType,
      sub: data.serviceSubtype,
      vrm: normalizedVrm,
      date: data.preferredDate,
      win: data.preferredTimeWindow,
      email: data.customerEmail.toLowerCase(),
      key: data.idempotencyKey || "",
    })
  );

  const fifteenMinsAgo = new Date(Date.now() - 15 * 60_000).toISOString();
  const duplicate = await db.queryOne<{
    reference_number: string;
    status: string;
    created_at: string;
  }>(
    `SELECT reference_number, status, created_at
     FROM bookings
     WHERE payload_hash = $1 AND created_at >= $2
     ORDER BY id DESC LIMIT 1`,
    [payloadHash, fifteenMinsAgo]
  );

  if (duplicate) {
    return NextResponse.json(
      {
        duplicatePrevented: true,
        referenceNumber: duplicate.reference_number,
        status: duplicate.status,
        confirmationState: "pending_confirmation",
        message:
          "Your identical appointment request has already been received and recorded.",
      },
      { status: 200 }
    );
  }

  const now = new Date().toISOString();
  const referenceNumber = generateBookingReference();
  const initialStatus = "Pending Confirmation";

  try {
    await db.execute(
      `INSERT INTO bookings (
        reference_number, service_type, service_subtype, vrm,
        vehicle_make, vehicle_model, vehicle_year, fuel_type, mileage,
        issue_description, additional_notes, preferred_date, preferred_time_window,
        availability_mode, customer_name, customer_email, customer_phone,
        customer_notes, privacy_accepted, marketing_opt_in, status,
        internal_notes, payload_hash, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, '', $22, $23, $24)`,
      [
        referenceNumber,
        data.serviceType,
        data.serviceSubtype,
        normalizedVrm,
        data.vehicleMake,
        data.vehicleModel,
        data.vehicleYear,
        data.fuelType,
        data.mileage,
        data.issueDescription,
        data.additionalNotes,
        data.preferredDate,
        data.preferredTimeWindow,
        config.availability.mode,
        data.customerName,
        data.customerEmail.toLowerCase(),
        data.customerPhone,
        data.customerNotes,
        data.privacyAccepted ? 1 : 0,
        data.marketingOptIn ? 1 : 0,
        initialStatus,
        payloadHash,
        now,
        now,
      ]
    );

    const emailResult = await sendBookingConfirmationEmail({
      to: data.customerEmail,
      customerName: data.customerName,
      referenceNumber,
      serviceLabel: `${data.serviceType.toUpperCase()} — ${data.serviceSubtype}`,
      vrm: normalizedVrm,
      preferredDate: data.preferredDate,
      preferredTimeWindow: data.preferredTimeWindow,
    });

    return NextResponse.json(
      {
        referenceNumber,
        status: initialStatus,
        confirmationState: "pending_confirmation",
        availabilityMode: config.availability.mode,
        dvsaApprovedStation: config.dvsa.isApprovedStation,
        emailSent: emailResult.sent,
        emailConfigured: emailResult.configured,
        message: "Thank you. Your appointment request has been received.",
        summary: {
          serviceType: data.serviceType,
          serviceSubtype: data.serviceSubtype,
          vrm: normalizedVrm,
          vehicle: `${data.vehicleYear} ${data.vehicleMake} ${data.vehicleModel}`,
          preferredDate: data.preferredDate,
          preferredTimeWindow: data.preferredTimeWindow,
        },
      },
      { status: 201 }
    );
  } catch {
    await logSecurityEvent({
      eventType: "booking_db_error",
      severity: "high",
      route: "/api/bookings",
      ipHash,
      summary: "Failed to persist booking record",
      correlationId,
    });
    return safeApiError(
      "Unable to save your appointment request right now. Please try again shortly.",
      500,
      correlationId
    );
  }
}
