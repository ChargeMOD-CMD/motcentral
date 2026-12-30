import type { Metadata } from "next";
import Link from "next/link";
import { getBusinessConfig } from "@/lib/db";
import { formatWorkshopAddress } from "@/config/business";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy (UK GDPR & DPA 2018)",
  description:
    "How MOT Central & Repairs collects, uses, retains, and protects personal data under UK GDPR and the Data Protection Act 2018.",
};

export default async function PrivacyPolicyPage() {
  const config = await getBusinessConfig();
  const address = formatWorkshopAddress(config);

  return (
    <div className="bg-white">
      <section className="bg-[#161616] py-14 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Privacy Policy" }]} dark />
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            UK GDPR &amp; Data Protection Act 2018 Compliance Notice
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-8 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Configuration Notice:</strong> Technical privacy controls are
          active. Final legal controller details should be reviewed by the
          business owner prior to commercial launch.
        </div>

        <section>
          <h2 className="text-xl font-extrabold text-[#161616]">
            1. Data Controller Details
          </h2>
          <p className="mt-2">
            This notice applies to <strong>{config.tradingName}</strong>
            {config.legalEntity.isVerified && config.legalEntity.legalCompanyName
              ? ` (${config.legalEntity.legalCompanyName}${
                  config.legalEntity.companyRegistrationNumber
                    ? `, Company No. ${config.legalEntity.companyRegistrationNumber}`
                    : ""
                })`
              : " (registered entity details awaiting owner confirmation)"}
            .{" "}
            {address
              ? `Workshop address: ${address}.`
              : "Workshop address pending owner confirmation."}{" "}
            For privacy or data rights requests, please contact us via our{" "}
            <Link href="/contact" className="font-semibold text-[#004AA3] underline">
              Contact page
            </Link>
            {config.contact.emailVerified && config.contact.emailDisplay
              ? ` or email ${config.contact.emailDisplay}`
              : ""}
            .
          </p>
        </section>

        <section>
          <h2 className="text-xl font-extrabold text-[#161616]">
            2. Personal Data We Collect
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>
              <strong>Appointment &amp; Enquiry Details:</strong> Full name,
              email address, UK telephone number, vehicle registration mark
              (VRM), vehicle make, model, year, fuel type, and optional notes
              strictly necessary to process your booking request or enquiry.
            </li>
            <li>
              <strong>Consent Records:</strong> Confirmation of privacy notice
              acknowledgement and explicit, optional marketing opt-in state
              (unchecked by default).
            </li>
            <li>
              <strong>Technical Security Logs:</strong> Anonymised hashed IP
              rate-limit counters and correlation IDs used exclusively to protect
              against abuse and cyber threats—no plaintext passwords or card
              details are collected or stored.
            </li>
            <li>
              <strong>Chatbot Conversations:</strong> Minimal anonymised audit
              metadata (session hash, query length, mode); we advise customers
              not to enter sensitive personal information into the chat widget.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-extrabold text-[#161616]">
            3. Lawful Bases &amp; How We Use Your Data
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>
              <strong>Steps Prior to Entering a Contract / Service Delivery:</strong>{" "}
              Reviewing appointment availability, contacting you to confirm a
              workshop slot, and preparing repair/servicing estimates.
            </li>
            <li>
              <strong>Legitimate Interests:</strong> Preventing duplicate or
              automated spam submissions and maintaining OWASP-aligned API and
              infrastructure security.
            </li>
            <li>
              <strong>Consent:</strong> Sending optional MOT reminders or
              service updates only where you explicitly opt in, and activating
              non-essential cookies only after PECR consent.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-extrabold text-[#161616]">
            4. Data Retention &amp; Deletion
          </h2>
          <p className="mt-2">
            Booking and enquiry records are retained only as long as necessary to
            manage your vehicle appointment, comply with UK statutory accounting
            or warranty obligations, or respond to your query. Anonymised
            chatbot security audit logs are periodically purged on a rolling
            retention cycle.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-extrabold text-[#161616]">
            5. Your Rights Under UK GDPR
          </h2>
          <p className="mt-2">
            You have the right to request access to, rectification of, or
            erasure of your personal data, to restrict or object to processing, to
            withdraw marketing consent at any time, and to lodge a complaint with
            the UK Information Commissioner&apos;s Office (ICO) at{" "}
            <a
              href="https://ico.org.uk"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#004AA3] underline"
            >
              ico.org.uk
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
