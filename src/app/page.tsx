import React from "react";
import {
  getBusinessConfig,
  getDb,
  toPlainRows,
  type FaqRecord,
  type ServiceRecord,
} from "@/lib/db";
import { HeroSection } from "@/components/hero/HeroSection";
import { QuickBookingPanel } from "@/components/home/QuickBookingPanel";
import { HomeSections } from "@/components/home/HomeSections";
import { StructuredData } from "@/components/seo/StructuredData";
import { formatWorkshopAddress } from "@/config/business";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = getDb();
  const config = getBusinessConfig();

  const services = toPlainRows<ServiceRecord>(
    db
      .prepare("SELECT * FROM services WHERE enabled = 1 ORDER BY sort_order ASC")
      .all()
  );

  const faqs = toPlainRows<
    Pick<
      FaqRecord,
      | "id"
      | "category"
      | "question"
      | "answer"
      | "official_link_label"
      | "official_link_url"
    >
  >(
    db
      .prepare(
        "SELECT id, category, question, answer, official_link_label, official_link_url FROM faqs WHERE published = 1 ORDER BY sort_order ASC"
      )
      .all()
  );

  const verifiedAddress = formatWorkshopAddress(config);

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    name: config.tradingName,
    url: config.siteUrl,
    description:
      "UK automotive servicing, mechanical & diagnostic repairs, and MOT support.",
    areaServed: {
      "@type": "Country",
      name: "United Kingdom",
    },
    ...(config.contact.phoneVerified && config.contact.phoneDisplay
      ? { telephone: config.contact.phoneDisplay }
      : {}),
    ...(config.contact.emailVerified && config.contact.emailDisplay
      ? { email: config.contact.emailDisplay }
      : {}),
    ...(verifiedAddress
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: config.contact.workshopAddressLine1,
            addressLocality: config.contact.city,
            postalCode: config.contact.postcode,
            addressCountry: "GB",
          },
        }
      : {}),
  };

  return (
    <>
      <StructuredData data={jsonLd} />
      <HeroSection />
      <QuickBookingPanel />
      <HomeSections services={services} faqs={faqs} />
    </>
  );
}
