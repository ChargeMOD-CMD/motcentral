import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb, logSecurityEvent } from "@/lib/db";
import { sendContactNotificationEmail } from "@/lib/mailer";
import {
  checkRateLimit,
  generateCorrelationId,
  getClientIpHash,
  safeApiError,
  validateSameOrigin,
} from "@/lib/security";
import { contactEnquirySchema, normalizeUkVrm } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const correlationId = generateCorrelationId();
  const ipHash = getClientIpHash(req);

  if (!validateSameOrigin(req)) {
    return safeApiError("Invalid request origin.", 403, correlationId);
  }

  const limit = checkRateLimit(req, "contact_post", 6, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many contact requests sent. Please wait before trying again.",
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

  if (
    typeof body === "object" &&
    body !== null &&
    "website" in body &&
    String((body as { website?: unknown }).website ?? "").length > 0
  ) {
    return safeApiError("Submission rejected.", 400, correlationId);
  }

  const parsed = contactEnquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please review the highlighted fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
        correlationId,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date().toISOString();
  const ref = `ENQ-${now.slice(0, 10).replace(/-/g, "")}-${randomBytes(2)
    .toString("hex")
    .toUpperCase()}`;

  try {
    const db = await getDb();
    await db.execute(
      `INSERT INTO contact_enquiries (
        reference_number, full_name, email, phone, vrm, subject, message,
        privacy_accepted, marketing_opt_in, status, internal_notes, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'New', '', $10, $11)`,
      [
        ref,
        data.fullName,
        data.email.toLowerCase(),
        data.phone,
        data.vrm ? normalizeUkVrm(data.vrm) : "",
        data.subject,
        data.message,
        data.privacyAccepted ? 1 : 0,
        data.marketingOptIn ? 1 : 0,
        now,
        now,
      ]
    );

    const mailResult = await sendContactNotificationEmail({
      referenceNumber: ref,
      subject: data.subject,
      senderName: data.fullName,
    });

    return NextResponse.json(
      {
        referenceNumber: ref,
        emailNotified: mailResult.sent,
        message: "Thank you. Your enquiry has been received by our team.",
      },
      { status: 201 }
    );
  } catch {
    await logSecurityEvent({
      eventType: "contact_db_error",
      severity: "high",
      route: "/api/contact",
      ipHash,
      summary: "Failed to persist contact enquiry",
      correlationId,
    });
    return safeApiError("Unable to submit your enquiry right now.", 500, correlationId);
  }
}
