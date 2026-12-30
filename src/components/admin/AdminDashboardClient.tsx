"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  CalendarCheck,
  Download,
  HelpCircle,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Settings,
  ShieldAlert,
  Trash2,
  Wrench,
} from "lucide-react";
import type { BusinessConfig } from "@/config/business";
import type {
  BookingRecord,
  ContactEnquiryRecord,
  FaqRecord,
  KnowledgeEntryRecord,
  SecurityEventRecord,
  ServiceRecord,
} from "@/lib/db";
import { BOOKING_STATUSES } from "@/lib/validation";

type TabId =
  | "bookings"
  | "contacts"
  | "services"
  | "faqs"
  | "knowledge"
  | "settings";

export function AdminDashboardClient({
  adminName,
  adminEmail,
  initialConfig,
}: {
  adminName: string;
  adminEmail: string;
  initialConfig: BusinessConfig;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("bookings");
  const [banner, setBanner] = useState<string | null>(null);

  // Data slices
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQ, setSearchQ] = useState("");

  const [contacts, setContacts] = useState<ContactEnquiryRecord[]>([]);
  const [services, setServices] = useState<ServiceRecord[]>([]);
  const [faqs, setFaqs] = useState<FaqRecord[]>([]);
  const [knowledge, setKnowledge] = useState<KnowledgeEntryRecord[]>([]);
  const [config, setConfig] = useState<BusinessConfig>(initialConfig);
  const [securityEvents, setSecurityEvents] = useState<SecurityEventRecord[]>(
    []
  );

  // Quick add FAQ form
  const [newFaqCat, setNewFaqCat] = useState("MOT Bookings");
  const [newFaqQ, setNewFaqQ] = useState("");
  const [newFaqA, setNewFaqA] = useState("");

  // Quick add Knowledge form
  const [newKbTitle, setNewKbTitle] = useState("");
  const [newKbCat, setNewKbCat] = useState("business");
  const [newKbContent, setNewKbContent] = useState("");

  const loadTab = useCallback(
    async (target: TabId) => {
      try {
        if (target === "bookings") {
          const qs = new URLSearchParams();
          if (statusFilter !== "ALL") qs.set("status", statusFilter);
          if (searchQ.trim()) qs.set("q", searchQ.trim());
          const r = await fetch(`/api/admin/bookings?${qs.toString()}`);
          if (r.status === 401) {
            router.push("/admin/login");
            return;
          }
          const d = (await r.json()) as { bookings?: BookingRecord[] };
          setBookings(d.bookings ?? []);
        } else if (target === "contacts") {
          const r = await fetch("/api/admin/contacts");
          const d = (await r.json()) as { contacts?: ContactEnquiryRecord[] };
          setContacts(d.contacts ?? []);
        } else if (target === "services") {
          const r = await fetch("/api/admin/services");
          const d = (await r.json()) as { services?: ServiceRecord[] };
          setServices(d.services ?? []);
        } else if (target === "faqs") {
          const r = await fetch("/api/admin/faqs");
          const d = (await r.json()) as { faqs?: FaqRecord[] };
          setFaqs(d.faqs ?? []);
        } else if (target === "knowledge") {
          const r = await fetch("/api/admin/knowledge");
          const d = (await r.json()) as { entries?: KnowledgeEntryRecord[] };
          setKnowledge(d.entries ?? []);
        } else if (target === "settings") {
          const r = await fetch("/api/admin/settings");
          const d = (await r.json()) as {
            config?: BusinessConfig;
            securityEvents?: SecurityEventRecord[];
          };
          if (d.config) setConfig(d.config);
          setSecurityEvents(d.securityEvents ?? []);
        }
      } catch {
        setBanner("Failed to refresh dashboard data.");
      }
    },
    [router, searchQ, statusFilter]
  );

  useEffect(() => {
    void loadTab(tab);
  }, [tab, loadTab]);

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const updateBookingStatus = async (id: number, status: string) => {
    const r = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (r.ok) {
      setBanner(`Booking #${id} status updated to "${status}".`);
      void loadTab("bookings");
    }
  };

  const updateContactStatus = async (id: number, status: string) => {
    const r = await fetch(`/api/admin/contacts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (r.ok) {
      setBanner(`Enquiry #${id} marked "${status}".`);
      void loadTab("contacts");
    }
  };

  const toggleService = async (svc: ServiceRecord) => {
    const r = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: svc.id, enabled: svc.enabled !== 1 }),
    });
    if (r.ok) {
      setBanner(`Updated "${svc.title}".`);
      void loadTab("services");
    }
  };

  const updateServicePrice = async (id: number, priceDisplay: string) => {
    const r = await fetch("/api/admin/services", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, priceDisplay }),
    });
    if (r.ok) {
      setBanner("Service pricing text updated.");
      void loadTab("services");
    }
  };

  const addFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/admin/faqs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: newFaqCat,
        question: newFaqQ,
        answer: newFaqA,
      }),
    });
    if (r.ok) {
      setNewFaqQ("");
      setNewFaqA("");
      setBanner("FAQ added and published.");
      void loadTab("faqs");
    }
  };

  const deleteFaq = async (id: number) => {
    const r = await fetch(`/api/admin/faqs?id=${id}`, { method: "DELETE" });
    if (r.ok) {
      setBanner("FAQ removed.");
      void loadTab("faqs");
    }
  };

  const addKnowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/admin/knowledge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newKbTitle,
        category: newKbCat,
        content: newKbContent,
        sourceType: "business_verified",
      }),
    });
    if (r.ok) {
      setNewKbTitle("");
      setNewKbContent("");
      setBanner("Chatbot knowledge entry added.");
      void loadTab("knowledge");
    }
  };

  const toggleKnowledge = async (k: KnowledgeEntryRecord) => {
    const r = await fetch("/api/admin/knowledge", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: k.id, enabled: k.enabled !== 1 }),
    });
    if (r.ok) void loadTab("knowledge");
  };

  const deleteKnowledge = async (id: number) => {
    const r = await fetch(`/api/admin/knowledge?id=${id}`, { method: "DELETE" });
    if (r.ok) void loadTab("knowledge");
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jurisdiction: config.jurisdiction,
        phoneDisplay: config.contact.phoneDisplay,
        phoneVerified: config.contact.phoneVerified,
        emailDisplay: config.contact.emailDisplay,
        emailVerified: config.contact.emailVerified,
        workshopAddressLine1: config.contact.workshopAddressLine1,
        city: config.contact.city,
        postcode: config.contact.postcode,
        addressVerified: config.contact.addressVerified,
        legalCompanyName: config.legalEntity.legalCompanyName,
        companyRegistrationNumber: config.legalEntity.companyRegistrationNumber,
        registeredOffice: config.legalEntity.registeredOffice,
        legalEntityVerified: config.legalEntity.isVerified,
        dvsaApprovedStation: config.dvsa.isApprovedStation,
        vtsNumber: config.dvsa.vtsNumber,
        motOwnerPriceClass4: config.dvsa.motOwnerPriceClass4,
        openingHoursVerified: config.openingHours.isVerified,
        openingHoursSchedule: config.openingHours.schedule,
      }),
    });
    if (r.ok) {
      setBanner("Business configuration saved and published safely.");
      void loadTab("settings");
    } else {
      setBanner("Could not update settings — check input formats.");
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] pb-20">
      {/* Top Bar */}
      <div className="bg-[#161616] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-[#FD6210]">
              Workshop Operations Portal
            </p>
            <h1 className="mt-1 text-2xl font-extrabold">
              {config.tradingName} — Admin Dashboard
            </h1>
            <p className="text-xs text-slate-400">
              Signed in as {adminName} ({adminEmail})
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadTab(tab)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3.5 py-2 text-xs font-bold hover:bg-white/10"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600/90 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-1 px-4 py-3 sm:px-6 lg:px-8">
          {(
            [
              { id: "bookings", label: "Bookings", icon: CalendarCheck },
              { id: "contacts", label: "Enquiries", icon: Mail },
              { id: "services", label: "Services & Prices", icon: Wrench },
              { id: "faqs", label: "FAQs", icon: HelpCircle },
              { id: "knowledge", label: "Chatbot KB", icon: Bot },
              { id: "settings", label: "Settings & Security", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  active
                    ? "bg-[#004AA3] text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-[#161616]"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        {banner && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between rounded-xl border border-[#004AA3]/30 bg-white px-4 py-3 text-xs font-semibold text-[#004AA3] shadow-xs"
          >
            <span>{banner}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-slate-400 hover:text-[#161616]"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {tab === "bookings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="search"
                  placeholder="Search ref, VRM, name..."
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3.5 py-2 text-xs focus:border-[#004AA3] focus:bg-white focus:outline-none"
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs font-semibold"
                >
                  <option value="ALL">All Statuses</option>
                  {BOOKING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <a
                href="/api/admin/bookings/export"
                className="inline-flex items-center gap-2 rounded-xl bg-[#161616] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#004AA3]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export CSV (Sanitised)</span>
              </a>
            </div>

            {bookings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No appointment requests match this filter yet.
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tech rounded-md bg-[#004AA3]/10 px-2.5 py-1 text-xs font-extrabold text-[#004AA3]">
                            {b.reference_number}
                          </span>
                          <span className="font-mono-tech rounded-md bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-[#161616]">
                            {b.vrm}
                          </span>
                          <span className="text-xs text-slate-500">
                            Submitted: {new Date(b.created_at).toLocaleString("en-GB")}
                          </span>
                        </div>
                        <h3 className="mt-2 text-base font-extrabold text-[#161616]">
                          {b.service_subtype} — {b.vehicle_year} {b.vehicle_make}{" "}
                          {b.vehicle_model} ({b.fuel_type})
                        </h3>
                        <p className="mt-1 text-xs text-slate-600">
                          Preferred: <strong>{b.preferred_date}</strong> ({b.preferred_time_window}) ·{" "}
                          Customer: <strong>{b.customer_name}</strong> ·{" "}
                          {b.customer_email} · {b.customer_phone}
                        </p>
                        {b.issue_description && (
                          <p className="mt-2 rounded-lg bg-[#F5F7FA] p-2.5 text-xs text-slate-700">
                            Issue/Notes: {b.issue_description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`status-${b.id}`}
                          className="sr-only"
                        >
                          Booking status
                        </label>
                        <select
                          id={`status-${b.id}`}
                          value={b.status}
                          onChange={(e) =>
                            void updateBookingStatus(b.id, e.target.value)
                          }
                          className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs font-bold text-[#161616]"
                        >
                          {BOOKING_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTACTS TAB */}
        {tab === "contacts" && (
          <div className="space-y-3">
            {contacts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                No contact enquiries received yet.
              </div>
            ) : (
              contacts.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="font-mono-tech text-xs font-bold text-[#004AA3]">
                        {c.reference_number}
                      </span>
                      <h3 className="mt-1 text-base font-extrabold text-[#161616]">
                        {c.subject}
                      </h3>
                      <p className="text-xs text-slate-600">
                        From: <strong>{c.full_name}</strong> ({c.email}
                        {c.phone ? ` · ${c.phone}` : ""})
                        {c.vrm ? ` · Reg: ${c.vrm}` : ""}
                      </p>
                      <p className="mt-2 rounded-lg bg-[#F5F7FA] p-3 text-xs text-slate-700">
                        {c.message}
                      </p>
                    </div>
                    <select
                      value={c.status}
                      onChange={(e) =>
                        void updateContactStatus(c.id, e.target.value)
                      }
                      className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs font-bold"
                    >
                      <option value="New">New</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Responded">Responded</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* SERVICES TAB */}
        {tab === "services" && (
          <div className="space-y-3">
            {services.map((s) => (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 md:flex-row md:items-center"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-600">
                      {s.category}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#161616]">
                      {s.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {s.short_description}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    defaultValue={s.price_display}
                    onBlur={(e) => {
                      if (e.target.value !== s.price_display) {
                        void updateServicePrice(s.id, e.target.value);
                      }
                    }}
                    className="w-60 rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                    aria-label={`Price label for ${s.title}`}
                  />
                  <button
                    type="button"
                    onClick={() => void toggleService(s)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold ${
                      s.enabled === 1
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {s.enabled === 1 ? "Enabled" : "Disabled"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* FAQS TAB */}
        {tab === "faqs" && (
          <div className="space-y-6">
            <form
              onSubmit={addFaq}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-base font-extrabold text-[#161616]">
                Add New FAQ
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={newFaqCat}
                  onChange={(e) => setNewFaqCat(e.target.value)}
                  placeholder="Category (e.g. MOT Bookings)"
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newFaqQ}
                  onChange={(e) => setNewFaqQ(e.target.value)}
                  placeholder="Question"
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3.5 py-2.5 text-xs"
                />
              </div>
              <textarea
                rows={3}
                required
                value={newFaqA}
                onChange={(e) => setNewFaqA(e.target.value)}
                placeholder="Verified factual answer..."
                className="w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FD6210] px-5 py-2.5 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add FAQ
              </button>
            </form>

            <div className="space-y-3">
              {faqs.map((f) => (
                <div
                  key={f.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#004AA3]">
                      {f.category}
                    </span>
                    <h3 className="text-sm font-bold text-[#161616]">
                      {f.question}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">{f.answer}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteFaq(f.id)}
                    aria-label="Delete FAQ"
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CHATBOT KNOWLEDGE BASE TAB */}
        {tab === "knowledge" && (
          <div className="space-y-6">
            <form
              onSubmit={addKnowledge}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-base font-extrabold text-[#161616]">
                Add Verified Chatbot Knowledge Entry
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={newKbTitle}
                  onChange={(e) => setNewKbTitle(e.target.value)}
                  placeholder="Entry title"
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3.5 py-2.5 text-xs"
                />
                <input
                  type="text"
                  required
                  value={newKbCat}
                  onChange={(e) => setNewKbCat(e.target.value)}
                  placeholder="Topic tag (e.g. servicing, pricing)"
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3.5 py-2.5 text-xs"
                />
              </div>
              <textarea
                rows={3}
                required
                value={newKbContent}
                onChange={(e) => setNewKbContent(e.target.value)}
                placeholder="Approved factual content used to ground MOT Central Assistant..."
                className="w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#004AA3] px-5 py-2.5 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Save Knowledge Entry
              </button>
            </form>

            <div className="space-y-3">
              {knowledge.map((k) => (
                <div
                  key={k.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#FD6210]">
                      {k.source_type} · {k.category}
                    </span>
                    <h3 className="text-sm font-bold text-[#161616]">
                      {k.title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">{k.content}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleKnowledge(k)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        k.enabled === 1
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {k.enabled === 1 ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteKnowledge(k.id)}
                      aria-label="Delete knowledge entry"
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SETTINGS & SECURITY LOG TAB */}
        {tab === "settings" && (
          <div className="grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={saveSettings}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 lg:col-span-7"
            >
              <h2 className="text-lg font-extrabold text-[#161616]">
                Business &amp; UK Regulatory Verification
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    UK Jurisdiction
                  </label>
                  <select
                    value={config.jurisdiction}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        jurisdiction: e.target.value as "GB" | "NI",
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="GB">Great Britain (DVSA)</option>
                    <option value="NI">Northern Ireland (DVA)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600">
                    Owner-Approved Class 4 MOT Fee (£)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    max={54.85}
                    placeholder="Leave blank if unconfirmed"
                    value={config.dvsa.motOwnerPriceClass4 ?? ""}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        dvsa: {
                          ...config.dvsa,
                          motOwnerPriceClass4: e.target.value
                            ? Number(e.target.value)
                            : null,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 space-y-3">
                <label className="flex items-center gap-2 text-xs font-bold text-[#161616]">
                  <input
                    type="checkbox"
                    checked={config.dvsa.isApprovedStation}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        dvsa: {
                          ...config.dvsa,
                          isApprovedStation: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>
                    Confirm business is an authorised DVSA MOT testing station
                  </span>
                </label>
                <input
                  type="text"
                  placeholder="DVSA VTS Station Number (when verified)"
                  value={config.dvsa.vtsNumber ?? ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      dvsa: { ...config.dvsa, vtsNumber: e.target.value || null },
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Verified Phone (e.g. 0121 000 0000)"
                  value={config.contact.phoneDisplay ?? ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      contact: {
                        ...config.contact,
                        phoneDisplay: e.target.value || null,
                      },
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                />
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={config.contact.phoneVerified}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: {
                          ...config.contact,
                          phoneVerified: e.target.checked,
                        },
                      })
                    }
                  />
                  Publish verified telephone publicly
                </label>

                <input
                  type="email"
                  placeholder="Verified Email Address"
                  value={config.contact.emailDisplay ?? ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      contact: {
                        ...config.contact,
                        emailDisplay: e.target.value || null,
                      },
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                />
                <label className="flex items-center gap-2 text-xs font-semibold">
                  <input
                    type="checkbox"
                    checked={config.contact.emailVerified}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        contact: {
                          ...config.contact,
                          emailVerified: e.target.checked,
                        },
                      })
                    }
                  />
                  Publish verified email publicly
                </label>

                <input
                  type="text"
                  placeholder="Workshop Street Address"
                  value={config.contact.workshopAddressLine1 ?? ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      contact: {
                        ...config.contact,
                        workshopAddressLine1: e.target.value || null,
                      },
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="City & Postcode"
                  value={[config.contact.city, config.contact.postcode]
                    .filter(Boolean)
                    .join(", ")}
                  onChange={(e) => {
                    const [c, p] = e.target.value.split(",").map((v) => v.trim());
                    setConfig({
                      ...config,
                      contact: {
                        ...config.contact,
                        city: c || null,
                        postcode: p || null,
                      },
                    });
                  }}
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={config.contact.addressVerified}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      contact: {
                        ...config.contact,
                        addressVerified: e.target.checked,
                      },
                    })
                  }
                />
                Publish verified workshop address publicly
              </label>

              <div className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Registered Legal Company Name"
                  value={config.legalEntity.legalCompanyName ?? ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      legalEntity: {
                        ...config.legalEntity,
                        legalCompanyName: e.target.value || null,
                      },
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Companies House Registration No."
                  value={config.legalEntity.companyRegistrationNumber ?? ""}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      legalEntity: {
                        ...config.legalEntity,
                        companyRegistrationNumber: e.target.value || null,
                      },
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-[#F5F7FA] px-3 py-2 text-xs"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={config.legalEntity.isVerified}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      legalEntity: {
                        ...config.legalEntity,
                        isVerified: e.target.checked,
                      },
                    })
                  }
                />
                Publish verified Companies House details in footer
              </label>

              <button
                type="submit"
                className="rounded-xl bg-[#FD6210] px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#e55306]"
              >
                Save Verified Configuration
              </button>
            </form>

            {/* Security Event Feed */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-[#004AA3]" aria-hidden="true" />
                <h2 className="text-base font-extrabold text-[#161616]">
                  OWASP Security &amp; Audit Events
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Sanitised security telemetry (PII redacted automatically).
              </p>
              <div className="mt-4 max-h-[460px] space-y-2.5 overflow-y-auto">
                {securityEvents.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No security events logged yet.
                  </p>
                ) : (
                  securityEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-slate-100 bg-[#F5F7FA] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech font-bold text-[#161616]">
                          {ev.event_type}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                            ev.severity === "high"
                              ? "bg-red-100 text-red-700"
                              : ev.severity === "warn"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-blue-100 text-[#004AA3]"
                          }`}
                        >
                          {ev.severity}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-600">{ev.summary}</p>
                      <p className="mt-1 font-mono-tech text-[10px] text-slate-400">
                        {ev.route} · {new Date(ev.created_at).toLocaleString("en-GB")}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
