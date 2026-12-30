import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Wrench } from "lucide-react";
import { getDb, toPlainRows, type ServiceRecord } from "@/lib/db";
import { SubpageHero } from "@/components/hero/SubpageHero";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vehicle Repairs, Brakes, Tyres, Suspension & Diagnostics",
  description:
    "Mechanical and diagnostic repair categories from MOT Central & Repairs: brakes, tyres, steering & suspension, engine diagnostics, electrical and exhaust systems.",
};

export default function RepairsPage() {
  const db = getDb();
  const repairs = toPlainRows<ServiceRecord>(
    db
      .prepare(
        "SELECT * FROM services WHERE category = 'repairs' AND enabled = 1 ORDER BY sort_order ASC"
      )
      .all()
  );

  return (
    <div className="bg-white">
      <SubpageHero
        breadcrumbs={[{ label: "Vehicle Repairs" }]}
        photoSrc="/images/workshop/engine-diagnostics.jpg"
        photoAlt="Diagnostic fault finding and vehicle repair workshop bay"
      >
        <div className="max-w-3xl">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#FD6210]">
            Diagnostics &amp; Mechanical Rectification
          </span>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-5xl">
            Vehicle Repairs &amp; Fault Diagnostics
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
            From failed MOT defects and dashboard warning lights to brakes,
            tyres, suspension and exhaust faults—describe your issue and
            receive a transparent inspection estimate before work proceeds.
          </p>
        </div>
      </SubpageHero>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          {repairs.map((svc) => {
            const benefits = JSON.parse(svc.benefits_json) as string[];
            const included = JSON.parse(svc.included_json) as string[];

            return (
              <article
                key={svc.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs transition hover:border-[#004AA3]/40 hover:shadow-lg"
              >
                <div className="relative aspect-[16/9] w-full bg-slate-900">
                  <Image
                    src={svc.image_path}
                    alt={svc.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <span className="absolute left-4 top-4 rounded-full bg-[#161616]/85 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    {svc.price_display}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#004AA3]">
                    <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Confirmed Repair Category</span>
                  </div>
                  <h2 className="mt-1.5 text-xl font-extrabold text-[#161616]">
                    {svc.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {svc.full_description}
                  </p>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Customer Benefits
                    </p>
                    {benefits.map((b) => (
                      <div
                        key={b}
                        className="flex items-start gap-2 text-xs text-slate-700"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FD6210]"
                          aria-hidden="true"
                        />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 space-y-1.5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Typical Inspection Scope
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
                      {included.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3 pt-4 border-t border-slate-100">
                    <Link
                      href={`/book?service=repairs&option=${encodeURIComponent(
                        svc.title
                      )}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FD6210] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#e55306]"
                    >
                      <span>Book Repair Assessment</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/contact"
                      className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-4 py-3 text-xs font-bold text-[#161616] hover:border-[#004AA3]"
                    >
                      Enquire
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
