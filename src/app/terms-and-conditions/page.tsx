import type { Metadata } from "next";
import Link from "next/link";
import { getBusinessConfig } from "@/lib/db";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Website Terms & Conditions",
  description:
    "Website usage terms, estimate policies, and UK regulatory disclaimers for MOT Central & Repairs.",
};

export default async function TermsPage() {
  const config = await getBusinessConfig();

  return (
    <div className="bg-white">
      <section className="bg-[#161616] py-14 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Terms & Conditions" }]} dark />
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Website Terms &amp; Conditions
          </h1>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-6 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Pre-Launch Legal Review:</strong> These terms are structured
          for UK consumer operations and should be reviewed alongside final
          business registration and workshop trading terms before launch.
        </div>

        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            1. About This Website
          </h2>
          <p className="mt-2">
            This digital platform is operated for{" "}
            <strong>{config.tradingName}</strong>. Information regarding
            vehicle servicing, repairs, and MOT guidance is provided for general
            customer information in the United Kingdom.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            2. Appointment Requests &amp; Estimates
          </h2>
          <p className="mt-2">
            Submitting an online booking form generates an appointment request
            subject to workshop verification and availability confirmation—it
            does not constitute a binding slot reservation until confirmed by our
            team. No repair work outside agreed servicing schedules commences
            without prior customer authorisation of an itemised estimate.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            3. Official MOT Guidance &amp; AI Assistant Limitations
          </h2>
          <p className="mt-2">
            MOT guidance summarises public GOV.UK requirements for convenience
            only and is not legal advice. Our AI assistant (&ldquo;MOT Central
            Assistant&rdquo;) is an informational support tool and does not
            replace a DVSA/DVA examiner or hands-on mechanical inspection.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            4. Consumer Rights &amp; Jurisdiction
          </h2>
          <p className="mt-2">
            Nothing in these terms affects your statutory rights under the UK
            Consumer Rights Act 2015. See also our{" "}
            <Link href="/booking-policy" className="font-semibold text-[#004AA3] underline">
              Booking &amp; Cancellation Policy
            </Link>{" "}
            and{" "}
            <Link href="/privacy-policy" className="font-semibold text-[#004AA3] underline">
              Privacy Policy
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
