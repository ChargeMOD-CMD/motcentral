/**
 * Central Business & Regulatory Configuration for MOT Central & Repairs.
 *
 * COMPLIANCE NOTICE:
 * - Placeholder / unverified fields MUST remain `null` or `isVerified: false`
 *   until confirmed by the business owner.
 * - Do NOT fabricate Companies House details, addresses, phone numbers,
 *   customer reviews, live workshop slot availability, or DVSA approval status.
 * - Runtime updates saved via the Admin Dashboard are stored in SQLite
 *   (`business_settings` table) and merged safely on top of these defaults.
 */

export type Jurisdiction = "GB" | "NI";
export type BookingAvailabilityMode = "enquiry_request" | "live_calendar";

export interface BusinessConfig {
  tradingName: string;
  tagline: string;
  siteUrl: string;
  jurisdiction: Jurisdiction;
  legalEntity: {
    isRegisteredCompany: boolean | null;
    legalCompanyName: string | null;
    companyRegistrationNumber: string | null;
    registeredOffice: string | null;
    vatNumber: string | null;
    isVerified: boolean;
  };
  contact: {
    workshopAddressLine1: string | null;
    workshopAddressLine2: string | null;
    city: string | null;
    county: string | null;
    postcode: string | null;
    addressVerified: boolean;
    phoneDisplay: string | null;
    phoneHref: string | null;
    phoneVerified: boolean;
    emailDisplay: string | null;
    emailVerified: boolean;
    whatsappEnabled: boolean;
    whatsappNumber: string | null;
    googleMapsEmbedUrl: string | null;
    directionsUrl: string | null;
    serviceAreaSummary: string;
  };
  openingHours: {
    isVerified: boolean;
    note: string;
    schedule: Array<{
      day: string;
      hours: string;
      isOpen: boolean;
    }>;
  };
  dvsa: {
    isApprovedStation: boolean;
    vtsNumber: string | null;
    authorisedClasses: string[];
    motOwnerPriceClass4: number | null;
    motPartialRetestFeeNote: string;
    preMotInspectionPrice: number | null;
  };
  availability: {
    mode: BookingAvailabilityMode;
    preferredTimeWindows: Array<{
      id: string;
      label: string;
      windowText: string;
    }>;
  };
  integrations: {
    dvlaVehicleLookupEnabled: boolean;
    emailNotificationsConfigured: boolean;
    aiProviderConfigured: boolean;
    aiProviderLabel: string;
    reviews: {
      enabled: boolean;
      provider: string | null;
    };
  };
  socialLinks: {
    facebook: string | null;
    instagram: string | null;
    linkedin: string | null;
  };
  brandColors: {
    primaryBlue: "#004AA3";
    primaryOrange: "#FD6210";
    charcoalBlack: "#161616";
    surfaceLight: "#F5F7FA";
    white: "#FFFFFF";
  };
}

function resolveSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");
  try {
    return new URL(raw).toString().replace(/\/$/, "");
  } catch {
    return "http://localhost:3000";
  }
}

export const defaultBusinessConfig: BusinessConfig = {
  tradingName: "MOT Central & Repairs",
  tagline: "MOT Testing & Vehicle Repairs, Made Simple.",
  siteUrl: resolveSiteUrl(),
  jurisdiction:
    process.env.BUSINESS_JURISDICTION === "NI" ? "NI" : "GB",
  legalEntity: {
    isRegisteredCompany: null,
    legalCompanyName: process.env.BUSINESS_LEGAL_NAME || null,
    companyRegistrationNumber: process.env.BUSINESS_COMPANY_NUMBER || null,
    registeredOffice: null,
    vatNumber: null,
    isVerified: Boolean(
      process.env.BUSINESS_LEGAL_NAME && process.env.BUSINESS_COMPANY_NUMBER
    ),
  },
  contact: {
    workshopAddressLine1: process.env.BUSINESS_ADDRESS_LINE1 || null,
    workshopAddressLine2: null,
    city: process.env.BUSINESS_CITY || null,
    county: null,
    postcode: process.env.BUSINESS_POSTCODE || null,
    addressVerified: Boolean(
      process.env.BUSINESS_ADDRESS_LINE1 && process.env.BUSINESS_POSTCODE
    ),
    phoneDisplay: process.env.BUSINESS_PHONE || null,
    phoneHref: process.env.BUSINESS_PHONE
      ? `tel:${process.env.BUSINESS_PHONE.replace(/\s+/g, "")}`
      : null,
    phoneVerified: Boolean(process.env.BUSINESS_PHONE),
    emailDisplay: process.env.BUSINESS_EMAIL || null,
    emailVerified: Boolean(process.env.BUSINESS_EMAIL),
    whatsappEnabled: false,
    whatsappNumber: null,
    googleMapsEmbedUrl: process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL || null,
    directionsUrl: null,
    serviceAreaSummary:
      "United Kingdom drivers — workshop location & regional coverage awaiting final owner confirmation.",
  },
  openingHours: {
    isVerified: false,
    note: "Workshop opening hours are awaiting final confirmation by the business owner. You may submit an appointment request online at any time.",
    schedule: [
      { day: "Monday", hours: "Pending confirmation", isOpen: true },
      { day: "Tuesday", hours: "Pending confirmation", isOpen: true },
      { day: "Wednesday", hours: "Pending confirmation", isOpen: true },
      { day: "Thursday", hours: "Pending confirmation", isOpen: true },
      { day: "Friday", hours: "Pending confirmation", isOpen: true },
      { day: "Saturday", hours: "Pending confirmation", isOpen: false },
      { day: "Sunday", hours: "Closed (Enquiries online)", isOpen: false },
    ],
  },
  dvsa: {
    isApprovedStation: process.env.DVSA_APPROVED_STATION === "true",
    vtsNumber: process.env.DVSA_VTS_NUMBER || null,
    authorisedClasses: [],
    motOwnerPriceClass4: null,
    motPartialRetestFeeNote:
      "Retest charges depend on workshop policy and GOV.UK 10-working-day conditions; never more than the statutory maximum fee.",
    preMotInspectionPrice: null,
  },
  availability: {
    mode: "enquiry_request",
    preferredTimeWindows: [
      {
        id: "early-morning",
        label: "Morning Drop-Off",
        windowText: "08:30 – 10:30 (Preferred request)",
      },
      {
        id: "midday",
        label: "Midday Window",
        windowText: "11:00 – 13:30 (Preferred request)",
      },
      {
        id: "afternoon",
        label: "Afternoon Window",
        windowText: "14:00 – 16:30 (Preferred request)",
      },
    ],
  },
  integrations: {
    dvlaVehicleLookupEnabled: Boolean(process.env.DVLA_VES_API_KEY),
    emailNotificationsConfigured: Boolean(
      process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
    ),
    aiProviderConfigured: Boolean(
      process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY
    ),
    aiProviderLabel: process.env.OPENAI_API_KEY
      ? "OpenAI (Server-Grounded)"
      : process.env.GEMINI_API_KEY
        ? "Google Gemini (Server-Grounded)"
        : "Verified FAQ & GOV.UK Guidance Mode",
    reviews: {
      enabled: false,
      provider: null,
    },
  },
  socialLinks: {
    facebook: null,
    instagram: null,
    linkedin: null,
  },
  brandColors: {
    primaryBlue: "#004AA3",
    primaryOrange: "#FD6210",
    charcoalBlack: "#161616",
    surfaceLight: "#F5F7FA",
    white: "#FFFFFF",
  },
};

export function formatWorkshopAddress(config: BusinessConfig): string | null {
  if (!config.contact.addressVerified) return null;
  return [
    config.contact.workshopAddressLine1,
    config.contact.workshopAddressLine2,
    config.contact.city,
    config.contact.county,
    config.contact.postcode,
  ]
    .filter(Boolean)
    .join(", ");
}
