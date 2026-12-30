import { NextResponse } from "next/server";
import { getBusinessConfig, getDb, type ServiceRecord } from "@/lib/db";

export async function GET() {
  const [cfg, db] = await Promise.all([getBusinessConfig(), getDb()]);
  const services = await db.query<ServiceRecord>(
    "SELECT * FROM services WHERE enabled = 1 ORDER BY sort_order ASC"
  );

  return NextResponse.json({
    config: cfg,
    services,
  });
}
