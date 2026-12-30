"use client";

import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { FaqAccordion, type FaqItemView } from "@/components/ui/FaqAccordion";

export function FaqSearchClient({ faqs }: { faqs: FaqItemView[] }) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    faqs.forEach((f) => set.add(f.category));
    return Array.from(set);
  }, [faqs]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs.filter((item) => {
      const catMatch =
        selectedCategory === "All" || item.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return `${item.category} ${item.question} ${item.answer}`
        .toLowerCase()
        .includes(q);
    });
  }, [faqs, query, selectedCategory]);

  return (
    <div>
      {/* Search + Category Controls */}
      <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5 sm:p-6">
        <label
          htmlFor="faq-search-input"
          className="block text-xs font-extrabold uppercase tracking-wider text-slate-600"
        >
          Search Questions &amp; UK MOT Guidance
        </label>
        <div className="relative mt-2">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="faq-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search e.g. retest, 3 years, fees, servicing, cancellation..."
            suppressHydrationWarning
            className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-11 pr-4 text-sm text-[#161616] placeholder:text-slate-400 focus:border-[#004AA3] focus:outline-none"
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              suppressHydrationWarning
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === cat
                  ? "bg-[#004AA3] text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:border-[#004AA3]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        <p className="mb-4 text-xs font-semibold text-slate-500">
          Showing {filtered.length} of {faqs.length} verified questions
        </p>
        {filtered.length > 0 ? (
          <FaqAccordion items={filtered} />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="text-sm font-bold text-[#161616]">
              No matching FAQs found for &ldquo;{query}&rdquo;.
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Try clearing your filter or ask our MOT Central Assistant / Contact
              page team.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
