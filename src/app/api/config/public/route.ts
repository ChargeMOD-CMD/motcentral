import { NextResponse } from "next/server";
import { getBusinessConfig, getDb, type ServiceRecord } from "@/lib/db";

export async function GET() {
  const cfg = getBusinessConfig();
  const db = getDb();
  const services = db
    .prepare("SELECT * FROM services WHERE enabled = 1 ORDER BY sort_order ASC")
    .all() as unknown as ServiceRecord[];

  return NextResponse.json({
    config: cfg,
    services,
  });
}
