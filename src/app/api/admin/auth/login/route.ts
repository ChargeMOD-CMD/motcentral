import { NextRequest, NextResponse } from "next/server";
import {
  authenticateAdminCredentials,
  createAdminSession,
} from "@/lib/auth";
import { logSecurityEvent } from "@/lib/db";
import {
  ADMIN_SESSION_COOKIE_NAME,
  checkRateLimit,
  generateCorrelationId,
  getClientIpHash,
  safeApiError,
  validateSameOrigin,
} from "@/lib/security";
import { adminLoginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const correlationId = generateCorrelationId();
  const ipHash = getClientIpHash(req);

  if (!validateSameOrigin(req)) {
    return safeApiError("Invalid request origin.", 403, correlationId);
  }

  // Strict brute-force rate limit: 6 attempts per 15 minutes per IP bucket
  const limit = checkRateLimit(req, "admin_login", 6, 15 * 60_000);
  if (!limit.allowed) {
    await logSecurityEvent({
      eventType: "admin_login_rate_limited",
      severity: "high",
      route: "/api/admin/auth/login",
      ipHash,
      summary: "Blocked brute-force admin login attempt",
      correlationId,
    });
    return NextResponse.json(
      {
        error: "Too many login attempts. Please wait before trying again.",
        correlationId,
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON request.", 400, correlationId);
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError("Enter a valid email and password.", 400, correlationId);
  }

  const auth = await authenticateAdminCredentials(parsed.data);
  if (!auth.ok) {
    await logSecurityEvent({
      eventType: "admin_login_failed",
      severity: "warn",
      route: "/api/admin/auth/login",
      ipHash,
      summary: auth.mfaRequired
        ? "Admin login failed MFA verification"
        : "Admin login failed invalid credentials",
      correlationId,
    });
    return NextResponse.json(
      { error: auth.reason, mfaRequired: Boolean(auth.mfaRequired), correlationId },
      { status: 401 }
    );
  }

  const session = await createAdminSession({
    userId: auth.user.id,
    ipHash,
    userAgent: req.headers.get("user-agent") || "unknown",
  });

  await logSecurityEvent({
    eventType: "admin_login_success",
    severity: "info",
    route: "/api/admin/auth/login",
    ipHash,
    summary: `Admin user #${auth.user.id} signed in`,
    correlationId,
  });

  const response = NextResponse.json({
    authenticated: true,
    user: {
      id: auth.user.id,
      email: auth.user.email,
      name: auth.user.name,
      role: auth.user.role,
    },
  });

  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: session.cookieValue,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(session.expiresAtIso),
  });

  return response;
}
