import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const FALLBACK_DEV_SECRET = "dev-ephemeral-mot-central-secret-not-for-prod";
let ephemeralProdSecret: string | null = null;
let warnedMissingSecret = false;

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 24) return secret;
  if (process.env.NODE_ENV === "production") {
    if (!ephemeralProdSecret) {
      ephemeralProdSecret = randomBytes(32).toString("hex");
    }
    if (!warnedMissingSecret) {
      warnedMissingSecret = true;
      console.warn(
        "SESSION_SECRET is not set (>= 24 chars); using an ephemeral per-instance runtime secret."
      );
    }
    return ephemeralProdSecret;
  }
  return FALLBACK_DEV_SECRET;
}

/**
 * Hash a password using Node.js scrypt + 16-byte cryptographic random salt.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

/**
 * Constant-time password verification against a stored scrypt hash.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function createRawSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function signSessionValue(rawToken: string): string {
  const sig = createHmac("sha256", getSessionSecret())
    .update(rawToken)
    .digest("base64url");
  return `${rawToken}.${sig}`;
}

export function verifySignedSessionValue(cookieVal: string): string | null {
  const idx = cookieVal.lastIndexOf(".");
  if (idx <= 0) return null;
  const rawToken = cookieVal.slice(0, idx);
  const providedSig = cookieVal.slice(idx + 1);
  const expectedSig = createHmac("sha256", getSessionSecret())
    .update(rawToken)
    .digest("base64url");
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return null;
  return timingSafeEqual(a, b) ? rawToken : null;
}

/**
 * RFC 6238 Base32 TOTP verification (used when ADMIN_MFA_SECRET is configured).
 */
function decodeBase32(base32: string): Buffer {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const cleaned = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of cleaned) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function verifyTotpCode(secretBase32: string, code: string): boolean {
  const sanitized = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(sanitized)) return false;
  const key = decodeBase32(secretBase32);
  if (key.length === 0) return false;
  const counterBase = Math.floor(Date.now() / 30000);
  for (const offset of [-1, 0, 1]) {
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(BigInt(counterBase + offset));
    const hmac = createHmac("sha1", key).update(buf).digest();
    const lastByte = hmac[hmac.length - 1] ?? 0;
    const pos = lastByte & 0x0f;
    const bin =
      (((hmac[pos] ?? 0) & 0x7f) << 24) |
      (((hmac[pos + 1] ?? 0) & 0xff) << 16) |
      (((hmac[pos + 2] ?? 0) & 0xff) << 8) |
      ((hmac[pos + 3] ?? 0) & 0xff);
    const otp = String(bin % 1_000_000).padStart(6, "0");
    if (timingSafeEqual(Buffer.from(otp), Buffer.from(sanitized))) {
      return true;
    }
  }
  return false;
}

/**
 * In-memory sliding-window rate limiter keyed by hashed client IP + route bucket.
 */
const rateBuckets = new Map<string, number[]>();

export function getClientIpHash(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  const rawIp = fwd?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  return sha256Hex(`ip:${rawIp}:${getSessionSecret().slice(0, 8)}`).slice(0, 24);
}

export function checkRateLimit(
  req: NextRequest,
  bucket: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const ipHash = getClientIpHash(req);
  const key = `${bucket}:${ipHash}`;
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = (rateBuckets.get(key) ?? []).filter((ts) => ts > cutoff);
  if (existing.length >= maxRequests) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, existing);
    return { allowed: false, retryAfterSec };
  }
  existing.push(now);
  rateBuckets.set(key, existing);
  if (rateBuckets.size > 5000) {
    // Periodic bound pruning to prevent memory exhaustion
    for (const [k, list] of rateBuckets.entries()) {
      if (list.every((ts) => ts <= cutoff)) rateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * CSRF / Origin verification for state-changing API routes.
 */
export function validateSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!origin) {
    // Non-browser API clients without Origin must still match sec-fetch-site if present
    const fetchSite = req.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
      return false;
    }
    return true;
  }
  try {
    const originUrl = new URL(origin);
    if (host && originUrl.host === host) return true;
    const configured =
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : undefined);
    if (configured) {
      const cfgUrl = new URL(configured);
      if (originUrl.host === cfgUrl.host) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function scrubTextForLog(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[redacted-email]")
    .replace(/(?:\+44|0)[12378]\d{8,10}/g, "[redacted-phone]")
    .slice(0, 220);
}

export function safeApiError(
  message: string,
  status: number,
  correlationId?: string
): NextResponse {
  return NextResponse.json(
    {
      error: message,
      ...(correlationId ? { correlationId } : {}),
    },
    { status }
  );
}

export function generateCorrelationId(): string {
  return randomBytes(6).toString("hex");
}

export const ADMIN_SESSION_COOKIE_NAME = "motc_admin_session";
