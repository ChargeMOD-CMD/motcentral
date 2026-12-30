import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminFromRequest } from "@/lib/auth";
import {
  getBusinessConfig,
  getDb,
  logSecurityEvent,
  saveBusinessConfig,
  type SecurityEventRecord,
} from "@/lib/db";
import {
  generateCorrelationId,
  getClientIpHash,
  safeApiError,
  validateSameOrigin,
} from "@/lib/security";

const settingsUpdateSchema = z.object({
  jurisdiction: z.enum(["GB", "NI"]).optional(),
  phoneDisplay: z.string().trim().max(30).nullable().optional(),
  phoneVerified: z.boolean().optional(),
  emailDisplay: z.string().trim().email().or(z.literal("")).nullable().optional(),
  emailVerified: z.boolean().optional(),
  workshopAddressLine1: z.string().trim().max(120).nullable().optional(),
  city: z.string().trim().max(80).nullable().optional(),
  postcode: z.string().trim().max(16).nullable().optional(),
  addressVerified: z.boolean().optional(),
  legalCompanyName: z.string().trim().max(160).nullable().optional(),
  companyRegistrationNumber: z.string().trim().max(24).nullable().optional(),
  registeredOffice: z.string().trim().max(240).nullable().optional(),
  legalEntityVerified: z.boolean().optional(),
  dvsaApprovedStation: z.boolean().optional(),
  vtsNumber: z.string().trim().max(32).nullable().optional(),
  motOwnerPriceClass4: z.number().min(0).max(54.85).nullable().optional(),
  openingHoursVerified: z.boolean().optional(),
  openingHoursSchedule: z
    .array(
      z.object({
        day: z.string().trim().max(20),
        hours: z.string().trim().max(60),
        isOpen: z.boolean(),
      })
    )
    .length(7)
    .optional(),
});

export async function GET(req: NextRequest) {
  const admin = await getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401);

  const [config, db] = await Promise.all([getBusinessConfig(), getDb()]);
  const events = await db.query<SecurityEventRecord>(
    "SELECT * FROM security_events ORDER BY id DESC LIMIT 40"
  );

  return NextResponse.json({ config, securityEvents: events });
}

export async function PATCH(req: NextRequest) {
  const correlationId = generateCorrelationId();
  const admin = await getAdminFromRequest(req);
  if (!admin) return safeApiError("Authentication required.", 401, correlationId);
  if (!validateSameOrigin(req)) return safeApiError("Invalid origin.", 403, correlationId);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return safeApiError("Invalid JSON request.", 400, correlationId);
  }

  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return safeApiError("Invalid settings payload.", 400, correlationId);
  }

  const d = parsed.data;
  const current = await getBusinessConfig();

  const updated = {
    ...current,
    jurisdiction: d.jurisdiction ?? current.jurisdiction,
    contact: {
      ...current.contact,
      phoneDisplay: d.phoneDisplay !== undefined ? d.phoneDisplay || null : current.contact.phoneDisplay,
      phoneHref:
        d.phoneDisplay !== undefined
          ? d.phoneDisplay
            ? `tel:${d.phoneDisplay.replace(/\s+/g, "")}`
            : null
          : current.contact.phoneHref,
      phoneVerified: d.phoneVerified ?? current.contact.phoneVerified,
      emailDisplay: d.emailDisplay !== undefined ? d.emailDisplay || null : current.contact.emailDisplay,
      emailVerified: d.emailVerified ?? current.contact.emailVerified,
      workshopAddressLine1:
        d.workshopAddressLine1 !== undefined
          ? d.workshopAddressLine1 || null
          : current.contact.workshopAddressLine1,
      city: d.city !== undefined ? d.city || null : current.contact.city,
      postcode: d.postcode !== undefined ? d.postcode || null : current.contact.postcode,
      addressVerified: d.addressVerified ?? current.contact.addressVerified,
    },
    legalEntity: {
      ...current.legalEntity,
      legalCompanyName:
        d.legalCompanyName !== undefined
          ? d.legalCompanyName || null
          : current.legalEntity.legalCompanyName,
      companyRegistrationNumber:
        d.companyRegistrationNumber !== undefined
          ? d.companyRegistrationNumber || null
          : current.legalEntity.companyRegistrationNumber,
      registeredOffice:
        d.registeredOffice !== undefined
          ? d.registeredOffice || null
          : current.legalEntity.registeredOffice,
      isVerified: d.legalEntityVerified ?? current.legalEntity.isVerified,
    },
    dvsa: {
      ...current.dvsa,
      isApprovedStation: d.dvsaApprovedStation ?? current.dvsa.isApprovedStation,
      vtsNumber: d.vtsNumber !== undefined ? d.vtsNumber || null : current.dvsa.vtsNumber,
      motOwnerPriceClass4:
        d.motOwnerPriceClass4 !== undefined
          ? d.motOwnerPriceClass4
          : current.dvsa.motOwnerPriceClass4,
    },
    openingHours: {
      ...current.openingHours,
      isVerified: d.openingHoursVerified ?? current.openingHours.isVerified,
      schedule: d.openingHoursSchedule ?? current.openingHours.schedule,
    },
  };

  await saveBusinessConfig(updated);

  await logSecurityEvent({
    eventType: "admin_settings_updated",
    severity: "info",
    route: "/api/admin/settings",
    ipHash: getClientIpHash(req),
    summary: `Admin #${admin.id} updated business configuration`,
    correlationId,
  });

  return NextResponse.json({ config: updated });
}
