import { NextResponse } from "next/server";
import { getBusinessConfig, getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    db.prepare("SELECT 1").get();
    const cfg = getBusinessConfig();
    return NextResponse.json({
      status: "ok",
      service: "mot-central-and-repairs",
      availabilityMode: cfg.availability.mode,
      dvsaApproved: cfg.dvsa.isApprovedStation,
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { status: "degraded", error: "Database connectivity check failed" },
      { status: 500 }
    );
  }
}
