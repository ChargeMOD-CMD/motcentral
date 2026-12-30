"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";

const Workshop3DScene = dynamic(() => import("./Workshop3DScene"), {
  ssr: false,
  loading: () => null,
});

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export interface HeroBackgroundState {
  isVisible: boolean;
  webglReady: boolean;
  prefersReduced: boolean;
  lowPower: boolean;
  viewMode: "bay" | "photo";
  canvasPaused: boolean;
  canRender3D: boolean;
  show3D: boolean;
  handleManualSwitch: () => void;
  observerRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Manages WebGL capability detection, reduced-motion compliance, offscreen
 * IntersectionObserver pausing, and the repeating 2-second Bay <-> Studio Photo cycle.
 */
export function useHeroBackgroundCycle(): HeroBackgroundState {
  const observerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(true);
  const [webglReady, setWebglReady] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(false);
  const [lowPower, setLowPower] = useState(false);
  const [viewMode, setViewMode] = useState<"bay" | "photo">("bay");
  const [cycleResetTick, setCycleResetTick] = useState(0);
  const [canvasPaused, setCanvasPaused] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    setPrefersReduced(reduced);

    const isSmallOrLowCpu =
      window.innerWidth < 768 || (navigator.hardwareConcurrency || 4) <= 4;
    setLowPower(isSmallOrLowCpu);

    if (reduced) {
      setViewMode("photo");
    } else if (detectWebGLSupport()) {
      setWebglReady(true);
    }
  }, []);

  useEffect(() => {
    if (!webglReady || prefersReduced || !isVisible) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setViewMode((prev) => (prev === "bay" ? "photo" : "bay"));
    }, 2000);

    return () => window.clearInterval(timer);
  }, [webglReady, prefersReduced, isVisible, cycleResetTick]);

  useEffect(() => {
    if (viewMode === "bay") {
      setCanvasPaused(false);
      return;
    }
    const pauseTimer = window.setTimeout(() => {
      setCanvasPaused(true);
    }, 550);
    return () => window.clearTimeout(pauseTimer);
  }, [viewMode]);

  useEffect(() => {
    const el = observerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const canRender3D = webglReady && !prefersReduced;
  const show3D = canRender3D && viewMode === "bay";

  const handleManualSwitch = () => {
    setViewMode((prev) => (prev === "bay" ? "photo" : "bay"));
    setCycleResetTick((n) => n + 1);
  };

  return {
    isVisible,
    webglReady,
    prefersReduced,
    lowPower,
    viewMode,
    canvasPaused,
    canRender3D,
    show3D,
    handleManualSwitch,
    observerRef,
  };
}

interface HeroBackgroundProps {
  photoSrc?: string;
  photoAlt?: string;
  state?: HeroBackgroundState;
}

/**
 * Shared animated hero backdrop that crossfades every 2 seconds between the
 * realistic 3D car inspection bay and a photorealistic studio workshop image.
 */
export function HeroBackground({
  photoSrc = "/images/workshop/engine-diagnostics.jpg",
  photoAlt = "Modern UK automotive workshop bay with diagnostic testing system",
  state,
}: HeroBackgroundProps) {
  const internalState = useHeroBackgroundCycle();
  const active = state ?? internalState;

  return (
    <div
      ref={active.observerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Photorealistic Studio Photo Layer */}
      <div className="absolute inset-0 z-0">
        <Image
          src={photoSrc}
          alt={photoAlt}
          fill
          priority
          sizes="100vw"
          className={`object-cover object-center transition-all duration-500 ease-in-out ${
            active.show3D
              ? "scale-100 opacity-15"
              : "scale-[1.03] opacity-85"
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E14]/95 via-[#0B0E14]/65 to-[#0B0E14]/35 lg:via-[#0B0E14]/45" />
        <div className="absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-[#004AA3]/20 blur-[110px]" />
        <div className="absolute bottom-10 right-1/4 h-64 w-64 rounded-full bg-[#FD6210]/15 blur-[100px]" />
      </div>

      {/* Persistent Three.js Realistic Inspection Bay Canvas */}
      {active.canRender3D && (
        <div
          className={`absolute inset-0 z-[1] transition-opacity duration-500 ease-in-out ${
            active.show3D ? "opacity-100" : "opacity-0"
          }`}
        >
          <Workshop3DScene
            isVisible={active.isVisible && !active.canvasPaused}
            lowPower={active.lowPower}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E14]/92 via-[#0B0E14]/60 to-transparent lg:via-[#0B0E14]/40" />
        </div>
      )}
    </div>
  );
}
