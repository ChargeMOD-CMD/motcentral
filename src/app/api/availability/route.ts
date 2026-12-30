import { NextRequest, NextResponse } from "next/server";
import { getAvailabilityAdapter } from "@/lib/availability";
import { getBusinessConfig } from "@/lib/db";
import { safeApiError } from "@/lib/security";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") || "";
  const serviceType = req.nextUrl.searchParams.get("service") || "mot";

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return safeApiError("Provide a valid YYYY-MM-DD date.", 400);
  }

  const config = await getBusinessConfig();
  const adapter = getAvailabilityAdapter(config);
  const result = await adapter.getAvailability(date, serviceType);
  return NextResponse.json(result);
}
