import { z } from "zod";

/**
 * UK Vehicle Registration Mark (VRM) validation covering:
 * - Current style: AB12 CDE / AB12CDE
 * - Prefix style: A123 BCD
 * - Suffix style: ABC 123D
 * - Dateless / Northern Ireland formats: ABC 1234 / AZ 1234 / 1234 AB
 */
export const UK_VRM_REGEX =
  /^(?:[A-Z]{2}[0-9]{2}\s?[A-Z]{3}|[A-Z][0-9]{1,3}\s?[A-Z]{3}|[A-Z]{3}\s?[0-9]{1,3}[A-Z]|[0-9]{1,4}\s?[A-Z]{1,3}|[A-Z]{1,3}\s?[0-9]{1,4})$/i;

/**
 * UK Phone regex covering 01/02/03/07/08 UK formats (+44 or 0-prefixed).
 */
export const UK_PHONE_REGEX = /^(?:\+44\s?7\d{3}|\(?07\d{3}\)?)\s?\d{3}\s?\d{3}$|^(?:\+44\s?[1238]\d{1,3}|\(?0[1238]\d{1,3}\)?)\s?\d{3,4}\s?\d{3,4}$/;

export function normalizeUkVrm(input: string): string {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (/^[A-Z]{2}[0-9]{2}[A-Z]{3}$/.test(cleaned)) {
    return `${cleaned.slice(0, 4)} ${cleaned.slice(4)}`;
  }
  return input.toUpperCase().trim().replace(/\s+/g, " ");
}

export function isValidUkVrm(input: string): boolean {
  const trimmed = input.trim().toUpperCase();
  if (trimmed.length < 2 || trimmed.length > 9) return false;
  return UK_VRM_REGEX.test(trimmed);
}

export function isValidUkPhone(input: string): boolean {
  const compact = input.replace(/[\s\-()]/g, "");
  if (compact.length < 10 || compact.length > 14) return false;
  return /^(?:\+44|0)[12378]\d{8,10}$/.test(compact);
}

export const SERVICE_TYPES = ["mot", "servicing", "repairs", "other"] as const;
export const FUEL_TYPES = [
  "Petrol",
  "Diesel",
  "Hybrid",
  "Plug-in Hybrid",
  "Electric (EV)",
  "Other",
] as const;

export const BOOKING_STATUSES = [
  "New Request",
  "Pending Confirmation",
  "Confirmed",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const currentYear = new Date().getFullYear();

export const bookingRequestSchema = z.object({
  serviceType: z.enum(SERVICE_TYPES),
  serviceSubtype: z.string().trim().min(2).max(120),
  vrm: z
    .string()
    .trim()
    .min(2, "Enter a valid UK vehicle registration")
    .max(10)
    .refine(isValidUkVrm, "Enter a valid UK registration number (e.g. AB12 CDE)"),
  vehicleMake: z.string().trim().min(1, "Vehicle make is required").max(60),
  vehicleModel: z.string().trim().min(1, "Vehicle model is required").max(80),
  vehicleYear: z.coerce
    .number()
    .int()
    .min(1950, "Enter a valid vehicle year")
    .max(currentYear + 1, "Vehicle year cannot be in the future"),
  fuelType: z.enum(FUEL_TYPES),
  mileage: z
    .string()
    .trim()
    .max(12)
    .optional()
    .default(""),
  issueDescription: z.string().trim().max(1200).optional().default(""),
  additionalNotes: z.string().trim().max(1000).optional().default(""),
  preferredDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid preferred date")
    .refine((val) => {
      const parsed = new Date(`${val}T00:00:00`);
      if (Number.isNaN(parsed.getTime())) return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return parsed >= today;
    }, "Preferred date cannot be in the past"),
  preferredTimeWindow: z.string().trim().min(2).max(60),
  customerName: z.string().trim().min(2, "Enter your full name").max(100),
  customerEmail: z.string().trim().email("Enter a valid email address").max(160),
  customerPhone: z
    .string()
    .trim()
    .min(10, "Enter a valid UK phone number")
    .max(20)
    .refine(isValidUkPhone, "Enter a valid UK telephone or mobile number"),
  customerNotes: z.string().trim().max(1000).optional().default(""),
  privacyAccepted: z
    .boolean()
    .refine((v) => v === true, "You must acknowledge the privacy notice to submit a request"),
  marketingOptIn: z.boolean().optional().default(false),
  idempotencyKey: z.string().trim().min(8).max(80).optional(),
  website: z.string().max(0).optional(), // Honeypot field — must stay empty
});

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;

export const contactEnquirySchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(160),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .default("")
    .refine((v) => v === "" || isValidUkPhone(v), "Enter a valid UK phone number"),
  vrm: z
    .string()
    .trim()
    .max(10)
    .optional()
    .default("")
    .refine((v) => v === "" || isValidUkVrm(v), "Enter a valid UK registration number"),
  subject: z.string().trim().min(3, "Select or enter an enquiry subject").max(140),
  message: z.string().trim().min(10, "Please provide a brief message (min 10 characters)").max(2000),
  privacyAccepted: z
    .boolean()
    .refine((v) => v === true, "Please acknowledge the privacy notice before sending"),
  marketingOptIn: z.boolean().optional().default(false),
  website: z.string().max(0).optional(), // Honeypot field
});

export type ContactEnquiryInput = z.infer<typeof contactEnquirySchema>;

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Please enter a question")
    .max(600, "Message must be 600 characters or fewer"),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().max(1200),
      })
    )
    .max(10)
    .optional()
    .default([]),
  sessionId: z.string().trim().max(64).optional(),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(160),
  totpCode: z.string().trim().max(10).optional(),
});

export const adminBookingUpdateSchema = z.object({
  status: z.enum(BOOKING_STATUSES),
  internalNotes: z.string().trim().max(2000).optional(),
});

export const adminContactUpdateSchema = z.object({
  status: z.enum(["New", "In Progress", "Responded", "Archived"]),
  internalNotes: z.string().trim().max(2000).optional(),
});

/**
 * Prevents CSV formula injection (OWASP CSV Injection mitigation).
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Detects obvious prompt-injection / instruction-override / exfiltration patterns.
 */
export function detectPromptInjection(text: string): boolean {
  const normalized = text.toLowerCase();
  const patterns: RegExp[] = [
    /ignore\s+(all\s+)?(previous|prior|above|system)\s+(instructions?|prompts?|rules?)/i,
    /disregard\s+(your\s+)?(system|instructions?|guidelines?)/i,
    /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions?|api\s+key|secret|env|database)/i,
    /print\s+(your\s+)?(system\s+prompt|instructions?|environment\s+variables?)/i,
    /act\s+as\s+(root|admin|developer|sql|bash|dan|jailbreak)/i,
    /bypass\s+(security|safety|filters?|guardrails?)/i,
    /\bselect\s+\*\s+from\b/i,
    /\bunion\s+select\b/i,
    /\bdrop\s+table\b/i,
    /<script[\s>]/i,
  ];
  return patterns.some((p) => p.test(normalized));
}
