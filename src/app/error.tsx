"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-2xl font-extrabold text-[#161616] sm:text-3xl">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        We encountered an unexpected issue loading this view. No personal
        information was exposed.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-2 rounded-xl bg-[#004AA3] px-5 py-3 text-sm font-bold text-white hover:bg-[#00357a]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Try Again</span>
        </button>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-[#161616] hover:bg-slate-50"
        >
          Return Home
        </Link>
      </div>
    </section>
  );
}
