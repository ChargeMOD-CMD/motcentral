import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, type ServiceRecord } from "@/lib/db";
import { safeApiError, validateSameOrigin } from "@/lib/security";

const servicePatchSchema = z.object({
  id: z.number().int().positive(),
  enabled: z.boolean().optional(),
  priceDisplay: z.string().trim().min(2).max(160).optional(),
  shortDescription: z.string().trim().min(10).max(400).optional(),
});

export async function GET(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);

  const db = getDb();
  const services = db
    .prepare("SELECT * FROM services ORDER BY sort_order ASC")
    .all() as unknown as ServiceRecord[];
  return NextResponse.json({ services });
}

export async function PATCH(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  if (!validateSameOrigin(req)) return safeApiError("Invalid request origin.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON request.", 400);
  }

  const parsed = servicePatchSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError("Invalid service update payload.", 400);
  }

  const db = getDb();
  const row = db
    .prepare("SELECT * FROM services WHERE id = ?")
    .get(parsed.data.id) as unknown as ServiceRecord | undefined;
  if (!row) return safeApiError("Service not found.", 404);

  db.prepare(
    `UPDATE services
     SET enabled = ?, price_display = ?, short_description = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    parsed.data.enabled !== undefined ? (parsed.data.enabled ? 1 : 0) : row.enabled,
    parsed.data.priceDisplay ?? row.price_display,
    parsed.data.shortDescription ?? row.short_description,
    new Date().toISOString(),
    parsed.data.id
  );

  const updated = db
    .prepare("SELECT * FROM services WHERE id = ?")
    .get(parsed.data.id);
  return NextResponse.json({ service: updated });
}
