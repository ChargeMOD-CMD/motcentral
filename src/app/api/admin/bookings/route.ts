import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, type BookingRecord } from "@/lib/db";
import { safeApiError } from "@/lib/security";

export async function GET(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) {
    return safeApiError("Authentication required.", 401);
  }

  const statusFilter = req.nextUrl.searchParams.get("status");
  const search = req.nextUrl.searchParams.get("q")?.trim();
  const db = getDb();

  let sql = "SELECT * FROM bookings WHERE 1=1";
  const params: Array<string> = [];

  if (statusFilter && statusFilter !== "ALL") {
    sql += " AND status = ?";
    params.push(statusFilter);
  }
  if (search) {
    sql +=
      " AND (reference_number LIKE ? OR vrm LIKE ? OR customer_name LIKE ? OR vehicle_make LIKE ?)";
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern, pattern);
  }
  sql += " ORDER BY created_at DESC LIMIT 200";

  const rows = db.prepare(sql).all(...params) as unknown as BookingRecord[];
  return NextResponse.json({ bookings: rows });
}
