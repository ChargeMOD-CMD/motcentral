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

export async function authenticateAdminCredentials(params: {
  email: string;
  password: string;
  totpCode?: string;
}): Promise<
  | { ok: true; user: AdminUserRecord }
  | { ok: false; reason: string; mfaRequired?: boolean }
> {
  const db = await getDb();
  const user = await db.queryOne<AdminUserRecord>(
    "SELECT * FROM admin_users WHERE email = $1",
    [params.email.toLowerCase()]
  );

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

export async function createAdminSession(params: {
  userId: number;
  ipHash: string;
  userAgent: string;
}): Promise<{ cookieValue: string; expiresAtIso: string }> {
  const db = await getDb();
  const rawToken = createRawSessionToken();
  const tokenHash = sha256Hex(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_HOURS * 3600 * 1000);
  const expiresAtIso = expires.toISOString();

  await db.execute(
    `INSERT INTO admin_sessions (
      user_id, token_hash, expires_at, ip_hash, user_agent_summary, created_at
    ) VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      params.userId,
      tokenHash,
      expiresAtIso,
      params.ipHash,
      params.userAgent.slice(0, 120),
      now.toISOString(),
    ]
  );

  await db.execute(
    "UPDATE admin_users SET last_login_at = $1 WHERE id = $2",
    [now.toISOString(), params.userId]
  );

  return {
    cookieValue: signSessionValue(rawToken),
    expiresAtIso,
  };
}

export async function verifyAdminSessionCookie(
  cookieVal: string | undefined
): Promise<AuthenticatedAdmin | null> {
  if (!cookieVal) return null;
  const rawToken = verifySignedSessionValue(cookieVal);
  if (!rawToken) return null;

  const tokenHash = sha256Hex(rawToken);
  const db = await getDb();
  const row = await db.queryOne<{
    id: number;
    email: string;
    name: string;
    role: string;
    expires_at: string;
    revoked_at: string | null;
  }>(
    `SELECT u.id, u.email, u.name, u.role, s.expires_at, s.revoked_at
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = $1`,
    [tokenHash]
  );

  if (!row || row.revoked_at) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
  };
}

export async function getAdminFromRequest(
  req: NextRequest
): Promise<AuthenticatedAdmin | null> {
  const cookieVal = req.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminSessionCookie(cookieVal);
}

export async function getAdminFromServerCookies(): Promise<AuthenticatedAdmin | null> {
  const store = await cookies();
  const cookieVal = store.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  return verifyAdminSessionCookie(cookieVal);
}

export async function revokeAdminSession(
  cookieVal: string | undefined
): Promise<void> {
  if (!cookieVal) return;
  const rawToken = verifySignedSessionValue(cookieVal);
  if (!rawToken) return;
  const tokenHash = sha256Hex(rawToken);
  const db = await getDb();
  await db.execute(
    "UPDATE admin_sessions SET revoked_at = $1 WHERE token_hash = $2 AND revoked_at IS NULL",
    [new Date().toISOString(), tokenHash]
  );
}
