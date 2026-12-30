"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";

interface FieldErrors {
  fullName?: string[];
  email?: string[];
  phone?: string[];
  vrm?: string[];
  subject?: string[];
  message?: string[];
  privacyAccepted?: string[];
}

export function ContactFormClient() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [vrm, setVrm] = useState("");
  const [subject, setSubject] = useState("General Workshop Enquiry");
  const [message, setMessage] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [website, setWebsite] = useState(""); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [successRef, setSuccessRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setServerError(null);
    setFieldErrors({});

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          vrm,
          subject,
          message,
          privacyAccepted,
          marketingOptIn,
          website,
        }),
      });

      const data = (await res.json()) as {
        referenceNumber?: string;
        error?: string;
        fieldErrors?: FieldErrors;
      };

      if (!res.ok) {
        setServerError(data.error || "Please check your form details.");
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        return;
      }

      setSuccessRef(data.referenceNumber || "ENQ-RECEIVED");
    } catch {
      setServerError("Network error submitting enquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (successRef) {
    return (
      <div
        role="status"
        className="rounded-3xl border border-emerald-200 bg-emerald-50 p-8"
      >
        <CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
        <h2 className="mt-4 text-2xl font-extrabold text-[#161616]">
          Enquiry Received
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          Thank you. Your message has been logged securely for our workshop team.
        </p>
        <div className="mt-4 inline-block rounded-xl border border-emerald-300 bg-white px-4 py-2 font-mono-tech text-sm font-bold text-[#161616]">
          Reference: {successRef}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setSuccessRef(null);
              setMessage("");
              setPrivacyAccepted(false);
            }}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-[#161616] hover:bg-slate-50"
          >
            Send Another Enquiry
          </button>
          <Link
            href="/book"
            className="rounded-xl bg-[#FD6210] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#e55306]"
          >
            Go to 7-Step Booking
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 space-y-5"
    >
      <div>
        <h2 className="text-xl font-extrabold text-[#161616]">
          Send a Workshop Enquiry
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Need advice before booking? Share your vehicle registration and question
          below.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
        >
          {serverError}
        </div>
      )}

      {/* Hidden Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          suppressHydrationWarning
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600"
          >
            Full Name *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            suppressHydrationWarning
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
          />
          {fieldErrors.fullName?.[0] && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600"
          >
            Email Address *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            suppressHydrationWarning
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
          />
          {fieldErrors.email?.[0] && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.email[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-phone"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600"
          >
            UK Telephone (Optional)
          </label>
          <input
            id="contact-phone"
            type="tel"
            placeholder="e.g. 07700 900123"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            suppressHydrationWarning
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
          />
          {fieldErrors.phone?.[0] && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.phone[0]}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-vrm"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600"
          >
            Vehicle Registration (Optional)
          </label>
          <input
            id="contact-vrm"
            type="text"
            placeholder="AB12 CDE"
            maxLength={10}
            value={vrm}
            onChange={(e) => setVrm(e.target.value.toUpperCase())}
            suppressHydrationWarning
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 font-mono-tech text-sm uppercase text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
          />
          {fieldErrors.vrm?.[0] && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.vrm[0]}</p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="block text-xs font-bold uppercase tracking-wider text-slate-600"
        >
          Enquiry Subject *
        </label>
        <select
          id="contact-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          suppressHydrationWarning
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm font-medium text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
        >
          <option value="General Workshop Enquiry">General Workshop Enquiry</option>
          <option value="MOT Question or Pre-MOT Enquiry">
            MOT Question or Pre-MOT Enquiry
          </option>
          <option value="Vehicle Servicing Quotation">
            Vehicle Servicing Quotation
          </option>
          <option value="Repair or Diagnostic Estimate">
            Repair or Diagnostic Estimate
          </option>
          <option value="Existing Booking Request Change">
            Existing Booking Request Change
          </option>
          <option value="Data Privacy / GDPR Request">
            Data Privacy / GDPR Request
          </option>
        </select>
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-xs font-bold uppercase tracking-wider text-slate-600"
        >
          Your Message *
        </label>
        <textarea
          id="contact-message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your vehicle query, warning light, or preferred contact method..."
          suppressHydrationWarning
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
        />
        {fieldErrors.message?.[0] && (
          <p className="mt-1 text-xs text-red-600">{fieldErrors.message[0]}</p>
        )}
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4">
        <label className="flex cursor-pointer items-start gap-3 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={privacyAccepted}
            onChange={(e) => setPrivacyAccepted(e.target.checked)}
            suppressHydrationWarning
            className="mt-0.5 h-4 w-4 accent-[#004AA3]"
          />
          <span>
            I acknowledge that my contact details will be used solely to respond
            to this enquiry in accordance with the{" "}
            <Link
              href="/privacy-policy"
              className="font-bold text-[#004AA3] underline"
            >
              Privacy Policy
            </Link>
            . *
          </span>
        </label>
        {fieldErrors.privacyAccepted?.[0] && (
          <p className="text-xs font-semibold text-red-600">
            {fieldErrors.privacyAccepted[0]}
          </p>
        )}

        <label className="flex cursor-pointer items-start gap-3 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            suppressHydrationWarning
            className="mt-0.5 h-4 w-4 accent-[#004AA3]"
          />
          <span>
            Optional: I would like to receive occasional MOT reminders or
            workshop updates (unchecked by default; withdraw consent any time).
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting}
        suppressHydrationWarning
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FD6210] px-6 py-4 text-sm font-extrabold uppercase tracking-wider text-white transition hover:bg-[#e55306] disabled:opacity-60"
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Sending Enquiry...</span>
          </>
        ) : (
          <>
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Submit Enquiry</span>
          </>
        )}
      </button>
    </form>
  );
}
