"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ExternalLink } from "lucide-react";

export interface FaqItemView {
  id: number;
  category: string;
  question: string;
  answer: string;
  official_link_label: string | null;
  official_link_url: string | null;
}

export function FaqAccordion({ items }: { items: FaqItemView[] }) {
  const [openId, setOpenId] = useState<number | null>(items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        const panelId = `faq-panel-${item.id}`;
        const buttonId = `faq-btn-${item.id}`;

        return (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300"
          >
            <h3>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenId(isOpen ? null : item.id)}
                suppressHydrationWarning
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#161616] sm:px-6 sm:py-5 sm:text-base"
              >
                <span className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#004AA3]">
                    {item.category}
                  </span>
                  <span>{item.question}</span>
                </span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 ${
                    isOpen ? "rotate-180 text-[#FD6210]" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </h3>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden"
                >
                  <div className="border-t border-slate-100 px-5 pb-5 pt-3 text-sm leading-relaxed text-slate-600 sm:px-6">
                    <p>{item.answer}</p>
                    {item.official_link_url && (
                      <a
                        href={item.official_link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#004AA3] hover:text-[#FD6210]"
                      >
                        <span>{item.official_link_label || "Official GOV.UK reference"}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
