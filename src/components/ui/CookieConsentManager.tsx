"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Cookie, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useCookieConsent } from "@/components/providers/AppProviders";

export function CookieConsentManager() {
  const {
    prefs,
    hasConsented,
    isModalOpen,
    openModal,
    closeModal,
    acceptAll,
    rejectNonEssential,
    savePreferences,
  } = useCookieConsent();

  const [analytics, setAnalytics] = useState(prefs.analytics);
  const [marketing, setMarketing] = useState(prefs.marketing);

  useEffect(() => {
    setAnalytics(prefs.analytics);
    setMarketing(prefs.marketing);
  }, [prefs, isModalOpen]);

  return (
    <>
      <AnimatePresence>
        {!hasConsented && !isModalOpen && (
          <motion.aside
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-label="Cookie consent notice"
            className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-2xl backdrop-blur-md md:bottom-6"
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#004AA3]/10 text-[#004AA3]">
                  <Cookie className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#161616]">
                    Your Privacy & UK Cookie Preferences
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    We use strictly necessary cookies to support booking requests and site security. Optional analytics or marketing cookies remain disabled unless you choose to accept them under UK PECR and GDPR rules.{" "}
                    <Link
                      href="/cookie-policy"
                      className="font-semibold text-[#004AA3] underline hover:text-[#FD6210]"
                    >
                      Read Cookie Policy
                    </Link>
                    .
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={openModal}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#161616] transition hover:bg-slate-50"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Manage Preferences
                </button>
                <button
                  type="button"
                  onClick={rejectNonEssential}
                  className="rounded-lg border border-[#161616] bg-white px-3.5 py-2 text-xs font-semibold text-[#161616] transition hover:bg-slate-100"
                >
                  Reject Non-essential
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="rounded-lg bg-[#FD6210] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#e55306]"
                >
                  Accept All
                </button>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-prefs-title"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
            >
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-[#004AA3]" aria-hidden="true" />
                  <h2 id="cookie-prefs-title" className="text-lg font-bold text-[#161616]">
                    Manage Cookie Preferences
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close cookie preferences"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#161616]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-[#161616]">
                        Strictly Necessary Cookies
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Required for security protection, admin session authentication, and saving your consent choices.
                      </p>
                    </div>
                    <span className="rounded-full bg-[#004AA3]/10 px-2.5 py-1 text-xs font-semibold text-[#004AA3]">
                      Always Active
                    </span>
                  </div>
                </div>

                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 hover:border-slate-300">
                  <div>
                    <p className="text-sm font-bold text-[#161616]">
                      Analytics Cookies (Optional)
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Helps measure anonymous page performance so we can improve booking reliability. Off by default.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={analytics}
                    onChange={(e) => setAnalytics(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#004AA3]"
                  />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 hover:border-slate-300">
                  <div>
                    <p className="text-sm font-bold text-[#161616]">
                      Marketing & Personalisation Cookies (Optional)
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Only enabled if explicitly consented for future promotional measurement. Off by default.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={marketing}
                    onChange={(e) => setMarketing(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#004AA3]"
                  />
                </label>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={rejectNonEssential}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-[#161616] hover:bg-slate-100"
                >
                  Reject Non-essential
                </button>
                <button
                  type="button"
                  onClick={() => savePreferences(analytics, marketing)}
                  className="rounded-lg bg-[#004AA3] px-4 py-2 text-xs font-bold text-white hover:bg-[#00357a]"
                >
                  Save Choices
                </button>
                <button
                  type="button"
                  onClick={acceptAll}
                  className="rounded-lg bg-[#FD6210] px-4 py-2 text-xs font-bold text-white hover:bg-[#e55306]"
                >
                  Accept All
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
