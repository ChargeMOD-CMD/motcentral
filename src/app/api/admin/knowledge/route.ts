import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminFromRequest } from "@/lib/auth";
import { getDb, type KnowledgeEntryRecord } from "@/lib/db";
import { safeApiError, validateSameOrigin } from "@/lib/security";

const createKnowledgeSchema = z.object({
  title: z.string().trim().min(3).max(160),
  category: z.string().trim().min(2).max(60),
  content: z.string().trim().min(15).max(2500),
  sourceType: z.enum(["official_govuk", "business_verified", "faq"]),
  sourceUrl: z.string().trim().max(300).optional().nullable(),
});

const patchKnowledgeSchema = z.object({
  id: z.number().int().positive(),
  enabled: z.boolean().optional(),
  content: z.string().trim().min(15).max(2500).optional(),
});

export async function GET(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);

  const db = getDb();
  const entries = db
    .prepare("SELECT * FROM knowledge_entries ORDER BY id ASC")
    .all() as unknown as KnowledgeEntryRecord[];
  return NextResponse.json({ entries });
}

export async function POST(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  if (!validateSameOrigin(req)) return safeApiError("Invalid request origin.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON payload.", 400);
  }

  const parsed = createKnowledgeSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError("Provide valid knowledge entry fields.", 400);
  }

  const db = getDb();
  const res = db
    .prepare(
      `INSERT INTO knowledge_entries (
        title, category, content, source_type, source_url, enabled, updated_at
      ) VALUES (?, ?, ?, ?, ?, 1, ?)`
    )
    .run(
      parsed.data.title,
      parsed.data.category,
      parsed.data.content,
      parsed.data.sourceType,
      parsed.data.sourceUrl || null,
      new Date().toISOString()
    );

  const created = db
    .prepare("SELECT * FROM knowledge_entries WHERE id = ?")
    .get(Number(res.lastInsertRowid));
  return NextResponse.json({ entry: created }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  if (!validateSameOrigin(req)) return safeApiError("Invalid request origin.", 403);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON payload.", 400);
  }

  const parsed = patchKnowledgeSchema.safeParse(body);
  if (!parsed.success) return safeApiError("Invalid update payload.", 400);

  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM knowledge_entries WHERE id = ?")
    .get(parsed.data.id) as unknown as KnowledgeEntryRecord | undefined;
  if (!existing) return safeApiError("Entry not found.", 404);

  db.prepare(
    `UPDATE knowledge_entries SET enabled = ?, content = ?, updated_at = ? WHERE id = ?`
  ).run(
    parsed.data.enabled !== undefined
      ? parsed.data.enabled
        ? 1
        : 0
      : existing.enabled,
    parsed.data.content ?? existing.content,
    new Date().toISOString(),
    parsed.data.id
  );

  const updated = db
    .prepare("SELECT * FROM knowledge_entries WHERE id = ?")
    .get(parsed.data.id);
  return NextResponse.json({ entry: updated });
}

export async function DELETE(req: NextRequest) {
  const admin = getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);
  if (!validateSameOrigin(req)) return safeApiError("Invalid request origin.", 403);

  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) {
    return safeApiError("Invalid entry ID.", 400);
  }

  const db = getDb();
  db.prepare("DELETE FROM knowledge_entries WHERE id = ?").run(id);
  return NextResponse.json({ deleted: true });
}
