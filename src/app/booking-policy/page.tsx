import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata: Metadata = {
  title: "Booking & Cancellation Policy",
  description:
    "How preferred appointment requests, booking confirmations, amendments, cancellations and MOT retests work at MOT Central & Repairs.",
};

export default function BookingPolicyPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#161616] py-14 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Booking & Cancellation Policy" }]} dark />
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Booking &amp; Cancellation Policy
          </h1>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-6 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            1. Preferred Appointment Requests
          </h2>
          <p className="mt-2">
            Unless live workshop calendar availability is explicitly enabled, our
            online booking form captures your preferred date, time window,
            vehicle registration, and requested work. You will receive a unique
            reference number (e.g. <span className="font-mono-tech">MCR-...</span>)
            with status <strong>Pending Confirmation</strong> until our workshop
            confirms the exact slot.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            2. Payments &amp; Estimates
          </h2>
          <p className="mt-2">
            We never ask for or store payment card numbers through this website.
            Workshop pricing and repair estimates are agreed directly with you
            before extra work starts, and accepted payment methods are confirmed
            with your booking confirmation.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            3. Amending or Cancelling an Appointment
          </h2>
          <p className="mt-2">
            If you need to reschedule or cancel, please contact our workshop as
            soon as possible—quoting your booking reference number via our{" "}
            <Link href="/contact" className="font-semibold text-[#004AA3] underline">
              Contact page
            </Link>{" "}
            or confirmed workshop telephone number—so another motorist can use
            that bay time.
          </p>
        </section>
      </article>
    </div>
  );
}
