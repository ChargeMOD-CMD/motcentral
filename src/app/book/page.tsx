import type { Metadata } from "next";
import React, { Suspense } from "react";
import { getDb, toPlainRows, type ServiceRecord } from "@/lib/db";
import { SubpageHero } from "@/components/hero/SubpageHero";
import { BookingWizardClient } from "@/components/booking/BookingWizardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book an MOT, Vehicle Service or Repair Request",
  description:
    "Submit a 7-step MOT enquiry, car servicing or vehicle repair appointment request online with MOT Central & Repairs.",
};

export default function BookPage() {
  const db = getDb();
  const services = toPlainRows<ServiceRecord>(
    db
      .prepare("SELECT * FROM services WHERE enabled = 1 ORDER BY sort_order ASC")
      .all()
  );

  return (
    <div className="bg-[#F5F7FA] min-h-screen">
      <SubpageHero
        breadcrumbs={[{ label: "Online Booking Request" }]}
        photoSrc="/images/workshop/engine-diagnostics.jpg"
        photoAlt="MOT Central & Repairs workshop diagnostic bay"
        paddingClassName="py-12 sm:py-16"
      >
        <div className="max-w-3xl">
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Online Appointment Request
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Complete the 7-step form below to request a preferred MOT,
            servicing or vehicle repair appointment.
          </p>
        </div>
      </SubpageHero>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Suspense
          fallback={
            <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Loading booking workflow...
            </div>
          }
        >
          <BookingWizardClient services={services} />
        </Suspense>
      </section>
    </div>
  );
}
