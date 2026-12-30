"use client";

import React from "react";
import { SlidersHorizontal } from "lucide-react";
import { useCookieConsent } from "@/components/providers/AppProviders";

export function ManageCookiesButton() {
  const { openModal } = useCookieConsent();
  return (
    <button
      type="button"
      onClick={openModal}
      suppressHydrationWarning
      className="inline-flex items-center gap-2 rounded-xl bg-[#004AA3] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#00357a]"
    >
      <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
      <span>Open Cookie Preferences</span>
    </button>
  );
}
