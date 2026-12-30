import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { SubpageHero } from "@/components/hero/SubpageHero";

export const metadata: Metadata = {
  title: "Why Choose MOT Central & Repairs",
  description:
    "Discover how MOT Central & Repairs approaches automotive care, transparent repair estimates, clear communication and customer-focused workshop support.",
};

const FEATURES = [
  {
    title: "Professional Automotive Care",
    body: "Structured workshop processes designed around road safety, reliability, and care for every vehicle entering our bays.",
    icon: ShieldCheck,
  },
  {
    title: "Transparent Repair Estimates",
    body: "We explain every inspection finding in plain language and confirm itemised estimates before additional work begins.",
    icon: ClipboardList,
  },
  {
    title: "Customer-Focused Service",
    body: "Clear timelines, respectful advice, and no pressure-selling on unnecessary extras.",
    icon: Sparkles,
  },
  {
    title: "Convenient Appointment Requests",
    body: "Request preferred appointment dates online 24/7 with immediate reference tracking and confirmation follow-up.",
    icon: ArrowRight,
  },
  {
    title: "Clear Communication",
    body: "Honest distinctions between legal MOT defects, advisory maintenance items, and recommended servicing intervals.",
    icon: MessageCircle,
  },
  {
    title: "Quality Parts & Methodical Repairs",
    body: "Component replacements matched to your vehicle's specification and verified upon owner confirmation.",
    icon: Wrench,
  },
];

export default function WhyChooseUsPage() {
  return (
    <div className="bg-white">
      <SubpageHero
        breadcrumbs={[{ label: "Why Choose Us" }]}
        photoSrc="/images/workshop/reception-workshop-interior.jpg"
        photoAlt="MOT Central & Repairs customer reception and workshop bays"
      >
        <div className="max-w-3xl">
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            Why Choose MOT Central &amp; Repairs
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
            Built around automotive clarity, accurate UK regulatory guidance,
            and straightforward workshop support.
          </p>
        </div>
      </SubpageHero>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#004AA3] text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#161616]">
                  {f.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {f.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-extrabold text-[#161616]">
                Our Honesty Guarantee
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-600">
                We never display fabricated accreditation numbers, invented
                customer counts, or simulated live calendar slots. Only verified
                workshop details and official GOV.UK facts are published on this
                platform.
              </p>
            </div>
            <Link
              href="/book"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#FD6210] px-6 py-3.5 text-sm font-extrabold text-white hover:bg-[#e55306]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Request an Appointment</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
