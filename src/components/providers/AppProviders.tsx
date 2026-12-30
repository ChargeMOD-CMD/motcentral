"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { BusinessConfig } from "@/config/business";

gsap.registerPlugin(ScrollTrigger);

export interface CookiePreferences {
  essential: true;
  analytics: boolean;
  marketing: boolean;
  savedAt: string | null;
}

interface CookieContextValue {
  prefs: CookiePreferences;
  hasConsented: boolean;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  savePreferences: (analytics: boolean, marketing: boolean) => void;
}

const DEFAULT_PREFS: CookiePreferences = {
  essential: true,
  analytics: false,
  marketing: false,
  savedAt: null,
};

const COOKIE_KEY = "motc_cookie_prefs";

const CookieContext = createContext<CookieContextValue>({
  prefs: DEFAULT_PREFS,
  hasConsented: false,
  isModalOpen: false,
  openModal: () => {},
  closeModal: () => {},
  acceptAll: () => {},
  rejectNonEssential: () => {},
  savePreferences: () => {},
});

export function useCookieConsent() {
  return useContext(CookieContext);
}

interface BusinessContextValue {
  config: BusinessConfig;
}

const BusinessConfigContext = createContext<BusinessContextValue | null>(null);

export function useBusinessConfig(): BusinessConfig {
  const ctx = useContext(BusinessConfigContext);
  if (!ctx) {
    throw new Error("useBusinessConfig must be used inside AppProviders");
  }
  return ctx.config;
}

function readStoredCookiePrefs(): CookiePreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    return {
      essential: true,
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      savedAt: typeof parsed.savedAt === "string" ? parsed.savedAt : null,
    };
  } catch {
    return null;
  }
}

function persistCookiePrefs(prefs: CookiePreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(COOKIE_KEY, JSON.stringify(prefs));
    const maxAge = 180 * 24 * 60 * 60;
    const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${COOKIE_KEY}=${encodeURIComponent(
      JSON.stringify({ a: prefs.analytics ? 1 : 0, m: prefs.marketing ? 1 : 0 })
    )}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secureFlag}`;
  } catch {
    // Storage restricted by user agent
  }
}

export function AppProviders({
  children,
  initialConfig,
}: {
  children: React.ReactNode;
  initialConfig: BusinessConfig;
}) {
  // Clean any extension-injected form attributes (e.g. fdprocessedid) right
  // before React hydrates child form controls and buttons.
  if (typeof document !== "undefined") {
    try {
      const stamped = document.querySelectorAll("[fdprocessedid]");
      for (let i = 0; i < stamped.length; i++) {
        stamped[i]?.removeAttribute("fdprocessedid");
      }
    } catch {
      // Ignore DOM access issues
    }
  }

  const [prefs, setPrefs] = useState<CookiePreferences>(DEFAULT_PREFS);
  const [hasConsented, setHasConsented] = useState(true); // Prevent banner flash until hydrated
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Hydrate cookie consent state cleanly after mount
  useEffect(() => {
    const stored = readStoredCookiePrefs();
    if (stored && stored.savedAt) {
      setPrefs(stored);
      setHasConsented(true);
    } else {
      setHasConsented(false);
    }
  }, []);

  // Initialize Lenis Smooth Scrolling synchronized with GSAP ScrollTrigger
  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReduced) {
      ScrollTrigger.refresh();
      return;
    }

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const tickFn = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tickFn);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickFn);
      lenis.destroy();
    };
  }, []);

  const savePreferences = (analytics: boolean, marketing: boolean) => {
    const next: CookiePreferences = {
      essential: true,
      analytics,
      marketing,
      savedAt: new Date().toISOString(),
    };
    setPrefs(next);
    setHasConsented(true);
    setIsModalOpen(false);
    persistCookiePrefs(next);
  };

  return (
    <MotionConfig reducedMotion="user">
      <BusinessConfigContext.Provider value={{ config: initialConfig }}>
        <CookieContext.Provider
          value={{
            prefs,
            hasConsented,
            isModalOpen,
            openModal: () => setIsModalOpen(true),
            closeModal: () => setIsModalOpen(false),
            acceptAll: () => savePreferences(true, true),
            rejectNonEssential: () => savePreferences(false, false),
            savePreferences,
          }}
        >
          {children}
        </CookieContext.Provider>
      </BusinessConfigContext.Provider>
    </MotionConfig>
  );
}
