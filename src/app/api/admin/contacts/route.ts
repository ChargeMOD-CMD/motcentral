import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, type ContactEnquiryRecord } from "@/lib/db";
import { safeApiError } from "@/lib/security";

export async function GET(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) {
    return safeApiError("Authentication required.", 401);
  }

  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM contact_enquiries ORDER BY created_at DESC LIMIT 200")
    .all() as unknown as ContactEnquiryRecord[];

  return NextResponse.json({ contacts: rows });
}
