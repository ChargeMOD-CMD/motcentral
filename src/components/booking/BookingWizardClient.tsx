"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  Info,
  Loader2,
  Search,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";
import type { ServiceRecord } from "@/lib/db";
import type { AvailabilityResult, VehicleLookupResult } from "@/lib/availability";
import {
  FUEL_TYPES,
  isValidUkPhone,
  isValidUkVrm,
  normalizeUkVrm,
} from "@/lib/validation";
import { useBusinessConfig } from "@/components/providers/AppProviders";

type ServiceType = "mot" | "servicing" | "repairs" | "other";

interface BookingResponse {
  referenceNumber: string;
  status: string;
  confirmationState: string;
  emailSent: boolean;
  emailConfigured: boolean;
  message: string;
  duplicatePrevented?: boolean;
  summary: {
    serviceType: string;
    serviceSubtype: string;
    vrm: string;
    vehicle: string;
    preferredDate: string;
    preferredTimeWindow: string;
  };
}

const STEP_LABELS = [
  "Service",
  "Vehicle",
  "Details",
  "Date & Time",
  "Your Info",
  "Review",
  "Confirmed",
];

function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function BookingWizardClient({
  services,
}: {
  services: ServiceRecord[];
}) {
  const config = useBusinessConfig();
  const searchParams = useSearchParams();

  const initialServiceParam = searchParams.get("service");
  const initialOptionParam = searchParams.get("option");
  const initialVrmParam = searchParams.get("vrm");

  const validInitialService: ServiceType =
    initialServiceParam === "mot" ||
    initialServiceParam === "servicing" ||
    initialServiceParam === "repairs" ||
    initialServiceParam === "other"
      ? initialServiceParam
      : "mot";

  const [step, setStep] = useState<number>(1);
  const [serviceType, setServiceType] =
    useState<ServiceType>(validInitialService);
  const [serviceSubtype, setServiceSubtype] = useState<string>(
    initialOptionParam || ""
  );

  // Step 2: Vehicle Info
  const [vrm, setVrm] = useState(
    initialVrmParam ? normalizeUkVrm(initialVrmParam) : ""
  );
  const [vehicleMake, setVehicleMake] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [fuelType, setFuelType] =
    useState<(typeof FUEL_TYPES)[number]>("Petrol");
  const [lookupResult, setLookupResult] = useState<VehicleLookupResult | null>(
    null
  );
  const [lookupLoading, setLookupLoading] = useState(false);

  // Step 3: Service Details
  const [mileage, setMileage] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");

  // Step 4: Date & Time
  const [preferredDate, setPreferredDate] = useState(getTomorrowIso);
  const [preferredTimeWindow, setPreferredTimeWindow] = useState(
    config.availability.preferredTimeWindows[0]?.label || "Morning Drop-Off"
  );
  const [availability, setAvailability] = useState<AvailabilityResult | null>(
    null
  );
  const [availabilityLoading, setAvailabilityLoading] = useState(false);

  // Step 5: Customer Info
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  // Step 6: Consent & Security
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false); // Unchecked by default
  const [website, setWebsite] = useState(""); // Honeypot
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );

  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<BookingResponse | null>(null);

  const subtypeOptions = useMemo(() => {
    if (serviceType === "other") {
      return [
        "Pre-Purchase Mechanical Inspection Enquiry",
        "Winter / Seasonal Safety Check",
        "General Workshop Consultation",
      ];
    }
    const matched = services
      .filter((s) => s.category === serviceType)
      .map((s) => s.title);
    if (serviceType === "mot") {
      return config.dvsa.isApprovedStation
        ? ["Class 4 MOT Test", ...matched]
        : [
            "Pre-MOT Safety Check & MOT Enquiry",
            "MOT Failure Rectification Support",
            ...matched,
          ];
    }
    return matched.length > 0 ? matched : ["General Enquiry"];
  }, [serviceType, services, config.dvsa.isApprovedStation]);

  // Keep selected subtype aligned with chosen service category
  useEffect(() => {
    if (!serviceSubtype || !subtypeOptions.includes(serviceSubtype)) {
      setServiceSubtype(subtypeOptions[0] || "General Enquiry");
    }
  }, [serviceType, subtypeOptions, serviceSubtype]);

  // Load adapter availability whenever date/service changes
  useEffect(() => {
    if (!preferredDate) return;
    let active = true;
    setAvailabilityLoading(true);
    fetch(
      `/api/availability?date=${encodeURIComponent(
        preferredDate
      )}&service=${encodeURIComponent(serviceType)}`
    )
      .then((r) => r.json())
      .then((data: AvailabilityResult) => {
        if (active) setAvailability(data);
      })
      .catch(() => {
        // Fallback safely to static config
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });
    return () => {
      active = false;
    };
  }, [preferredDate, serviceType]);

  const handleVehicleLookup = async () => {
    if (!isValidUkVrm(vrm)) {
      setStepError(
        "Enter a valid UK registration number (e.g. AB12 CDE) before checking."
      );
      return;
    }
    setStepError(null);
    setLookupLoading(true);
    try {
      const res = await fetch("/api/vehicle-lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vrm }),
      });
      const data = (await res.json()) as VehicleLookupResult;
      setLookupResult(data);
      if (data.found) {
        if (data.make) setVehicleMake(data.make);
        if (data.yearOfManufacture)
          setVehicleYear(String(data.yearOfManufacture));
      }
    } catch {
      setLookupResult({
        source: "manual_required",
        found: false,
        message: "Vehicle lookup could not be reached. Please enter details manually.",
      });
    } finally {
      setLookupLoading(false);
    }
  };

  const validateCurrentStep = (): boolean => {
    setStepError(null);
    if (step === 1) {
      if (!serviceType) {
        setStepError("Please choose a service category to proceed.");
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (!isValidUkVrm(vrm)) {
        setStepError(
          "Enter a valid UK registration number (e.g. AB12 CDE or A123 BCD)."
        );
        return false;
      }
      if (!vehicleMake.trim() || !vehicleModel.trim()) {
        setStepError("Please enter both your vehicle make and model.");
        return false;
      }
      const yr = Number(vehicleYear);
      const maxYear = new Date().getFullYear() + 1;
      if (!Number.isInteger(yr) || yr < 1950 || yr > maxYear) {
        setStepError(`Enter a valid manufacture year between 1950 and ${maxYear}.`);
        return false;
      }
      return true;
    }
    if (step === 3) {
      if (serviceType === "repairs" && issueDescription.trim().length < 5) {
        setStepError(
          "For repair requests, please briefly describe the issue or symptoms."
        );
        return false;
      }
      return true;
    }
    if (step === 4) {
      if (!preferredDate || preferredDate < getTodayIso()) {
        setStepError("Select a preferred appointment date from today onwards.");
        return false;
      }
      if (!preferredTimeWindow) {
        setStepError("Choose a preferred time window.");
        return false;
      }
      return true;
    }
    if (step === 5) {
      if (customerName.trim().length < 2) {
        setStepError("Enter your full name.");
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
        setStepError("Enter a valid email address.");
        return false;
      }
      if (!isValidUkPhone(customerPhone)) {
        setStepError(
          "Enter a valid UK telephone or mobile number (e.g. 07700 900123)."
        );
        return false;
      }
      return true;
    }
    if (step === 6) {
      if (!privacyAccepted) {
        setStepError(
          "Please tick the required privacy notice acknowledgement before submitting."
        );
        return false;
      }
      return true;
    }
    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((s) => Math.min(6, s + 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCurrentStep()) return;

    setSubmitting(true);
    setStepError(null);

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType,
          serviceSubtype,
          vrm: normalizeUkVrm(vrm),
          vehicleMake,
          vehicleModel,
          vehicleYear: Number(vehicleYear),
          fuelType,
          mileage,
          issueDescription,
          additionalNotes,
          preferredDate,
          preferredTimeWindow,
          customerName,
          customerEmail,
          customerPhone,
          customerNotes,
          privacyAccepted,
          marketingOptIn,
          idempotencyKey,
          website,
        }),
      });

      const data = (await res.json()) as BookingResponse & { error?: string };
      if (!res.ok) {
        setStepError(
          data.error || "Please verify your details and try submitting again."
        );
        return;
      }

      setResult(data);
      setStep(7);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setStepError(
        "Unable to submit your appointment request right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const downloadIcsReminder = () => {
    if (!result) return;
    const dateCompact = preferredDate.replace(/-/g, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MOT Central & Repairs//Booking Request//EN",
      "BEGIN:VEVENT",
      `UID:${result.referenceNumber}@motcentral`,
      `DTSTART;VALUE=DATE:${dateCompact}`,
      `SUMMARY:${config.tradingName} Request (${result.referenceNumber})`,
      `DESCRIPTION:Status: Pending Confirmation\\nService: ${serviceSubtype}\\nVehicle: ${normalizeUkVrm(
        vrm
      )}\\nWindow: ${preferredTimeWindow}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.referenceNumber}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-4xl">
      {/* 7-Step Progress Indicator */}
      <nav aria-label="Booking progress" className="mb-8">
        <ol className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const isCurrent = step === num;
            const isComplete = step > num;
            return (
              <li key={label} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold transition sm:h-9 sm:w-9 ${
                    isCurrent
                      ? "bg-[#FD6210] text-white ring-4 ring-[#FD6210]/20"
                      : isComplete
                        ? "bg-[#004AA3] text-white"
                        : "border border-slate-300 bg-white text-slate-400"
                  }`}
                >
                  {isComplete ? "✓" : num}
                </div>
                <span
                  className={`mt-1.5 hidden text-[11px] font-bold sm:block ${
                    isCurrent
                      ? "text-[#161616]"
                      : isComplete
                        ? "text-[#004AA3]"
                        : "text-slate-400"
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main Step Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        {stepError && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{stepError}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* STEP 1: SELECT A SERVICE */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#004AA3]">
                  Step 1 of 7
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#161616]">
                  Select a Service
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Choose the primary automotive service you would like to
                  request.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  {
                    id: "mot" as const,
                    title: config.dvsa.isApprovedStation
                      ? "MOT Test"
                      : "MOT Enquiry & Pre-MOT Check",
                    desc: config.dvsa.isApprovedStation
                      ? "Request a statutory MOT inspection for your vehicle."
                      : "Pre-MOT safety check or MOT appointment enquiry (pending DVSA station verification).",
                    icon: ShieldCheck,
                  },
                  {
                    id: "servicing" as const,
                    title: "Vehicle Servicing",
                    desc: "Interim, Full, Major, Manufacturer-Specific or EV/Hybrid servicing.",
                    icon: Wrench,
                  },
                  {
                    id: "repairs" as const,
                    title: "Vehicle Repairs",
                    desc: "Brakes, tyres, suspension, diagnostics, batteries, electrical & exhausts.",
                    icon: Car,
                  },
                  {
                    id: "other" as const,
                    title: "Other Enquiry",
                    desc: "Seasonal safety checks, pre-purchase inspections or general advice.",
                    icon: ClipboardCheck,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = serviceType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setServiceType(opt.id)}
                      suppressHydrationWarning
                      className={`flex flex-col items-start rounded-2xl border-2 p-5 text-left transition ${
                        active
                          ? "border-[#FD6210] bg-[#FD6210]/5 shadow-xs"
                          : "border-slate-200 bg-white hover:border-[#004AA3]/50"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                          active
                            ? "bg-[#FD6210] text-white"
                            : "bg-[#F5F7FA] text-[#004AA3]"
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="mt-4 text-base font-extrabold text-[#161616]">
                        {opt.title}
                      </span>
                      <span className="mt-1 text-xs leading-relaxed text-slate-600">
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 2: VEHICLE INFORMATION */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#004AA3]">
                  Step 2 of 7
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#161616]">
                  Vehicle Information
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Enter your UK registration number and confirm your vehicle
                  details accurately.
                </p>
              </div>

              <div>
                <label
                  htmlFor="book-vrm"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  UK Vehicle Registration Number *
                </label>
                <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                  <div className="flex flex-1 overflow-hidden rounded-xl border-2 border-[#161616]">
                    <div className="flex w-10 shrink-0 items-center justify-center bg-[#004AA3] text-xs font-extrabold text-white">
                      UK
                    </div>
                    <input
                      id="book-vrm"
                      type="text"
                      maxLength={10}
                      value={vrm}
                      onChange={(e) => setVrm(e.target.value.toUpperCase())}
                      placeholder="AB12 CDE"
                      className="uk-plate-input w-full px-4 py-3 text-lg focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleVehicleLookup}
                    disabled={lookupLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-xs font-bold text-[#161616] transition hover:border-[#004AA3] hover:text-[#004AA3] disabled:opacity-60"
                  >
                    {lookupLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>
                      {config.integrations.dvlaVehicleLookupEnabled
                        ? "Lookup Vehicle"
                        : "Check VRM Format"}
                    </span>
                  </button>
                </div>
                {lookupResult && (
                  <p className="mt-2 flex items-start gap-2 text-xs text-slate-600">
                    <Info
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#004AA3]"
                      aria-hidden="true"
                    />
                    <span>{lookupResult.message}</span>
                  </p>
                )}
                {!lookupResult && !config.integrations.dvlaVehicleLookupEnabled && (
                  <p className="mt-2 text-[11px] text-slate-500">
                    Automatic DVLA vehicle lookup is not enabled on this
                    environment—we validate your UK plate format and ask you to
                    enter your make, model, year, and fuel type directly.
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="book-make"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Vehicle Make *
                  </label>
                  <input
                    id="book-make"
                    type="text"
                    placeholder="e.g. Volkswagen, Ford, BMW"
                    value={vehicleMake}
                    onChange={(e) => setVehicleMake(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-model"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Vehicle Model *
                  </label>
                  <input
                    id="book-model"
                    type="text"
                    placeholder="e.g. Golf, Focus, 320d"
                    value={vehicleModel}
                    onChange={(e) => setVehicleModel(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-year"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Year of Manufacture *
                  </label>
                  <input
                    id="book-year"
                    type="number"
                    min={1950}
                    max={new Date().getFullYear() + 1}
                    placeholder="e.g. 2020"
                    value={vehicleYear}
                    onChange={(e) => setVehicleYear(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-fuel"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Fuel Type *
                  </label>
                  <select
                    id="book-fuel"
                    value={fuelType}
                    onChange={(e) =>
                      setFuelType(e.target.value as (typeof FUEL_TYPES)[number])
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm font-medium text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  >
                    {FUEL_TYPES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: SERVICE DETAILS */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#004AA3]">
                  Step 3 of 7
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#161616]">
                  Service Details
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Specify the option you need and any helpful context for our
                  technicians.
                </p>
              </div>

              <div>
                <label
                  htmlFor="book-subtype"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Specific Service Option *
                </label>
                <select
                  id="book-subtype"
                  value={serviceSubtype}
                  onChange={(e) => setServiceSubtype(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm font-semibold text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                >
                  {subtypeOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="book-issue"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  {serviceType === "repairs"
                    ? "Describe the Issue or Symptoms *"
                    : "Symptoms, Warning Lights or MOT Expiry Date (Optional)"}
                </label>
                <textarea
                  id="book-issue"
                  rows={4}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder={
                    serviceType === "repairs"
                      ? "e.g. Grinding noise from front-left brake under braking, or engine warning light on since Tuesday..."
                      : "e.g. Current MOT expires 28 May; requesting Pre-MOT safety check and Full Service..."
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="book-mileage"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Approximate Mileage (Optional)
                  </label>
                  <input
                    id="book-mileage"
                    type="text"
                    maxLength={12}
                    placeholder="e.g. 54,200"
                    value={mileage}
                    onChange={(e) => setMileage(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-notes"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Additional Information (Optional)
                  </label>
                  <input
                    id="book-notes"
                    type="text"
                    placeholder="e.g. Locking wheel nut key in glovebox"
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 4: DATE AND TIME */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#004AA3]">
                  Step 4 of 7
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#161616]">
                  Preferred Appointment Date &amp; Time
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Choose your preferred drop-off date and window.
                </p>
              </div>

              <div className="rounded-2xl border border-[#004AA3]/25 bg-[#004AA3]/5 p-4 text-xs leading-relaxed text-[#161616]">
                <div className="flex items-start gap-2.5">
                  <Calendar
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#004AA3]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-bold text-[#004AA3]">
                      Preferred Appointment Request Notice
                    </p>
                    <p className="mt-0.5 text-slate-700">
                      {availability?.notice ||
                        "Live workshop calendar slots are not connected yet. Selecting a date and window creates a preferred appointment request pending confirmation from our workshop team."}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="book-date"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Preferred Date *
                </label>
                <input
                  id="book-date"
                  type="date"
                  min={getTodayIso()}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="mt-1.5 w-full max-w-xs rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm font-semibold text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Preferred Time Window *{" "}
                  {availabilityLoading && (
                    <span className="ml-2 font-normal text-slate-400">
                      Refreshing adapter...
                    </span>
                  )}
                </p>
                <div className="mt-2 grid gap-3 sm:grid-cols-3">
                  {(
                    availability?.timeWindows ||
                    config.availability.preferredTimeWindows
                  ).map((win) => {
                    const active = preferredTimeWindow === win.label;
                    return (
                      <button
                        key={win.id}
                        type="button"
                        onClick={() => setPreferredTimeWindow(win.label)}
                        className={`rounded-2xl border-2 p-4 text-left transition ${
                          active
                            ? "border-[#FD6210] bg-[#FD6210]/5"
                            : "border-slate-200 bg-white hover:border-[#004AA3]/50"
                        }`}
                      >
                        <p className="text-sm font-extrabold text-[#161616]">
                          {win.label}
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          {win.windowText}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 5: CUSTOMER INFORMATION */}
          {step === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#004AA3]">
                  Step 5 of 7
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#161616]">
                  Your Contact Information
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  We use these details strictly to confirm your appointment
                  request and discuss workshop estimates.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="book-cust-name"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Full Name *
                  </label>
                  <input
                    id="book-cust-name"
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Alex Taylor"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-cust-email"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Email Address *
                  </label>
                  <input
                    id="book-cust-email"
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="alex@example.co.uk"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="book-cust-phone"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    UK Telephone Number *
                  </label>
                  <input
                    id="book-cust-phone"
                    type="tel"
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="07700 900123"
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="book-cust-notes"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                  >
                    Optional Customer Notes
                  </label>
                  <textarea
                    id="book-cust-notes"
                    rows={3}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Preferred contact time or accessibility requirements..."
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-4 py-3 text-sm text-[#161616] focus:border-[#004AA3] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 6: REVIEW AND SUBMIT */}
          {step === 6 && (
            <motion.form
              key="step6"
              onSubmit={handleSubmitBooking}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <span className="font-mono-tech text-xs font-bold uppercase tracking-widest text-[#004AA3]">
                  Step 6 of 7
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-[#161616]">
                  Review &amp; Submit Appointment Request
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Check every detail below before submitting. You can jump back
                  to edit any section.
                </p>
              </div>

              {/* Hidden bot honeypot */}
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Service Requested
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#004AA3] hover:underline"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" /> Edit
                    </button>
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-[#161616]">
                    {serviceSubtype}
                  </p>
                  {issueDescription && (
                    <p className="mt-1 text-xs text-slate-600">
                      {issueDescription}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Vehicle Details
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#004AA3] hover:underline"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" /> Edit
                    </button>
                  </div>
                  <p className="mt-2 font-mono-tech text-sm font-extrabold text-[#161616]">
                    {normalizeUkVrm(vrm)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-700">
                    {vehicleYear} {vehicleMake} {vehicleModel} · {fuelType}
                    {mileage ? ` · ${mileage} mi` : ""}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Preferred Date &amp; Window
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#004AA3] hover:underline"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" /> Edit
                    </button>
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-[#161616]">
                    {preferredDate}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-700">
                    {preferredTimeWindow} (Request — awaiting confirmation)
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Customer Contact
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#004AA3] hover:underline"
                    >
                      <Edit3 className="h-3 w-3" aria-hidden="true" /> Edit
                    </button>
                  </div>
                  <p className="mt-2 text-sm font-extrabold text-[#161616]">
                    {customerName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-700">
                    {customerEmail} · {customerPhone}
                  </p>
                </div>
              </div>

              {/* Privacy & Separate Optional Marketing Consent */}
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#161616]">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#004AA3]"
                  />
                  <span>
                    <strong>Required:</strong> I acknowledge that my personal
                    and vehicle details are collected to process this appointment
                    request in line with the{" "}
                    <Link
                      href="/privacy-policy"
                      className="font-bold text-[#004AA3] underline"
                    >
                      Privacy Policy
                    </Link>{" "}
                    and{" "}
                    <Link
                      href="/booking-policy"
                      className="font-bold text-[#004AA3] underline"
                    >
                      Booking Policy
                    </Link>
                    . No payment card details are collected here.
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
                  <input
                    type="checkbox"
                    checked={marketingOptIn}
                    onChange={(e) => setMarketingOptIn(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#004AA3]"
                  />
                  <span>
                    <strong>Optional Marketing Permission:</strong> I agree to
                    receive annual MOT reminders and workshop service updates
                    (unchecked by default; optional and revocable any time).
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(5)}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3.5 text-xs font-bold text-[#161616] hover:bg-slate-50"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-7 py-4 text-sm font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#e55306] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Submit Appointment Request</span>
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          )}

          {/* STEP 7: SUCCESS PAGE */}
          {step === 7 && result && (
            <motion.div
              key="step7"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              role="status"
              className="space-y-6"
            >
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                </div>
                <div>
                  <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-800">
                    Status: {result.status}
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold text-[#161616] sm:text-3xl">
                    Thank you. Your appointment request has been received.
                  </h2>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-[#F5F7FA] p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Unique Booking Reference
                </p>
                <p className="mt-1 font-mono-tech text-2xl font-extrabold text-[#004AA3]">
                  {result.referenceNumber}
                </p>

                <dl className="mt-5 grid gap-4 border-t border-slate-200 pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-bold text-slate-500">Service</dt>
                    <dd className="mt-0.5 font-semibold text-[#161616]">
                      {result.summary.serviceSubtype}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-slate-500">Vehicle</dt>
                    <dd className="mt-0.5 font-semibold text-[#161616]">
                      {result.summary.vrm} — {result.summary.vehicle}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-slate-500">
                      Preferred Date &amp; Window
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[#161616]">
                      {result.summary.preferredDate} (
                      {result.summary.preferredTimeWindow})
                    </dd>
                  </div>
                  <div>
                    <dt className="font-bold text-slate-500">
                      Confirmation Status
                    </dt>
                    <dd className="mt-0.5 font-semibold text-amber-700">
                      Pending workshop confirmation (preferred request)
                    </dd>
                  </div>
                </dl>

                <p className="mt-4 text-xs text-slate-600">
                  {result.emailSent
                    ? "A confirmation summary has been sent to your email address."
                    : "Email dispatch is not configured in this environment yet; please keep a note of your reference number above."}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={downloadIcsReminder}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-[#161616] hover:border-[#004AA3]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Save Calendar Reminder (.ics)</span>
                </button>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#004AA3] px-5 py-3 text-xs font-bold text-white hover:bg-[#00357a]"
                >
                  <span>Return to Homepage</span>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Step Navigation (Steps 1 to 5) */}
        {step >= 1 && step <= 5 && (
          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepError(null);
                  setStep((s) => s - 1);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 text-xs font-bold text-[#161616] transition hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
            ) : (
              <span className="text-xs text-slate-500">
                No payment details required
              </span>
            )}

            <button
              type="button"
              onClick={handleNext}
              suppressHydrationWarning
              className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-6 py-3.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#e55306]"
            >
              <span>Continue to {STEP_LABELS[step]}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
