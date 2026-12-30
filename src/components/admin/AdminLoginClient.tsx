"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Lock, ShieldCheck } from "lucide-react";

export function AdminLoginClient({ mfaEnabled }: { mfaEnabled: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showMfa, setShowMfa] = useState(mfaEnabled);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          ...(showMfa && totpCode ? { totpCode } : {}),
        }),
      });

      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
        mfaRequired?: boolean;
      };

      if (!res.ok) {
        if (data.mfaRequired) setShowMfa(true);
        setError(data.error || "Sign-in failed.");
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error communicating with authentication server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl space-y-5"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#004AA3] text-white">
          <ShieldCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-[#161616]">
            Workshop Admin Sign In
          </h1>
          <p className="text-xs text-slate-500">
            Authorised staff access only · OWASP-hardened session
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
        >
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="admin-email"
          className="block text-xs font-bold uppercase tracking-wider text-slate-600"
        >
          Staff Email
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          suppressHydrationWarning
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="block text-xs font-bold uppercase tracking-wider text-slate-600"
        >
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          suppressHydrationWarning
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
        />
      </div>

      {showMfa && (
        <div>
          <label
            htmlFor="admin-mfa"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#004AA3]"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            <span>6-Digit TOTP MFA Code</span>
          </label>
          <input
            id="admin-mfa"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            placeholder="000000"
            suppressHydrationWarning
            className="mt-1.5 w-full rounded-xl border border-[#004AA3] bg-[#F5F7FA] px-4 py-3 font-mono-tech text-base tracking-widest text-[#161616] focus:bg-white focus:outline-none"
          />
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        suppressHydrationWarning
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FD6210] px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white transition hover:bg-[#e55306] disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Verifying...</span>
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>Sign In to Operations</span>
          </>
        )}
      </button>

      <p className="text-[11px] leading-relaxed text-slate-500">
        Rate-limited endpoint. Protected with scrypt password hashing, HttpOnly
        SameSite=Lax HMAC-signed cookies, and server-side session revocation.
      </p>
    </form>
  );
}
