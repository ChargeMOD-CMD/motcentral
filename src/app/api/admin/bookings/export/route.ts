import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, logSecurityEvent, type BookingRecord } from "@/lib/db";
import {
  generateCorrelationId,
  getClientIpHash,
  safeApiError,
} from "@/lib/security";
import { sanitizeCsvCell } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const correlationId = generateCorrelationId();
  const admin = getAdminFromRequest(req);
  if (!admin) {
    return safeApiError("Authentication required.", 401, correlationId);
  }

  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM bookings ORDER BY created_at DESC LIMIT 1000")
    .all() as unknown as BookingRecord[];

  const headers = [
    "Reference",
    "Status",
    "Service Type",
    "Service Option",
    "VRM",
    "Make",
    "Model",
    "Year",
    "Fuel",
    "Preferred Date",
    "Preferred Window",
    "Customer Name",
    "Customer Email",
    "Customer Phone",
    "Marketing Opt-In",
    "Submitted At",
  ];

  const csvLines = [
    headers.map(sanitizeCsvCell).join(","),
    ...rows.map((r) =>
      [
        r.reference_number,
        r.status,
        r.service_type,
        r.service_subtype,
        r.vrm,
        r.vehicle_make,
        r.vehicle_model,
        r.vehicle_year,
        r.fuel_type,
        r.preferred_date,
        r.preferred_time_window,
        r.customer_name,
        r.customer_email,
        r.customer_phone,
        r.marketing_opt_in ? "Yes" : "No",
        r.created_at,
      ]
        .map(sanitizeCsvCell)
        .join(",")
    ),
  ];

  logSecurityEvent({
    eventType: "admin_bookings_exported",
    severity: "info",
    route: "/api/admin/bookings/export",
    ipHash: getClientIpHash(req),
    summary: `Admin #${admin.id} exported ${rows.length} booking rows`,
    correlationId,
  });

  return new NextResponse(csvLines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="motcentral-bookings-${new Date()
        .toISOString()
        .slice(0, 10)}.csv"`,
      "Cache-Control": "no-store, private",
    },
  });
}
