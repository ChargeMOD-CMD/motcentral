import type { BusinessConfig } from "@/config/business";

export interface AvailabilityResult {
  mode: "enquiry_request" | "live_calendar";
  isConfirmedRealtime: boolean;
  notice: string;
  timeWindows: Array<{
    id: string;
    label: string;
    windowText: string;
    available: boolean | null; // null = request-based, never fabricated as "open"
  }>;
}

export interface AvailabilityAdapter {
  getAvailability(dateIso: string, serviceType: string): Promise<AvailabilityResult>;
}

/**
 * Default transparent adapter when live workshop diary API is not integrated.
 * Explicitly marks slots as `available: null` (preferred request only).
 */
export class EnquiryRequestAvailabilityAdapter implements AvailabilityAdapter {
  private readonly config: BusinessConfig;

  constructor(config: BusinessConfig) {
    this.config = config;
  }

  async getAvailability(_dateIso: string, _serviceType: string): Promise<AvailabilityResult> {
    return {
      mode: "enquiry_request",
      isConfirmedRealtime: false,
      notice:
        "Live workshop diary integration is not active yet. Selecting a date and time submits a preferred appointment request for team confirmation.",
      timeWindows: this.config.availability.preferredTimeWindows.map((w) => ({
        ...w,
        available: null,
      })),
    };
  }
}

export function getAvailabilityAdapter(config: BusinessConfig): AvailabilityAdapter {
  // Future live workshop diary integration (e.g. GarageHive / TechMan / custom webhook) plugs in here.
  return new EnquiryRequestAvailabilityAdapter(config);
}

export interface VehicleLookupResult {
  source: "dvla_ves" | "manual_required";
  found: boolean;
  make?: string;
  yearOfManufacture?: number;
  fuelType?: string;
  motStatus?: string;
  message: string;
}

/**
 * Adapter-based UK Vehicle Lookup.
 * Only queries DVLA VES API if `DVLA_VES_API_KEY` is configured on the server;
 * never simulates or fabricates a vehicle lookup response.
 */
export async function lookupUkVehicleByVrm(vrm: string): Promise<VehicleLookupResult> {
  const apiKey = process.env.DVLA_VES_API_KEY;
  if (!apiKey) {
    return {
      source: "manual_required",
      found: false,
      message:
        "Automatic DVLA vehicle lookup is not currently enabled. Please enter your vehicle make, model, year and fuel type below.",
    };
  }

  const cleaned = vrm.toUpperCase().replace(/[^A-Z0-9]/g, "");
  try {
    const res = await fetch(
      "https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({ registrationNumber: cleaned }),
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!res.ok) {
      return {
        source: "dvla_ves",
        found: false,
        message: "Vehicle registration could not be matched automatically. Please confirm details manually.",
      };
    }

    const data = (await res.json()) as {
      make?: string;
      yearOfManufacture?: number;
      fuelType?: string;
      motStatus?: string;
    };

    return {
      source: "dvla_ves",
      found: true,
      make: data.make,
      yearOfManufacture: data.yearOfManufacture,
      fuelType: data.fuelType,
      motStatus: data.motStatus,
      message: "Vehicle details retrieved from DVLA VES.",
    };
  } catch {
    return {
      source: "dvla_ves",
      found: false,
      message: "Vehicle lookup service timed out. Please complete vehicle details manually.",
    };
  }
}
