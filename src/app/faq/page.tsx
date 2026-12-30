import type { Metadata } from "next";
import Link from "next/link";
import { getDb, toPlainRows, type FaqRecord } from "@/lib/db";
import { OFFICIAL_GUIDANCE_NOTE } from "@/data/motGuidance";
import { SubpageHero } from "@/components/hero/SubpageHero";
import { FaqSearchClient } from "@/components/faq/FaqSearchClient";
import { StructuredData } from "@/components/seo/StructuredData";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions (MOT, Servicing & Repairs)",
  description:
    "Searchable FAQs covering UK MOT bookings, expiry rules, first MOT timing, retests, failed MOTs, servicing packages, repairs, payments, and workshop contact.",
};

export default function FaqPage() {
  const db = getDb();
  const faqs = toPlainRows<
    Pick<
      FaqRecord,
      | "id"
      | "category"
      | "question"
      | "answer"
      | "official_link_label"
      | "official_link_url"
    >
  >(
    db
      .prepare(
        "SELECT id, category, question, answer, official_link_label, official_link_url FROM faqs WHERE published = 1 ORDER BY sort_order ASC, id ASC"
      )
      .all()
  );

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };

  return (
    <div className="bg-white">
      <StructuredData data={faqJsonLd} />

      <SubpageHero
        breadcrumbs={[{ label: "FAQ" }]}
        photoSrc="/images/workshop/engine-diagnostics.jpg"
        photoAlt="MOT Central & Repairs vehicle inspection bay"
      >
        <div className="max-w-3xl">
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
            Find answers aligned with verified workshop settings and official UK
            GOV.UK MOT guidance.
          </p>
        </div>
      </SubpageHero>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <FaqSearchClient faqs={faqs} />

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#161616]">
              Still need help with your vehicle?
            </p>
            <p className="mt-1 text-xs text-slate-600">
              {OFFICIAL_GUIDANCE_NOTE}
            </p>
          </div>
          <Link
            href="/contact"
            className="shrink-0 rounded-xl bg-[#FD6210] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#e55306]"
          >
            Send Enquiry
          </Link>
        </div>
      </section>
    </div>
  );
}
