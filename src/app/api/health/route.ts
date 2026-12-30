import { NextResponse } from "next/server";
import { getBusinessConfig, getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = await getDb();
    await db.queryOne("SELECT 1 AS ok");
    const cfg = await getBusinessConfig();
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
