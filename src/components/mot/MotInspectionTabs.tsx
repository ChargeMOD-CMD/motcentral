"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { MOT_INSPECTION_ZONES } from "@/data/motGuidance";

export function MotInspectionTabs() {
  const [activeId, setActiveId] = useState(MOT_INSPECTION_ZONES[0]!.id);
  const current =
    MOT_INSPECTION_ZONES.find((z) => z.id === activeId) ??
    MOT_INSPECTION_ZONES[0]!;

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div
        role="tablist"
        aria-label="MOT vehicle inspection areas"
        className="flex flex-wrap gap-2 border-b border-slate-200 pb-4"
      >
        {MOT_INSPECTION_ZONES.map((zone) => {
          const active = zone.id === current.id;
          return (
            <button
              key={zone.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveId(zone.id)}
              suppressHydrationWarning
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                active
                  ? "bg-[#004AA3] text-white shadow-xs"
                  : "bg-[#F5F7FA] text-[#161616] hover:bg-slate-200"
              }`}
            >
              {zone.zone}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="pt-6">
        <h3 className="text-xl font-extrabold text-[#161616]">{current.zone}</h3>
        <p className="mt-2 text-sm text-slate-600">{current.summary}</p>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {current.items.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 text-sm text-[#161616]"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
