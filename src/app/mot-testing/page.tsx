import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Info,
  Scale,
  ShieldAlert,
} from "lucide-react";
import {
  GOV_UK_LINKS,
  MOT_OUTCOMES,
  MOT_RETEST_RULES,
  OFFICIAL_GUIDANCE_NOTE,
  STATUTORY_MOT_MAX_FEES,
} from "@/data/motGuidance";
import { getBusinessConfig } from "@/lib/db";
import { SubpageHero } from "@/components/hero/SubpageHero";
import { MotInspectionTabs } from "@/components/mot/MotInspectionTabs";
import { StructuredData } from "@/components/seo/StructuredData";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "UK MOT Testing Guide, Rules, Fees & Appointment Requests",
  description:
    "Comprehensive UK MOT testing guidance aligned with GOV.UK regulations: when your first MOT is due, inspection areas, defects, partial retests, exemptions, and statutory maximum fees.",
};

export default async function MotTestingPage() {
  const config = await getBusinessConfig();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: config.siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "MOT Testing",
        item: `${config.siteUrl}/mot-testing`,
      },
    ],
  };

  return (
    <div className="bg-white">
      <StructuredData data={breadcrumbLd} />

      {/* Page Hero */}
      <SubpageHero
        breadcrumbs={[{ label: "MOT Testing" }]}
        photoSrc="/images/workshop/engine-diagnostics.jpg"
        photoAlt="Modern UK MOT and diagnostic testing bay"
      >
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FD6210] backdrop-blur-md">
            UK Roadworthiness Guidance
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            UK MOT Testing, Rules &amp; Preparation
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Clear, accurate information based on official GOV.UK MOT
            guidance—plus straightforward appointment enquiries and pre-MOT
            support from {config.tradingName}.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/book?service=mot"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white transition hover:bg-[#e55306]"
            >
              <span>
                {config.dvsa.isApprovedStation
                  ? "Request MOT Appointment"
                  : "Request Pre-MOT / MOT Enquiry"}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={GOV_UK_LINKS.gettingAnMot}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <span>Official GOV.UK Guidance</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Transparent DVSA Verification Banner */}
        <div className="mt-10 rounded-2xl border border-white/15 bg-black/40 p-5 text-xs leading-relaxed text-slate-200 backdrop-blur-md">
          <div className="flex items-start gap-3">
            <ShieldAlert
              className="mt-0.5 h-5 w-5 shrink-0 text-[#FD6210]"
              aria-hidden="true"
            />
            <div>
              <p className="font-bold text-white">
                DVSA Authorisation &amp; Jurisdiction Notice
              </p>
              {config.dvsa.isApprovedStation ? (
                <p className="mt-1">
                  Confirmed DVSA Authorised Testing Station
                  {config.dvsa.vtsNumber ? ` (VTS ${config.dvsa.vtsNumber})` : ""}
                  {config.dvsa.authorisedClasses.length
                    ? ` · Authorised Vehicle Classes: ${config.dvsa.authorisedClasses.join(", ")}`
                    : ""}
                  .
                </p>
              ) : (
                <p className="mt-1">
                  Only an officially authorised DVSA testing station in Great
                  Britain (identified by the official blue sign with three
                  white triangles) or a DVA centre in Northern Ireland can
                  perform a statutory MOT test. Station authorisation details
                  for this platform are currently pending owner verification;
                  direct MOT-test claims remain disabled while Pre-MOT
                  inspections and MOT enquiries are available.
                </p>
              )}
            </div>
          </div>
        </div>
      </SubpageHero>

      {/* What is an MOT + Scope Limitation */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <h2 className="text-2xl font-extrabold text-[#161616] sm:text-3xl">
              What is an MOT test and why is it required?
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              The MOT (Ministry of Transport) test is an annual statutory safety
              and environmental inspection required for most vehicles on UK
              public roads. It checks that key safety-critical components and
              exhaust emissions meet minimum legal standards at the time of the
              examination.
            </p>
            <div className="rounded-2xl border-l-4 border-[#FD6210] bg-[#F5F7FA] p-5">
              <p className="text-sm font-extrabold text-[#161616]">
                Important distinction: An MOT is NOT a mechanical service
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                GOV.UK states that MOT tests strictly assess minimum road safety
                and environmental standards—they do <strong>not</strong> provide
                a complete mechanical health assessment and do{" "}
                <strong>not</strong> check the internal condition of the{" "}
                <strong>engine, clutch or gearbox</strong>. Always maintain
                regular vehicle servicing alongside your annual MOT.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/servicing"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004AA3] hover:text-[#FD6210]"
              >
                <span>Compare Servicing Packages</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <span className="text-slate-300">|</span>
              <a
                href={GOV_UK_LINKS.checkHistory}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#004AA3] hover:text-[#FD6210]"
              >
                <span>Check Vehicle MOT History on GOV.UK</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Timing, First MOT, Early Renewal & GB vs NI */}
          <div className="rounded-3xl border border-slate-200 bg-[#F5F7FA] p-6 sm:p-8 lg:col-span-5 space-y-5">
            <div className="flex items-center gap-2.5">
              <CalendarClock className="h-5 w-5 text-[#004AA3]" aria-hidden="true" />
              <h2 className="text-lg font-extrabold text-[#161616]">
                When is an MOT due?
              </h2>
            </div>
            <div className="space-y-4 text-sm text-slate-700">
              <div>
                <p className="font-bold text-[#161616]">
                  Great Britain (England, Scotland &amp; Wales)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  Most cars, vans and motorcycles require their first MOT on the{" "}
                  <strong>3rd anniversary</strong> of first registration, then
                  annually thereafter (some vehicles such as taxis, ambulances
                  and larger passenger vehicles require earlier testing).
                </p>
              </div>
              <div>
                <p className="font-bold text-[#161616]">
                  Early Testing (&ldquo;1 Month Minus a Day&rdquo; Rule)
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  You can test up to <strong>one month (minus a day)</strong>{" "}
                  before your MOT expires and keep the same renewal date next
                  year (e.g. expiry 15 May &rarr; earliest test 16 April).
                  Testing earlier resets your expiry date to 1 year minus a day
                  from the pass date.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#004AA3]">
                  Northern Ireland Difference
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  In Northern Ireland, testing is managed by the{" "}
                  <strong>Driver &amp; Vehicle Agency (DVA)</strong> at
                  dedicated government test centres (not private garages).
                  Private cars &amp; motorcycles need their first MOT at{" "}
                  <strong>4 years</strong> (vans/light goods at 3 years). Also,
                  the GB 1-month date preservation rule does not apply if your
                  last MOT was in Northern Ireland.{" "}
                  <a
                    href={GOV_UK_LINKS.nidirectMot}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#004AA3] underline"
                  >
                    nidirect MOT guidance
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Vehicle Inspection Areas */}
      <section className="border-y border-slate-200 bg-[#F5F7FA] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#004AA3]">
              How an MOT Test Works
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-[#161616] sm:text-3xl">
              Main Vehicle Inspection Areas
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Select an inspection zone below to review the statutory checks
              covered during a UK MOT examination.
            </p>
          </div>
          <MotInspectionTabs />
        </div>
      </section>

      {/* Outcomes: Pass, Minor, Advisory, Major & Dangerous */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-extrabold text-[#161616] sm:text-3xl">
            MOT Pass, Fail, Advisory, Major &amp; Dangerous Outcomes
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Defects recorded on your MOT result follow strict UK DVSA severity
            classifications and driving law rules.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {MOT_OUTCOMES.map((item) => (
            <article
              key={item.category}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-extrabold text-[#161616]">
                  {item.category}
                </h3>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wider ${
                    item.outcome === "Fail"
                      ? "bg-red-100 text-red-700"
                      : "bg-blue-100 text-[#004AA3]"
                  }`}
                >
                  Result: {item.outcome}
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600">{item.detail}</p>
              <p className="mt-3 rounded-xl bg-[#F5F7FA] p-3.5 text-xs font-medium leading-relaxed text-[#161616]">
                <strong>Driving Rule:</strong> {item.drivingRule}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Retests, Appeals & Exemptions */}
      <section className="border-y border-slate-200 bg-[#F5F7FA] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Retests */}
          <div>
            <h2 className="text-2xl font-extrabold text-[#161616]">
              What happens after a failed MOT? Partial Retests Explained
            </h2>
            <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-[#161616] text-xs uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-5 py-4">Repair &amp; Return Scenario</th>
                    <th className="px-5 py-4">Test Required</th>
                    <th className="px-5 py-4">Fee Rule (GOV.UK)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {MOT_RETEST_RULES.map((row) => (
                    <tr key={row.scenario} className="hover:bg-[#F5F7FA]">
                      <td className="px-5 py-4 font-medium text-[#161616]">
                        {row.scenario}
                      </td>
                      <td className="px-5 py-4 text-slate-700">
                        {row.retestType}
                      </td>
                      <td className="px-5 py-4 font-semibold text-[#004AA3]">
                        {row.feeRule}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3">
              <a
                href={GOV_UK_LINKS.retests}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#004AA3] hover:text-[#FD6210]"
              >
                <span>Read full GOV.UK MOT retest conditions</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Appeals & Exemptions Cards */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2.5">
                <Scale className="h-5 w-5 text-[#004AA3]" aria-hidden="true" />
                <h3 className="text-lg font-extrabold text-[#161616]">
                  Appealing an MOT Result (GB)
                </h3>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                <li className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                  <span>
                    <strong>Do not carry out repairs</strong> before the appeal
                    is completed, as altering the vehicle can invalidate it.
                  </span>
                </li>
                <li>
                  Speak to the test centre first. If unresolved, submit the
                  DVSA complaint form (formerly VT17) to{" "}
                  <span className="font-mono-tech">csccomplaints@dvsa.gov.uk</span>{" "}
                  within <strong>14 working days</strong> of a fail (or within{" "}
                  <strong>28 calendar days</strong> / 3 months for corrosion on
                  a pass).
                </li>
              </ul>
              <a
                href={GOV_UK_LINKS.appeals}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#004AA3] hover:text-[#FD6210]"
              >
                <span>GOV.UK: Problems with your test result</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 text-[#004AA3]" aria-hidden="true" />
                <h3 className="text-lg font-extrabold text-[#161616]">
                  MOT Exemptions Overview
                </h3>
              </div>
              <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                <li>
                  <strong>New Vehicles:</strong> Under 3 years from first
                  registration in GB (4 years for private cars/motorcycles in NI).
                </li>
                <li>
                  <strong>Historic Vehicles (40+ Years):</strong> Built or first
                  registered over 40 years ago, with no substantial changes to
                  chassis, body, axles or engine in the last 30 years (form V112
                  applies when taxing).
                </li>
                <li>
                  <strong>Specialist Categories:</strong> Certain tractors,
                  pre-1 March 2015 electric goods vehicles, and specific small
                  island vehicles—yet all vehicles used on public roads must
                  remain safe and roadworthy.
                </li>
              </ul>
              <a
                href={GOV_UK_LINKS.exemptions}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#004AA3] hover:text-[#FD6210]"
              >
                <span>GOV.UK: Vehicles exempt from MOT</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* MOT Pricing & Statutory Fee Schedule */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold text-[#161616] sm:text-3xl">
              UK MOT Pricing &amp; Official Statutory Maximum Fees
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Official MOT tests are exempt from VAT. Stations may charge less
              than the statutory limit, never more.
            </p>
          </div>
          <div className="rounded-2xl border border-[#004AA3]/25 bg-[#004AA3]/5 p-4 text-xs sm:max-w-md">
            <p className="font-bold text-[#004AA3]">
              MOT Central &amp; Repairs Fee Status
            </p>
            <p className="mt-1 text-slate-700">
              {config.dvsa.motOwnerPriceClass4 !== null
                ? `Confirmed Class 4 MOT Fee: £${config.dvsa.motOwnerPriceClass4.toFixed(
                    2
                  )} (No VAT)`
                : "Our workshop's specific Class 4 MOT fee is awaiting owner confirmation and is never automatically defaulted to the statutory maximum."}
            </p>
          </div>
        </div>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-[#F5F7FA] text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-4">Vehicle Class</th>
                <th className="px-5 py-4">Category Description</th>
                <th className="px-5 py-4 text-right">
                  GOV.UK Maximum Fee (No VAT)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {STATUTORY_MOT_MAX_FEES.map((row) => (
                <tr key={row.vehicleClass} className="hover:bg-[#F5F7FA]">
                  <td className="px-5 py-3.5 font-bold text-[#161616]">
                    {row.vehicleClass}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {row.description}
                  </td>
                  <td className="font-mono-tech px-5 py-3.5 text-right font-extrabold text-[#004AA3]">
                    {row.maximumFeeGbp}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5 text-xs text-slate-600">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#004AA3]" aria-hidden="true" />
            <p>
              {OFFICIAL_GUIDANCE_NOTE}{" "}
              <a
                href={GOV_UK_LINKS.motTestFees}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#004AA3] underline"
              >
                Verify latest fees on GOV.UK
              </a>
              .
            </p>
          </div>
          <Link
            href="/book?service=mot"
            className="shrink-0 rounded-xl bg-[#FD6210] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#e55306]"
          >
            Submit MOT Appointment Request
          </Link>
        </div>
      </section>
    </div>
  );
}
