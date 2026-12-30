"use client";

import React from "react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en-GB">
      <body className="flex min-h-screen items-center justify-center bg-[#F5F7FA] p-6 text-[#161616]">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
          <h1 className="text-xl font-extrabold">Application Error</h1>
          <p className="mt-2 text-sm text-slate-600">
            Please refresh the page or return shortly.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 rounded-xl bg-[#FD6210] px-5 py-2.5 text-sm font-bold text-white"
          >
            Reload Application
          </button>
        </div>
      </body>
    </html>
  );
}
