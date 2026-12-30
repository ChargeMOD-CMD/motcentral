import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { getBusinessConfig } from "@/lib/db";
import { SubpageHero } from "@/components/hero/SubpageHero";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About MOT Central & Repairs",
  description:
    "Learn about MOT Central & Repairs—our workshop approach, customer-first philosophy, and commitment to transparent UK vehicle care.",
};

export default async function AboutPage() {
  const config = await getBusinessConfig();

  return (
    <div className="bg-white">
      <SubpageHero
        breadcrumbs={[{ label: "About Us" }]}
        photoSrc="/images/workshop/reception-workshop-interior.jpg"
        photoAlt="MOT Central & Repairs reception and multi-bay service centre"
      >
        <div className="max-w-3xl">
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            About {config.tradingName}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
            Combining straightforward digital booking convenience with rigorous
            automotive workshop discipline.
          </p>
        </div>
      </SubpageHero>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#004AA3]">
              Our Service Philosophy
            </span>
            <h2 className="text-2xl font-extrabold text-[#161616] sm:text-3xl">
              Practical engineering, transparent communication &amp; respect for
              every motorist.
            </h2>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              Vehicle servicing and MOT preparation should never feel opaque.{" "}
              {config.tradingName} was designed around clarity—giving UK
              drivers an intuitive way to request appointments, understand what
              statutory checks cover, and approve repair estimates with zero
              surprises.
            </p>
            <ul className="space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                <span>
                  <strong>Methodical fault-finding:</strong> Root-cause
                  diagnostics before parts replacement.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                <span>
                  <strong>Upfront estimates:</strong> Every additional repair
                  requires customer confirmation first.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                <span>
                  <strong>Regulatory accuracy:</strong> Verified UK GOV.UK MOT
                  guidance clearly presented alongside workshop services.
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-slate-200 shadow-xl">
              <Image
                src="/images/workshop/reception-workshop-interior.jpg"
                alt="MOT Central & Repairs modern service reception and workshop bays"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        {/* Team & Credentials Notice */}
        <div className="mt-16 rounded-3xl border border-slate-200 bg-[#F5F7FA] p-8">
          <div className="flex items-start gap-4">
            <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-[#004AA3]" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-extrabold text-[#161616]">
                Workshop Team &amp; Company Credentials
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Technician profiles, individual qualifications, and Companies
                House registration disclosures are published strictly upon owner
                verification. To speak with our team or discuss your vehicle
                requirements, submit an enquiry through our Contact page or
                start an online appointment request.
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href="/book"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#e55306]"
                >
                  <span>Book Appointment</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/contact"
                  className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-[#161616] hover:border-[#004AA3]"
                >
                  Contact Workshop
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
