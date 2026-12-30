import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, type FaqRecord } from "@/lib/db";
import { safeApiError, validateSameOrigin } from "@/lib/security";

const createFaqSchema = z.object({
  category: z.string().trim().min(2).max(80),
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(10).max(2000),
  officialLinkLabel: z.string().trim().max(100).optional().nullable(),
  officialLinkUrl: z.string().trim().max(300).optional().nullable(),
});

const patchFaqSchema = z.object({
  id: z.number().int().positive(),
  published: z.boolean().optional(),
  question: z.string().trim().min(5).max(300).optional(),
  answer: z.string().trim().min(10).max(2000).optional(),
});

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  const db = await getDb();
  const faqs = await db.query<FaqRecord>(
    "SELECT * FROM faqs ORDER BY sort_order ASC, id ASC"
  );
  return NextResponse.json({ faqs });
}

export async function POST(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  if (!validateSameOrigin(req)) return safeApiError("Invalid request origin.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON payload.", 400);
  }

  const parsed = createFaqSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError("Provide a valid category, question, and answer.", 400);
  }

  const db = await getDb();
  const maxRow = await db.queryOne<{ m: number | string }>(
    "SELECT COALESCE(MAX(sort_order), 0) as m FROM faqs"
  );
  const maxOrder = Number(maxRow?.m ?? 0);

  const result = await db.execute(
    `INSERT INTO faqs (
      category, question, answer, official_link_label, official_link_url,
      sort_order, published, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, 1, $7)
    RETURNING *`,
    [
      parsed.data.category,
      parsed.data.question,
      parsed.data.answer,
      parsed.data.officialLinkLabel || null,
      parsed.data.officialLinkUrl || null,
      maxOrder + 1,
      new Date().toISOString(),
    ]
  );

  return NextResponse.json({ faq: result.rows[0] }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  if (!validateSameOrigin(req)) return safeApiError("Invalid request origin.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON payload.", 400);
  }

  const parsed = patchFaqSchema.safeParse(body);
  if (!parsed.success) return safeApiError("Invalid FAQ update.", 400);

  const db = await getDb();
  const existing = await db.queryOne<FaqRecord>(
    "SELECT * FROM faqs WHERE id = $1",
    [parsed.data.id]
  );
  if (!existing) return safeApiError("FAQ not found.", 404);

  const updated = await db.execute(
    `UPDATE faqs SET published = $1, question = $2, answer = $3, updated_at = $4 WHERE id = $5 RETURNING *`,
    [
      parsed.data.published !== undefined
        ? parsed.data.published
          ? 1
          : 0
        : existing.published,
      parsed.data.question ?? existing.question,
      parsed.data.answer ?? existing.answer,
      new Date().toISOString(),
      parsed.data.id,
    ]
  );

  return NextResponse.json({ faq: updated.rows[0] });
}

export async function DELETE(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  if (!validateSameOrigin(req)) return safeApiError("Invalid request origin.", 403);

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return safeApiError("Provide a valid FAQ id.", 400);
  }

  const db = await getDb();
  await db.execute("DELETE FROM faqs WHERE id = $1", [id]);
  return NextResponse.json({ deleted: true });
}
