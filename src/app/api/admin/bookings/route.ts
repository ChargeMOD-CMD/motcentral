import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, type BookingRecord } from "@/lib/db";
import { safeApiError } from "@/lib/security";

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) {
    return safeApiError("Authentication required.", 401);
  }

  const statusFilter = req.nextUrl.searchParams.get("status");
  const search = req.nextUrl.searchParams.get("q")?.trim();
  const db = await getDb();

  let sql = "SELECT * FROM bookings WHERE 1=1";
  const params: Array<string> = [];

  if (statusFilter && statusFilter !== "ALL") {
    params.push(statusFilter);
    sql += ` AND status = $${params.length}`;
  }
  if (search) {
    params.push(`%${search}%`);
    const p = `$${params.length}`;
    sql += ` AND (LOWER(reference_number) LIKE LOWER(${p}) OR LOWER(vrm) LIKE LOWER(${p}) OR LOWER(customer_name) LIKE LOWER(${p}) OR LOWER(vehicle_make) LIKE LOWER(${p}))`;
  }
  sql += " ORDER BY created_at DESC LIMIT 200";

  const rows = await db.query<BookingRecord>(sql, params);
  return NextResponse.json({ bookings: rows });
}
