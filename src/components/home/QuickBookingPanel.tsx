"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Car, Info, Wrench } from "lucide-react";
import { isValidUkVrm, normalizeUkVrm } from "@/lib/validation";
import { useBusinessConfig } from "@/components/providers/AppProviders";

export function QuickBookingPanel() {
  const router = useRouter();
  const config = useBusinessConfig();
  const [vrm, setVrm] = useState("");
  const [service, setService] = useState<"mot" | "servicing" | "repairs" | "other">("mot");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = vrm.trim();
    if (cleaned && !isValidUkVrm(cleaned)) {
      setError("Enter a valid UK registration (e.g. AB12 CDE), or leave blank to enter details manually.");
      return;
    }
    setError(null);
    const params = new URLSearchParams({ service });
    if (cleaned) params.set("vrm", normalizeUkVrm(cleaned));
    router.push(`/book?${params.toString()}`);
  };

  return (
    <section
      id="quick-booking"
      aria-label="Quick appointment request launcher"
      className="relative z-20 mx-auto -mt-12 max-w-6xl px-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="lg:max-w-xs">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#004AA3]">
              <Car className="h-4 w-4 text-[#FD6210]" aria-hidden="true" />
              Quick Appointment Request
            </span>
            <h2 className="mt-1.5 text-xl font-extrabold text-[#161616]">
              Start with your registration
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {config.integrations.dvlaVehicleLookupEnabled
                ? "Enter your UK registration to begin your booking request."
                : "Validates UK plate format and carries your registration straight into our 7-step request workflow."}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:items-end"
            noValidate
          >
            <div>
              <label
                htmlFor="quick-vrm-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                UK Registration (Optional)
              </label>
              <div className="mt-1.5 flex overflow-hidden rounded-xl border-2 border-[#161616] shadow-xs">
                <div className="flex w-9 shrink-0 flex-col items-center justify-center bg-[#004AA3] text-[10px] font-extrabold text-white">
                  <span>UK</span>
                </div>
                <input
                  id="quick-vrm-input"
                  type="text"
                  maxLength={10}
                  value={vrm}
                  onChange={(e) => {
                    setVrm(e.target.value.toUpperCase());
                    if (error) setError(null);
                  }}
                  placeholder="AB12 CDE"
                  aria-describedby={error ? "quick-vrm-error" : undefined}
                  suppressHydrationWarning
                  className="uk-plate-input min-w-0 w-full px-3.5 py-3 text-base focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="quick-service-select"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Select Service Area
              </label>
              <div className="relative mt-1.5">
                <Wrench
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <select
                  id="quick-service-select"
                  value={service}
                  onChange={(e) =>
                    setService(
                      e.target.value as "mot" | "servicing" | "repairs" | "other"
                    )
                  }
                  suppressHydrationWarning
                  className="w-full appearance-none rounded-xl border border-slate-300 bg-[#F5F7FA] py-3.5 pl-10 pr-8 text-sm font-semibold text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                >
                  <option value="mot">
                    {config.dvsa.isApprovedStation
                      ? "MOT Test"
                      : "MOT Enquiry & Pre-MOT Check"}
                  </option>
                  <option value="servicing">Vehicle Servicing</option>
                  <option value="repairs">Vehicle Repairs &amp; Diagnostics</option>
                  <option value="other">Other Workshop Enquiry</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              suppressHydrationWarning
              className="inline-flex h-[50px] items-center justify-center gap-2 rounded-xl bg-[#FD6210] px-6 text-sm font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#e55306] sm:col-span-2 lg:col-span-1"
            >
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        {error && (
          <p
            id="quick-vrm-error"
            role="alert"
            className="mt-3 text-xs font-semibold text-red-600"
          >
            {error}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#004AA3]" aria-hidden="true" />
          <span>
            {config.availability.mode === "enquiry_request"
              ? "Submissions create a preferred appointment request pending workshop confirmation—no payment card details are collected online."
              : "Live workshop diary connected."}
          </span>
        </div>
      </div>
    </section>
  );
}
