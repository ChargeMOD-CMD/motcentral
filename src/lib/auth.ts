import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getDb, type AdminUserRecord } from "@/lib/db";
import {
  ADMIN_SESSION_COOKIE_NAME,
  createRawSessionToken,
  sha256Hex,
  signSessionValue,
  verifyPassword,
  verifySignedSessionValue,
  verifyTotpCode,
} from "@/lib/security";

export interface AuthenticatedAdmin {
  id: number;
  email: string;
  name: string;
  role: string;
}

const SESSION_TTL_HOURS = 12;

export function authenticateAdminCredentials(params: {
  email: string;
  password: string;
  totpCode?: string;
}):
  | { ok: true; user: AdminUserRecord }
  | { ok: false; reason: string; mfaRequired?: boolean } {
  const db = getDb();
  const user = db
    .prepare("SELECT * FROM admin_users WHERE email = ?")
    .get(params.email.toLowerCase()) as AdminUserRecord | undefined;

  if (!user || !verifyPassword(params.password, user.password_hash)) {
    return { ok: false, reason: "Invalid email or password." };
  }

  const mfaSecret = process.env.ADMIN_MFA_SECRET;
  if (mfaSecret) {
    if (!params.totpCode) {
      return {
        ok: false,
        reason: "MFA authentication code required.",
        mfaRequired: true,
      };
    }
    if (!verifyTotpCode(mfaSecret, params.totpCode)) {
      return {
        ok: false,
        reason: "Invalid MFA authentication code.",
        mfaRequired: true,
      };
    }
  }

  return { ok: true, user };
}

export function createAdminSession(params: {
  userId: number;
  ipHash: string;
  userAgent: string;
}): { cookieValue: string; expiresAtIso: string } {
  const db = getDb();
  const rawToken = createRawSessionToken();
  const tokenHash = sha256Hex(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_HOURS * 3600 * 1000);
  const expiresAtIso = expires.toISOString();

  db.prepare(
    `INSERT INTO admin_sessions (
      user_id, token_hash, expires_at, ip_hash, user_agent_summary, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    params.userId,
    tokenHash,
    expiresAtIso,
    params.ipHash,
    params.userAgent.slice(0, 120),
    now.toISOString()
  );

  db.prepare("UPDATE admin_users SET last_login_at = ? WHERE id = ?").run(
    now.toISOString(),
    params.userId
  );

  return {
    cookieValue: signSessionValue(rawToken),
    expiresAtIso,
  };
}

export function verifyAdminSessionCookie(
  cookieVal: string | undefined
): AuthenticatedAdmin | null {
  if (!cookieVal) return null;
  const rawToken = verifySignedSessionValue(cookieVal);
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, s.expires_at, s.revoked_at
       FROM admin_sessions s
       JOIN admin_users u ON u.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        id: number;
        email: string;
        name: string;
        role: string;
        expires_at: string;
        revoked_at: string | null;
      }
    | undefined;

  if (!row || row.revoked_at) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
  };
}

export function getAdminFromRequest(req: NextRequest): AuthenticatedAdmin | null {
  const cookieVal = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminSessionCookie(cookieVal);
}

export async function getAdminFromServerCookies(): Promise<AuthenticatedAdmin | null> {
  const store = await cookies();
  const cookieVal = store.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminSessionCookie(cookieVal);
}

export function revokeAdminSession(cookieVal: string | undefined): void {
  if (!cookieVal) return;
  const rawToken = verifySignedSessionValue(cookieVal);
  if (!rawToken) return;
  const tokenHash = sha256Hex(rawToken);
  const db = getDb();
  db.prepare(
    "UPDATE admin_sessions SET revoked_at = ? WHERE token_hash = ? AND revoked_at IS NULL"
  ).run(new Date().toISOString(), tokenHash);
}
