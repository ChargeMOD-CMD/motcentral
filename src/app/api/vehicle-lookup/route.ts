import { NextRequest, NextResponse } from "next/server";
import { lookupUkVehicleByVrm } from "@/lib/availability";
import {
  checkRateLimit,
  safeApiError,
  validateSameOrigin,
} from "@/lib/security";
import { isValidUkVrm, normalizeUkVrm } from "@/lib/validation";

export async function POST(req: NextRequest) {
  if (!validateSameOrigin(req)) {
    return safeApiError("Invalid request origin.", 403);
  }

  const limit = checkRateLimit(req, "vehicle_lookup", 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many vehicle lookup requests. Please wait shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON request.", 400);
  }

  const vrmRaw =
    typeof body === "object" && body !== null && "vrm" in body
      ? String((body as { vrm: unknown }).vrm ?? "")
      : "";

  if (!isValidUkVrm(vrmRaw)) {
    return safeApiError("Enter a valid UK vehicle registration.", 400);
  }

  const result = await lookupUkVehicleByVrm(normalizeUkVrm(vrmRaw));
  return NextResponse.json(result);
}
