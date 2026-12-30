import { NextRequest, NextResponse } from "next/server";
import { revokeAdminSession } from "@/lib/auth";
import {
  ADMIN_SESSION_COOKIE_NAME,
  safeApiError,
  validateSameOrigin,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!validateSameOrigin(req)) {
    return safeApiError("Invalid request origin.", 403);
  }

  const cookieVal = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  await revokeAdminSession(cookieVal);

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  return response;
}
