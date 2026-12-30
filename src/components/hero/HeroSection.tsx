"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Image as ImageIcon,
  ShieldCheck,
} from "lucide-react";
import { useBusinessConfig } from "@/components/providers/AppProviders";
import { MagneticLink } from "@/components/ui/MagneticButton";
import {
  HeroBackground,
  useHeroBackgroundCycle,
} from "@/components/hero/HeroBackground";

export function HeroSection() {
  const config = useBusinessConfig();
  const contentRef = useRef<HTMLDivElement>(null);
  const bgState = useHeroBackgroundCycle();

  // GSAP Hero Typography Entrance
  useEffect(() => {
    if (bgState.prefersReduced || !contentRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 26,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform",
      });
    }, contentRef);
    return () => ctx.revert();
  }, [bgState.prefersReduced]);

  return (
    <section
      aria-label="Hero showcase"
      className="relative flex min-h-[86vh] w-full items-center overflow-hidden bg-[#0B0E14] text-white"
    >
      <HeroBackground
        photoSrc="/images/workshop/engine-diagnostics.jpg"
        photoAlt="Modern UK automotive workshop bay with diagnostic testing system"
        state={bgState}
      />

      {/* Hero Foreground Copy & Controls */}
      <div
        ref={contentRef}
        className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
      >
        <div className="max-w-2xl">
          <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-slate-200 backdrop-blur-md">
            <ShieldCheck className="h-4 w-4 text-[#FD6210]" aria-hidden="true" />
            <span>
              {config.dvsa.isApprovedStation
                ? "Verified DVSA MOT Testing & Workshop Care"
                : "UK Automotive Servicing, Repairs & MOT Support"}
            </span>
          </div>

          <h1 className="hero-stagger mt-6 text-4xl font-extrabold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
            MOT TESTING &amp; VEHICLE REPAIRS,{" "}
            <span className="text-[#FD6210]">MADE SIMPLE.</span>
          </h1>

          <p className="hero-stagger mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Professional automotive care, reliable servicing and straightforward
            MOT support. Get your vehicle ready for the road with MOT Central
            &amp; Repairs.
          </p>

          <div className="hero-stagger mt-8 flex flex-wrap items-center gap-4">
            <MagneticLink
              href="/book?service=mot"
              className="inline-flex items-center gap-2.5 rounded-xl bg-[#FD6210] px-7 py-4 text-sm font-extrabold uppercase tracking-wider text-white shadow-lg shadow-[#FD6210]/25 transition hover:bg-[#e55306]"
            >
              <span>BOOK AN MOT</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </MagneticLink>

            <Link
              href="/servicing"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-4 text-sm font-bold uppercase tracking-wider text-white backdrop-blur-md transition hover:border-white/50 hover:bg-white/15"
            >
              <span>EXPLORE OUR SERVICES</span>
            </Link>
          </div>

          {/* Transparent Engineering Spec Pills */}
          <div className="hero-stagger mt-10 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Booking System
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                7-Step Request Flow
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                UK Guidance
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                Aligned with GOV.UK Standards
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Estimates
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                Clear Approval Before Work
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 3D / Static Photo Toggle + Scroll Indicator */}
      <div className="absolute bottom-6 left-4 right-4 z-10 mx-auto flex max-w-7xl items-center justify-between px-0 sm:px-2 lg:px-4">
        <a
          href="#quick-booking"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-300 transition hover:text-white"
        >
          <ChevronDown className="h-4 w-4 animate-bounce text-[#FD6210]" aria-hidden="true" />
          <span>Scroll to explore</span>
        </a>

        {bgState.canRender3D && (
          <button
            type="button"
            onClick={bgState.handleManualSwitch}
            suppressHydrationWarning
            className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-slate-200 backdrop-blur-md transition hover:border-white/40 hover:text-white"
          >
            {bgState.viewMode === "photo" ? (
              <>
                <Cpu className="h-3.5 w-3.5 text-[#004AA3]" aria-hidden="true" />
                <span>Enable 3D Inspection Bay</span>
              </>
            ) : (
              <>
                <ImageIcon className="h-3.5 w-3.5 text-[#FD6210]" aria-hidden="true" />
                <span>Switch to Studio Photo</span>
              </>
            )}
          </button>
        )}
      </div>
    </section>
  );
}
