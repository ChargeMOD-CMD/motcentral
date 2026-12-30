import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info, Wrench } from "lucide-react";
import { getBusinessConfig, getDb, toPlainRows, type ServiceRecord } from "@/lib/db";
import { SubpageHero } from "@/components/hero/SubpageHero";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Car & Vehicle Servicing (Interim, Full, Major & EV)",
  description:
    "Scheduled vehicle servicing options from MOT Central & Repairs—Interim, Full, Major, Manufacturer-Specific, and EV/Hybrid servicing requests.",
};

export default function ServicingPage() {
  const db = getDb();
  const config = getBusinessConfig();
  const servicingList = toPlainRows<ServiceRecord>(
    db
      .prepare(
        "SELECT * FROM services WHERE category = 'servicing' AND enabled = 1 ORDER BY sort_order ASC"
      )
      .all()
  );

  return (
    <div className="bg-white">
      <SubpageHero
        breadcrumbs={[{ label: "Vehicle Servicing" }]}
        photoSrc="/images/workshop/engine-diagnostics.jpg"
        photoAlt="Vehicle servicing and engine inspection bay"
      >
        <div className="max-w-3xl">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#FD6210]">
            Preventative Mechanical Care
          </span>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            Vehicle Servicing Packages
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            Keep your vehicle reliable, efficient, and ready for the road with
            structured servicing matched to your annual mileage and
            manufacturer schedule.
          </p>
        </div>
      </SubpageHero>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-start gap-3 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-5 text-xs text-slate-700 sm:text-sm">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#004AA3]" aria-hidden="true" />
          <p>
            Available service tiers are managed directly in our workshop
            configuration ({servicingList.length} tiers currently active). Final
            quotations depend on your engine oil specification, vehicle model,
            and mileage schedule, and are always confirmed before work begins.
          </p>
        </div>

        <div className="space-y-8">
          {servicingList.map((svc) => {
            const benefits = JSON.parse(svc.benefits_json) as string[];
            const included = JSON.parse(svc.included_json) as string[];

            return (
              <article
                key={svc.id}
                className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="grid lg:grid-cols-12">
                  <div className="relative min-h-[240px] bg-slate-900 lg:col-span-4">
                    <Image
                      src={svc.image_path}
                      alt={svc.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6 sm:p-8 lg:col-span-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#004AA3]">
                          <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                          Servicing Option
                        </span>
                        <h2 className="mt-1 text-2xl font-extrabold text-[#161616]">
                          {svc.title}
                        </h2>
                      </div>
                      <span className="rounded-xl bg-[#F5F7FA] px-4 py-2 text-xs font-bold text-[#161616]">
                        {svc.price_display}
                      </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {svc.full_description}
                    </p>

                    <div className="mt-6 grid gap-6 md:grid-cols-2">
                      <div>
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#161616]">
                          Key Customer Benefits
                        </h3>
                        <ul className="mt-3 space-y-2 text-xs text-slate-700 sm:text-sm">
                          {benefits.map((b) => (
                            <li key={b} className="flex items-start gap-2">
                              <CheckCircle2
                                className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]"
                                aria-hidden="true"
                              />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#161616]">
                          What&apos;s Included
                        </h3>
                        <ul className="mt-3 space-y-2 text-xs text-slate-600">
                          {included.map((item) => (
                            <li key={item} className="flex items-start gap-2">
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#004AA3]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
                      <Link
                        href={`/book?service=servicing&option=${encodeURIComponent(
                          svc.title
                        )}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#e55306]"
                      >
                        <span>Request {svc.title}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <Link
                        href="/contact"
                        className="rounded-xl border border-slate-300 px-5 py-3 text-xs font-bold text-[#161616] hover:border-[#004AA3] hover:text-[#004AA3]"
                      >
                        Ask a Technician
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-12 rounded-2xl bg-[#161616] p-8 text-white">
          <h2 className="text-xl font-extrabold">
            Combining Servicing with Pre-MOT Checks ({config.tradingName})
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-300">
            Because an MOT tests safety and emissions while a service maintains
            oils, filters and engine longevity, requesting both together saves
            you an extra trip to the workshop.
          </p>
          <Link
            href="/book?service=servicing"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#e55306]"
          >
            <span>Start Booking Request</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
