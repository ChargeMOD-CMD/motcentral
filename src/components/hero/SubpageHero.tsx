import React from "react";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { HeroBackground } from "@/components/hero/HeroBackground";

interface SubpageHeroProps {
  breadcrumbs: Array<{ label: string; href?: string }>;
  photoSrc?: string;
  photoAlt?: string;
  paddingClassName?: string;
  children: React.ReactNode;
}

/**
 * Shared subpage hero wrapper featuring the animated 3D Inspection Bay &
 * Studio Photo background with accessible left-side text contrast.
 */
export function SubpageHero({
  breadcrumbs,
  photoSrc = "/images/workshop/engine-diagnostics.jpg",
  photoAlt = "Modern UK automotive workshop bay with diagnostic testing system",
  paddingClassName = "py-16 sm:py-20",
  children,
}: SubpageHeroProps) {
  return (
    <section
      className={`relative overflow-hidden bg-[#0B0E14] text-white ${paddingClassName}`}
    >
      <HeroBackground photoSrc={photoSrc} photoAlt={photoAlt} />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbs} dark />
        {children}
      </div>
    </section>
  );
}
