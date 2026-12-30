"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CarFront,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  Gauge,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
  Shield,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import { formatWorkshopAddress } from "@/config/business";
import { GOV_UK_LINKS, OFFICIAL_GUIDANCE_NOTE } from "@/data/motGuidance";
import type { ServiceRecord } from "@/lib/db";
import { useBusinessConfig } from "@/components/providers/AppProviders";
import { FaqAccordion, type FaqItemView } from "@/components/ui/FaqAccordion";

gsap.registerPlugin(ScrollTrigger);

const PROCESS_STEPS = [
  {
    step: "01",
    title: "Choose Your Service",
    detail:
      "Select MOT support, Interim/Full/Major servicing, or a targeted mechanical repair category.",
    icon: ClipboardCheck,
  },
  {
    step: "02",
    title: "Submit Your Appointment Request",
    detail:
      "Provide your UK registration, vehicle details, and preferred date & time window in minutes.",
    icon: Calendar,
  },
  {
    step: "03",
    title: "Bring Your Vehicle to the Workshop",
    detail:
      "Arrive at your confirmed slot for structured diagnostic testing or scheduled vehicle care.",
    icon: CarFront,
  },
  {
    step: "04",
    title: "Receive Inspection Findings & Estimates",
    detail:
      "We clearly explain any defects, advisories, and itemised costs before carrying out extra work.",
    icon: FileText,
  },
  {
    step: "05",
    title: "Approve Agreed Work & Collect",
    detail:
      "Only customer-approved repairs proceed, followed by post-work verification and handover.",
    icon: CheckCircle2,
  },
];

const WHY_PILLARS = [
  {
    title: "Professional Automotive Care",
    desc: "Structured inspection routines and methodical servicing tailored to modern UK vehicles.",
    icon: ShieldCheck,
  },
  {
    title: "Transparent Repair Estimates",
    desc: "Clear explanation of findings and written estimates for approval before additional work begins.",
    icon: FileText,
  },
  {
    title: "Customer-Focused Service",
    desc: "Straightforward explanations without jargon, respecting your vehicle, budget, and schedule.",
    icon: MessageSquareText,
  },
  {
    title: "Convenient Appointment Requests",
    desc: "24/7 online 7-step booking request workflow with immediate reference tracking.",
    icon: Clock,
  },
  {
    title: "Clear Regulatory Honesty",
    desc: "Official MOT rules, fees, and testing scopes accurately distinguished from mechanical servicing.",
    icon: Shield,
  },
  {
    title: "Diagnostic Precision",
    desc: "Combining fault-code scanning with physical mechanical testing to verify root causes.",
    icon: Gauge,
  },
];

export function HomeSections({
  services,
  faqs,
}: {
  services: ServiceRecord[];
  faqs: FaqItemView[];
}) {
  const config = useBusinessConfig();
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeCategory, setActiveCategory] = useState<
    "all" | "mot" | "servicing" | "repairs"
  >("all");

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".reveal-section").forEach((section) => {
        gsap.from(section, {
          y: 28,
          opacity: 0,
          duration: 0.7,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: section,
            start: "top 86%",
            once: true,
          },
        });
      });

      gsap.from(".process-step-card", {
        y: 24,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: ".process-timeline-grid",
          start: "top 82%",
          once: true,
        },
      });
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const filteredServices =
    activeCategory === "all"
      ? services.slice(0, 6)
      : services.filter((s) => s.category === activeCategory).slice(0, 6);

  const formattedAddress = formatWorkshopAddress(config);

  return (
    <div ref={rootRef}>
      {/* 5. Introduction to MOT Central & Repairs */}
      <section className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#004AA3]">
              British Automotive Engineering Care
            </span>
            <h2 className="mt-3 text-3xl font-extrabold text-[#161616] sm:text-4xl">
              Clear diagnostics, straightforward MOT support &amp; dependable
              workmanship.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              {config.tradingName} is built to remove uncertainty from vehicle
              maintenance. Whether you need routine servicing, targeted mechanical
              repairs, or clear guidance preparing for an MOT, we focus on
              transparent communication and methodical workshop care.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#004AA3]">
                  Clear Pricing Policy
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  No work begins without your explicit agreement on estimates.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#FD6210]">
                  GOV.UK Aligned
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  Honest separation between statutory MOT checks and servicing.
                </p>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl bg-[#161616] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#004AA3]"
              >
                <span>About Our Workshop</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/mot-testing"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-6 py-3.5 text-sm font-bold text-[#161616] transition hover:border-[#004AA3] hover:text-[#004AA3]"
              >
                <span>Read UK MOT Rules</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-[#161616] shadow-2xl">
              <div className="relative aspect-[16/10] w-full">
                <Image
                  src="/images/workshop/reception-workshop-interior.jpg"
                  alt="Modern reception lounge looking into clean UK automotive service bays"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#161616] px-6 py-4 text-xs text-slate-300">
                <span>Modern Service Centre Standards</span>
                <span className="font-mono-tech text-[#FD6210]">
                  UK · {config.jurisdiction}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Our Automotive Services */}
      <section
        id="services"
        className="reveal-section border-y border-slate-200 bg-[#F5F7FA] py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#FD6210]">
                Workshop Capabilities
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-[#161616] sm:text-4xl">
                Our Automotive Services
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Explore scheduled servicing packages, mechanical and diagnostic
                repairs, and pre-MOT preparation configured by our workshop team.
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Filter automotive services"
              className="inline-flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs"
            >
              {(
                [
                  { id: "all", label: "Featured" },
                  { id: "mot", label: "MOT Support" },
                  { id: "servicing", label: "Servicing" },
                  { id: "repairs", label: "Repairs" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={activeCategory === tab.id}
                  onClick={() => setActiveCategory(tab.id)}
                  suppressHydrationWarning
                  className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                    activeCategory === tab.id
                      ? "bg-[#004AA3] text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#161616]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredServices.map((svc) => {
              const targetHref =
                svc.category === "mot"
                  ? "/mot-testing"
                  : svc.category === "servicing"
                    ? "/servicing"
                    : "/repairs";
              return (
                <article
                  key={svc.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition duration-300 hover:-translate-y-1 hover:border-[#004AA3]/40 hover:shadow-xl"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-900">
                    <Image
                      src={svc.image_path}
                      alt={svc.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-[#161616]/85 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-sm">
                      {svc.category === "mot"
                        ? "MOT"
                        : svc.category === "servicing"
                          ? "Servicing"
                          : "Repairs"}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-extrabold text-[#161616]">
                      {svc.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                      {svc.short_description}
                    </p>
                    <p className="mt-4 rounded-lg bg-[#F5F7FA] px-3 py-2 text-xs font-semibold text-slate-700">
                      {svc.price_display}
                    </p>
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <Link
                        href={targetHref}
                        className="text-xs font-bold text-[#004AA3] hover:text-[#FD6210]"
                      >
                        Full Details &rarr;
                      </Link>
                      <Link
                        href={`/book?service=${svc.category}&option=${encodeURIComponent(
                          svc.title
                        )}`}
                        className="rounded-lg bg-[#FD6210] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#e55306]"
                      >
                        Request Slot
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-10 flex flex-wrap justify-center gap-4">
            <Link
              href="/servicing"
              className="rounded-xl border border-[#161616] bg-white px-6 py-3 text-sm font-bold text-[#161616] transition hover:bg-[#161616] hover:text-white"
            >
              View All Servicing Packages
            </Link>
            <Link
              href="/repairs"
              className="rounded-xl border border-[#004AA3] bg-[#004AA3] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#00357a]"
            >
              Explore Vehicle Repairs
            </Link>
          </div>
        </div>
      </section>

      {/* 7. How Our 5-Step Booking & Workshop Process Works */}
      <section className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#004AA3]">
            How It Works
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-[#161616] sm:text-4xl">
            Five simple steps from request to road-ready handover.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Every booking begins with clear vehicle information and preferred
            scheduling—followed by transparent workshop communication.
          </p>
        </div>

        <div className="process-timeline-grid mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-5">
          {PROCESS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="process-step-card relative flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#004AA3]/10 text-[#004AA3]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono-tech text-xs font-extrabold text-[#FD6210]">
                    STEP {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-extrabold text-[#161616]">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>

        <p className="mt-6 rounded-xl border border-slate-200 bg-[#F5F7FA] px-4 py-3 text-xs text-slate-600">
          <strong>Workflow transparency:</strong> Inspection findings and repair
          approvals are currently handled directly by our workshop team via phone
          or in person; automated remote digital inspection approvals and
          electronic e-invoicing are architected as optional future integrations.
        </p>
      </section>

      {/* 8. Why Choose Us */}
      <section className="reveal-section bg-[#161616] py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#FD6210]">
                Workshop Standards
              </span>
              <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">
                Why Choose MOT Central &amp; Repairs
              </h2>
            </div>
            <Link
              href="/why-choose-us"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#FD6210] hover:underline"
            >
              <span>Read our commitments</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {WHY_PILLARS.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:border-[#FD6210]/40"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#004AA3]/25 text-[#66a3ff]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">
                    {p.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {p.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. MOT Information & Customer Guidance */}
      <section className="reveal-section mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-[#004AA3]/20 bg-gradient-to-br from-[#004AA3] to-[#002f6c] p-8 text-white shadow-xl sm:p-12">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider">
                <Shield className="h-3.5 w-3.5 text-[#FD6210]" aria-hidden="true" />
                Official UK MOT Guidance Hub
              </span>
              <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">
                Know what an MOT checks—and what it doesn&apos;t.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-blue-100 sm:text-base">
                Under GOV.UK regulations, an MOT test confirms whether a vehicle
                meets minimum road safety and environmental standards at the time
                of testing. It is <strong>not</strong> a complete mechanical check
                of your engine, clutch or gearbox—which is why regular servicing
                remains essential.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="font-mono-tech text-xl font-extrabold text-white">
                    £54.85
                  </p>
                  <p className="mt-1 text-xs text-blue-100">
                    GOV.UK statutory maximum Class 4 car MOT fee (VAT exempt).{" "}
                    {config.dvsa.motOwnerPriceClass4 !== null
                      ? `Workshop fee: £${config.dvsa.motOwnerPriceClass4.toFixed(2)}.`
                      : "Workshop fee confirmed by owner."}
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 p-4">
                  <p className="font-mono-tech text-xl font-extrabold text-white">
                    1 Month − 1 Day
                  </p>
                  <p className="mt-1 text-xs text-blue-100">
                    Earliest window before expiry in GB to preserve your renewal
                    date for next year.
                  </p>
                </div>
              </div>

              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/mot-testing"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#e55306]"
                >
                  <span>Full UK MOT Guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href={GOV_UK_LINKS.checkHistory}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  <span>Check MOT History on GOV.UK</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
              <p className="mt-4 text-[11px] text-blue-200">
                {OFFICIAL_GUIDANCE_NOTE}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white p-6 text-[#161616] shadow-lg">
                <h3 className="text-base font-extrabold">
                  Quick Defect Severity Guide
                </h3>
                <ul className="mt-4 space-y-3 text-xs">
                  <li className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                    <div>
                      <strong className="text-red-700">Dangerous (Fail):</strong>{" "}
                      Illegal to drive away; immediate safety/environmental risk.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                    <div>
                      <strong className="text-[#c2410c]">Major (Fail):</strong>{" "}
                      Fails test; only drive if prior MOT still valid and roadworthy.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#004AA3]" aria-hidden="true" />
                    <div>
                      <strong className="text-[#004AA3]">Minor (Pass):</strong>{" "}
                      Passes test; recorded for prompt maintenance.
                    </div>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    <div>
                      <strong>Advisory (Pass):</strong> Components nearing wear
                      limits to monitor closely.
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. Vehicle Maintenance & Repair Section */}
      <section className="reveal-section border-y border-slate-200 bg-[#F5F7FA] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-slate-200 shadow-xl">
                <Image
                  src="/images/workshop/engine-diagnostics.jpg"
                  alt="Automotive electronic diagnostics equipment connected to a modern vehicle"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="order-1 lg:order-2 lg:col-span-6">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#FD6210]">
                Mechanical &amp; Diagnostic Repairs
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-[#161616] sm:text-4xl">
                Brakes, tyres, suspension, diagnostics &amp; electrical care.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                Dashboard warning lights, suspension knocks, worn brakes, or
                emissions issues? Our repair capabilities cover core safety and
                drivability systems—always backed by clear written estimates.
              </p>
              <ul className="mt-6 grid grid-cols-2 gap-3 text-sm font-semibold text-[#161616]">
                <li className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#004AA3]" aria-hidden="true" />
                  Brakes &amp; Hydraulics
                </li>
                <li className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#004AA3]" aria-hidden="true" />
                  Tyre Inspections
                </li>
                <li className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#004AA3]" aria-hidden="true" />
                  Suspension &amp; Steering
                </li>
                <li className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#004AA3]" aria-hidden="true" />
                  Engine Diagnostics
                </li>
                <li className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#004AA3]" aria-hidden="true" />
                  Battery &amp; Electrical
                </li>
                <li className="flex items-center gap-2">
                  <Wrench className="h-4 w-4 text-[#004AA3]" aria-hidden="true" />
                  Exhausts &amp; Emissions
                </li>
              </ul>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/repairs"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#004AA3] px-6 py-3.5 text-sm font-bold text-white transition hover:bg-[#00357a]"
                >
                  <span>Explore Repair Categories</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/book?service=repairs"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#161616] transition hover:border-[#FD6210]"
                >
                  <span>Request Repair Assessment</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 11. Conditional Customer Feedback Notice (Only displays reviews if genuine & enabled) */}
      {config.integrations.reviews.enabled ? null : (
        <section className="reveal-section mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-dashed border-slate-300 bg-[#F5F7FA] p-6 text-center sm:p-8">
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#004AA3]">
              Authentic Customer Feedback Policy
            </p>
            <h2 className="mt-2 text-lg font-extrabold text-[#161616]">
              Verified reviews appear here only once genuine customer feedback
              is connected.
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-xs leading-relaxed text-slate-600">
              We never publish fabricated testimonials or unverified star
              ratings. Once our live review provider is connected by the business
              owner, verified feedback will display automatically.
            </p>
          </div>
        </section>
      )}

      {/* 12. Frequently Asked Questions */}
      <section className="reveal-section mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#004AA3]">
            Common Questions
          </span>
          <h2 className="mt-2 text-3xl font-extrabold text-[#161616] sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Clear answers covering MOT bookings, retests, servicing, and
            workshop support.
          </p>
        </div>

        <div className="mt-10">
          <FaqAccordion items={faqs.slice(0, 6)} />
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/faq"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-[#161616] transition hover:border-[#004AA3] hover:text-[#004AA3]"
          >
            <span>Search All FAQs</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* 13. Final Booking CTA + 14. Contact Summary */}
      <section className="reveal-section bg-[#161616] py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 rounded-3xl border border-white/10 bg-gradient-to-br from-[#1f242d] to-[#12151a] p-8 lg:grid-cols-12 lg:p-12">
            <div className="lg:col-span-7">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#FD6210]">
                Ready When You Are
              </span>
              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Request your MOT, service or repair appointment online today.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Submit your vehicle registration, preferred date, and service
                needs in 7 straightforward steps—with instant reference tracking
                and clear status updates.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-7 py-4 text-sm font-extrabold uppercase tracking-wider text-white transition hover:bg-[#e55306]"
                >
                  <span>Start Online Booking Request</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-6 py-4 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  <span>Contact the Workshop</span>
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 lg:col-span-5">
              <h3 className="text-base font-extrabold text-white">
                Workshop Contact Summary
              </h3>
              <dl className="mt-4 space-y-4 text-sm text-slate-300">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Address
                    </dt>
                    <dd className="mt-0.5">
                      {formattedAddress ??
                        "Awaiting verified workshop street address & postcode"}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Telephone
                    </dt>
                    <dd className="mt-0.5">
                      {config.contact.phoneVerified && config.contact.phoneHref ? (
                        <a
                          href={config.contact.phoneHref}
                          className="font-semibold text-white hover:text-[#FD6210]"
                        >
                          {config.contact.phoneDisplay}
                        </a>
                      ) : (
                        "Pending owner confirmation — please use online contact form"
                      )}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Email &amp; Enquiries
                    </dt>
                    <dd className="mt-0.5">
                      {config.contact.emailVerified && config.contact.emailDisplay ? (
                        <a
                          href={`mailto:${config.contact.emailDisplay}`}
                          className="font-semibold text-white hover:text-[#FD6210]"
                        >
                          {config.contact.emailDisplay}
                        </a>
                      ) : (
                        <Link
                          href="/contact"
                          className="font-semibold text-[#FD6210] hover:underline"
                        >
                          Open Online Enquiry Form &rarr;
                        </Link>
                      )}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
