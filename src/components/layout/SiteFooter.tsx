"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { formatWorkshopAddress } from "@/config/business";
import { GOV_UK_LINKS, OFFICIAL_GUIDANCE_NOTE } from "@/data/motGuidance";
import {
  useBusinessConfig,
  useCookieConsent,
} from "@/components/providers/AppProviders";

export function SiteFooter() {
  const config = useBusinessConfig();
  const { openModal } = useCookieConsent();
  const formattedAddress = formatWorkshopAddress(config);

  return (
    <footer className="bg-[#161616] text-slate-300 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand & Contact */}
          <div className="space-y-4">
            <Link
              href="/"
              className="inline-flex items-center gap-3 rounded-xl bg-white p-2 shadow-sm"
            >
              <div className="relative h-12 w-28">
                <Image
                  src="/images/brand/mot-central-logo.jpg"
                  alt="MOT Central & Repairs logo"
                  fill
                  sizes="112px"
                  className="object-contain"
                />
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Modern UK automotive servicing, mechanical diagnostics, repairs and
              transparent MOT guidance built around customer clarity.
            </p>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                <span>
                  {formattedAddress ??
                    "Workshop address pending owner confirmation"}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                {config.contact.phoneVerified && config.contact.phoneHref ? (
                  <a
                    href={config.contact.phoneHref}
                    className="hover:text-white underline-offset-4 hover:underline"
                  >
                    {config.contact.phoneDisplay}
                  </a>
                ) : (
                  <span className="text-slate-400">
                    Telephone pending owner confirmation
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#FD6210]" aria-hidden="true" />
                {config.contact.emailVerified && config.contact.emailDisplay ? (
                  <a
                    href={`mailto:${config.contact.emailDisplay}`}
                    className="hover:text-white underline-offset-4 hover:underline"
                  >
                    {config.contact.emailDisplay}
                  </a>
                ) : (
                  <Link
                    href="/contact"
                    className="text-slate-200 underline decoration-slate-600 underline-offset-4 hover:text-[#FD6210]"
                  >
                    Send online enquiry via Contact page
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Column 2: Services & Booking */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-white">
              Workshop Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/mot-testing" className="hover:text-white">
                  MOT Testing &amp; Guidance
                </Link>
              </li>
              <li>
                <Link href="/servicing" className="hover:text-white">
                  Vehicle Servicing (Interim, Full &amp; Major)
                </Link>
              </li>
              <li>
                <Link href="/repairs" className="hover:text-white">
                  Mechanical &amp; Diagnostic Repairs
                </Link>
              </li>
              <li>
                <Link href="/book" className="font-semibold text-[#FD6210] hover:underline">
                  7-Step Online Appointment Request
                </Link>
              </li>
              <li>
                <Link href="/why-choose-us" className="hover:text-white">
                  Why Choose MOT Central &amp; Repairs
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white">
                  About Our Approach
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Official UK MOT Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-white">
              Official UK MOT Resources
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href={GOV_UK_LINKS.gettingAnMot}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  GOV.UK: Getting an MOT
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={GOV_UK_LINKS.checkHistory}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  Check MOT History (GOV.UK)
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={GOV_UK_LINKS.motTestFees}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  Statutory MOT Test Fees
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={GOV_UK_LINKS.retests}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  MOT Retests &amp; Appeals
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={GOV_UK_LINKS.nidirectMot}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-white"
                >
                  Northern Ireland MOT (nidirect)
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white">
                  Searchable MOT &amp; Garage FAQs
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: UK Compliance, Legal & Operations */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-white">
              Privacy, Legal &amp; Compliance
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/privacy-policy" className="hover:text-white">
                  Privacy Policy (UK GDPR)
                </Link>
              </li>
              <li>
                <Link href="/cookie-policy" className="hover:text-white">
                  Cookie Policy (PECR)
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openModal}
                  suppressHydrationWarning
                  className="inline-flex items-center gap-1.5 text-left text-slate-300 hover:text-white"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#FD6210]" aria-hidden="true" />
                  Manage Cookie Preferences
                </button>
              </li>
              <li>
                <Link href="/terms-and-conditions" className="hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/booking-policy" className="hover:text-white">
                  Booking &amp; Cancellation Policy
                </Link>
              </li>
              <li>
                <Link href="/accessibility" className="hover:text-white">
                  Accessibility Statement (WCAG 2.2 AA)
                </Link>
              </li>
              <li className="pt-1">
                <Link
                  href="/admin/login"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Workshop Staff Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Company Disclosure & Regulatory Footer Box */}
        <div className="mt-12 rounded-2xl border border-white/10 bg-white/5 p-5 text-xs leading-relaxed text-slate-400">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="font-semibold text-slate-200">
                Legal &amp; Companies House Disclosure
              </p>
              {config.legalEntity.isVerified &&
              config.legalEntity.legalCompanyName ? (
                <p className="mt-1">
                  {config.legalEntity.legalCompanyName}
                  {config.legalEntity.companyRegistrationNumber
                    ? ` · Company No: ${config.legalEntity.companyRegistrationNumber}`
                    : ""}
                  {config.legalEntity.registeredOffice
                    ? ` · Registered Office: ${config.legalEntity.registeredOffice}`
                    : ""}
                  {config.legalEntity.vatNumber
                    ? ` · VAT No: ${config.legalEntity.vatNumber}`
                    : ""}
                </p>
              ) : (
                <p className="mt-1">
                  Trading Name: <strong>{config.tradingName}</strong>. Verified
                  registered company name, Companies House number, registered
                  office and VAT registration (if applicable) will be displayed
                  here once supplied by the business owner.
                </p>
              )}
            </div>
            <div>
              <p className="font-semibold text-slate-200">
                MOT Regulatory Information
              </p>
              <p className="mt-1">
                {OFFICIAL_GUIDANCE_NOTE} Only an authorised DVSA testing
                station (VTS) in Great Britain—or a DVA test centre in Northern
                Ireland—may carry out statutory MOT examinations.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {config.tradingName}. All rights
            reserved.
          </p>
          <p>
            Built with UK GDPR, PECR, WCAG 2.2 AA &amp; OWASP Top 10:2025
            engineering safeguards.
          </p>
        </div>
      </div>
    </footer>
  );
}
