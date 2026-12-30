import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";

export const metadata: Metadata = {
  title: "Accessibility Statement (WCAG 2.2 AA)",
  description:
    "Accessibility commitments, keyboard support, reduced-motion handling, and feedback route for MOT Central & Repairs.",
};

export default function AccessibilityPage() {
  return (
    <div className="bg-white">
      <section className="bg-[#161616] py-14 text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Breadcrumbs items={[{ label: "Accessibility Statement" }]} dark />
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            Accessibility Statement
          </h1>
          <p className="mt-2 text-sm text-slate-300">
            Designed toward Web Content Accessibility Guidelines (WCAG) 2.2 AA
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-4xl space-y-6 px-4 py-12 text-sm leading-relaxed text-slate-700 sm:px-6 lg:px-8">
        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            Our Accessibility Approach
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>
              <strong>Semantic Structure &amp; Skip Navigation:</strong> Clear
              heading hierarchy, landmark regions, breadcrumbs, and a keyboard
              &ldquo;Skip to main content&rdquo; link.
            </li>
            <li>
              <strong>Keyboard &amp; Focus Support:</strong> Full keyboard
              traversal across navigation menus, accordions, the 7-step booking
              flow, cookie settings, and the MOT Central Assistant, with high-contrast
              focus rings.
            </li>
            <li>
              <strong>Reduced Motion &amp; 3D Control:</strong> Respects{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                prefers-reduced-motion: reduce
              </code>{" "}
              by disabling WebGL animations, Lenis smooth scroll overrides, and
              GSAP scroll transitions automatically—plus a manual toggle on the
              hero banner to switch to a static studio photograph.
            </li>
            <li>
              <strong>Audio &amp; Assistive Control:</strong> Chatbot sound
              effects are disabled by default and never autoplay without
              explicit user interaction.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-extrabold text-[#161616]">
            Report an Accessibility Barrier
          </h2>
          <p className="mt-2">
            If you encounter any difficulty accessing information or requesting
            an appointment, please let us know via our{" "}
            <Link href="/contact" className="font-semibold text-[#004AA3] underline">
              Contact page
            </Link>{" "}
            and we will assist promptly.
          </p>
        </section>
      </article>
    </div>
  );
}
