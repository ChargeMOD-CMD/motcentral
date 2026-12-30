import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { getBusinessConfig } from "@/lib/db";
import { AppProviders } from "@/components/providers/AppProviders";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ScrollToTopButton } from "@/components/ui/ScrollToTopButton";
import { CookieConsentManager } from "@/components/ui/CookieConsentManager";
import { MotCentralAssistant } from "@/components/chat/MotCentralAssistant";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const config = await getBusinessConfig();
  const baseUrl = config.siteUrl || "http://localhost:3000";

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: `${config.tradingName} | UK MOT Testing Support, Servicing & Vehicle Repairs`,
      template: `%s | ${config.tradingName}`,
    },
    description:
      "Professional UK automotive care, transparent vehicle servicing, mechanical repairs, and straightforward MOT guidance and appointment requests.",
    keywords: [
      "MOT testing UK",
      "car servicing UK",
      "vehicle repairs",
      "MOT appointment request",
      "garage services",
      "MOT Central & Repairs",
    ],
    openGraph: {
      type: "website",
      locale: "en_GB",
      siteName: config.tradingName,
      title: `${config.tradingName} | MOT Testing & Vehicle Repairs, Made Simple`,
      description:
        "Professional automotive care, reliable servicing and straightforward MOT support across the UK.",
      images: [
        {
          url: "/images/workshop/reception-workshop-interior.jpg",
          width: 1280,
          height: 720,
          alt: "MOT Central & Repairs modern automotive service centre",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${config.tradingName} | UK Automotive Service Platform`,
      description:
        "Professional UK vehicle servicing, diagnostics, repairs and MOT guidance.",
    },
    icons: {
      icon: "/images/brand/mot-central-logo.jpg",
      apple: "/images/brand/mot-central-logo.jpg",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const config = await getBusinessConfig();

  return (
    <html lang="en-GB">
      <body className="flex min-h-screen flex-col bg-white text-[#161616] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <AppProviders initialConfig={config}>
          <SiteHeader />
          <main id="main-content" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <ScrollToTopButton />
          <MotCentralAssistant />
          <CookieConsentManager />
        </AppProviders>
      </body>
    </html>
  );
}
