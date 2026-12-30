"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarCheck,
  ChevronRight,
  Menu,
  Phone,
  ShieldAlert,
  X,
} from "lucide-react";
import { useBusinessConfig } from "@/components/providers/AppProviders";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/mot-testing", label: "MOT Testing" },
  { href: "/servicing", label: "Servicing" },
  { href: "/repairs", label: "Repairs" },
  { href: "/why-choose-us", label: "Why Us" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const config = useBusinessConfig();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top Regulatory & Announcement Information Bar */}
      <div className="bg-[#161616] text-white border-b border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11px] sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-slate-300">
            <ShieldAlert
              className="h-3.5 w-3.5 shrink-0 text-[#FD6210]"
              aria-hidden="true"
            />
            <span>
              {config.dvsa.isApprovedStation ? (
                <>
                  Authorised UK MOT Testing Station
                  {config.dvsa.vtsNumber ? ` (${config.dvsa.vtsNumber})` : ""}
                </>
              ) : (
                <>
                  UK Automotive Servicing, Repairs &amp; Pre-MOT Support —{" "}
                  <Link
                    href="/mot-testing"
                    className="underline decoration-slate-500 underline-offset-2 hover:text-white"
                  >
                    DVSA station verification pending
                  </Link>
                </>
              )}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-slate-400 md:inline">
              Market:{" "}
              <strong className="font-semibold text-white">
                {config.jurisdiction === "NI"
                  ? "Northern Ireland (DVA rules)"
                  : "Great Britain (DVSA guidance)"}
              </strong>
            </span>
            {config.contact.phoneVerified && config.contact.phoneHref ? (
              <a
                href={config.contact.phoneHref}
                className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-[#FD6210]"
              >
                <Phone className="h-3 w-3 text-[#FD6210]" aria-hidden="true" />
                {config.contact.phoneDisplay}
              </a>
            ) : (
              <Link
                href="/contact"
                className="font-semibold text-slate-200 hover:text-[#FD6210]"
              >
                Contact Workshop &rarr;
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main Sticky Navigation */}
      <div
        className={`transition-all duration-300 ${
          scrolled
            ? "border-b border-slate-200/90 bg-white/95 shadow-sm backdrop-blur-md"
            : "border-b border-slate-200 bg-white"
        }`}
      >
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            href="/"
            aria-label="MOT Central & Repairs — Return to home page"
            className="group flex items-center gap-3 focus-visible:rounded-lg"
          >
            <motion.div
              whileHover={{ scale: 1.03 }}
              transition={{ type: "spring", stiffness: 320, damping: 24 }}
              className="relative h-12 w-24 overflow-hidden rounded-lg border border-slate-200/80 bg-white p-0.5 shadow-xs sm:h-13 sm:w-28"
            >
              <Image
                src="/images/brand/mot-central-logo.jpg"
                alt="MOT Central & Repairs official brand logo"
                fill
                priority
                sizes="112px"
                className="object-contain"
              />
            </motion.div>
            <div className="hidden xl:block">
              <span className="block text-sm font-extrabold tracking-tight text-[#161616]">
                {config.tradingName}
              </span>
              <span className="block text-[11px] font-medium text-slate-500">
                UK MOT, Servicing &amp; Repairs
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? "text-[#004AA3]"
                      : "text-[#161616] hover:bg-[#F5F7FA] hover:text-[#004AA3]"
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-pill"
                      className="absolute bottom-0.5 left-3 right-3 h-0.5 rounded-full bg-[#FD6210]"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Primary CTA & Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            <Link
              href="/book"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FD6210] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#e55306] sm:px-5 sm:text-sm"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              <span>{config.dvsa.isApprovedStation ? "Book an MOT" : "Book / Enquire"}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              suppressHydrationWarning
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#161616] transition hover:bg-[#F5F7FA] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-navigation-drawer"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-b border-slate-200 bg-white shadow-xl lg:hidden"
          >
            <div className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6">
              {NAV_LINKS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold ${
                      isActive
                        ? "bg-[#004AA3]/10 text-[#004AA3]"
                        : "text-[#161616] hover:bg-[#F5F7FA]"
                    }`}
                  >
                    <span>{item.label}</span>
                    <ChevronRight className="h-4 w-4 opacity-50" aria-hidden="true" />
                  </Link>
                );
              })}
              <div className="pt-3">
                <Link
                  href="/book"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FD6210] px-5 py-3.5 text-sm font-extrabold uppercase tracking-wider text-white"
                >
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                  Book Appointment Request
                </Link>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
