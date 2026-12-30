import { NextRequest, NextResponse } from "next/server";
import { GOV_UK_LINKS } from "@/data/motGuidance";
import { getDb, logSecurityEvent } from "@/lib/db";
import { generateGroundedChatReply } from "@/lib/knowledge";
import {
  checkRateLimit,
  generateCorrelationId,
  getClientIpHash,
  safeApiError,
  sha256Hex,
  validateSameOrigin,
} from "@/lib/security";
import { chatRequestSchema, detectPromptInjection } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const correlationId = generateCorrelationId();
  const ipHash = getClientIpHash(req);

  if (!validateSameOrigin(req)) {
    return safeApiError("Invalid request origin.", 403, correlationId);
  }

  const limit = checkRateLimit(req, "chat_post", 25, 5 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "You have sent several messages quickly. Please wait a moment.",
        correlationId,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid chat request.", 400, correlationId);
  }

  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError(
      "Please enter a concise question (up to 600 characters).",
      400,
      correlationId
    );
  }

  const { message, history, sessionId } = parsed.data;
  const sessionHash = sha256Hex(sessionId || ipHash).slice(0, 20);
  const db = await getDb();

  if (detectPromptInjection(message)) {
    await logSecurityEvent({
      eventType: "chat_prompt_injection_blocked",
      severity: "warn",
      route: "/api/chat",
      ipHash,
      summary: "Blocked suspected prompt-injection or instruction-exfiltration input",
      correlationId,
    });
    await db.execute(
      `INSERT INTO chat_audit_logs (session_hash, mode, blocked_injection, message_length, created_at)
       VALUES ($1, 'blocked', 1, $2, $3)`,
      [sessionHash, message.length, new Date().toISOString()]
    );

    return NextResponse.json({
      reply:
        "I can only help with verified information about MOT Central & Repairs services, appointment requests, and official UK MOT guidance. Let me know how I can help with your vehicle!",
      mode: "faq_fallback",
      modeLabel: "Verified FAQ & GOV.UK Guidance Mode",
      citations: [
        { label: "GOV.UK: Getting an MOT", url: GOV_UK_LINKS.gettingAnMot },
        { label: "Book an Appointment Request", url: "/book" },
      ],
      suggestedAction: { label: "Go to Online Booking", href: "/book" },
    });
  }

  try {
    const response = await generateGroundedChatReply({ message, history });
    await db.execute(
      `INSERT INTO chat_audit_logs (session_hash, mode, blocked_injection, message_length, created_at)
       VALUES ($1, $2, 0, $3, $4)`,
      [sessionHash, response.mode, message.length, new Date().toISOString()]
    );

    return NextResponse.json(response);
  } catch {
    return safeApiError(
      "The assistant is temporarily unavailable. Please use our Contact or Booking page.",
      500,
      correlationId
    );
  }
}
