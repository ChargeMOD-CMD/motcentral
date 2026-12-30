/**
 * Official UK GOV.UK MOT Regulatory Reference Dataset.
 * Verified against GOV.UK guidance (England, Scotland & Wales via DVSA;
 * Northern Ireland exceptions via DVA / nidirect.gov.uk).
 */

export const GOV_UK_LINKS = {
  gettingAnMot: "https://www.gov.uk/getting-an-mot",
  bookingAnMot: "https://www.gov.uk/getting-an-mot/booking-an-mot",
  motTestFees: "https://www.gov.uk/getting-an-mot/mot-test-fees",
  theMotTest: "https://www.gov.uk/getting-an-mot/the-mot-test",
  afterTheTest: "https://www.gov.uk/getting-an-mot/after-the-test",
  retests: "https://www.gov.uk/getting-an-mot/retests",
  appeals: "https://www.gov.uk/getting-an-mot/problems-with-your-test-result",
  exemptions: "https://www.gov.uk/getting-an-mot/vehicles-exempt-from-mot",
  checkHistory: "https://www.gov.uk/check-mot-history",
  nidirectMot: "https://www.nidirect.gov.uk/information-and-services/motoring/mot-and-vehicle-testing",
} as const;

export interface StatutoryFeeRow {
  vehicleClass: string;
  description: string;
  maximumFeeGbp: string;
}

export const STATUTORY_MOT_MAX_FEES: StatutoryFeeRow[] = [
  {
    vehicleClass: "Class 1 & 2",
    description: "Standard motorcycles (up to 200cc and over 200cc, without sidecar)",
    maximumFeeGbp: "£29.65",
  },
  {
    vehicleClass: "Class 1 & 2 (Sidecar)",
    description: "Motorcycles fitted with a sidecar",
    maximumFeeGbp: "£37.80",
  },
  {
    vehicleClass: "Class 4",
    description:
      "Standard cars (up to 8 passenger seats), motor caravans, quads, 3-wheeled vehicles over 450kg unladen weight, goods vehicles up to 3,000kg design gross weight",
    maximumFeeGbp: "£54.85",
  },
  {
    vehicleClass: "Class 4 (9–12 seats)",
    description: "Private passenger vehicles and ambulances with 9 to 12 passenger seats",
    maximumFeeGbp: "£57.30",
  },
  {
    vehicleClass: "Class 4A",
    description: "Class 4 vehicles (9 to 12 passenger seats) requiring a seat belt installation check",
    maximumFeeGbp: "£64.00",
  },
  {
    vehicleClass: "Class 5 (13–16 seats)",
    description: "Private passenger vehicles and ambulances with 13 to 16 passenger seats",
    maximumFeeGbp: "£59.55",
  },
  {
    vehicleClass: "Class 5 (>16 seats)",
    description: "Private passenger vehicles, ambulances (>16 seats) and playbuses",
    maximumFeeGbp: "£80.65",
  },
  {
    vehicleClass: "Class 5A",
    description: "Class 5 vehicles requiring a seat belt installation check (13–16 seats / >16 seats)",
    maximumFeeGbp: "£80.50 / £124.50",
  },
  {
    vehicleClass: "Class 7",
    description:
      "Goods vehicles over 3,000kg up to 3,500kg design gross weight (and eligible zero-emission vans 3,501kg–4,250kg)",
    maximumFeeGbp: "£58.60",
  },
];

export interface InspectionZone {
  id: string;
  zone: string;
  summary: string;
  items: string[];
}

export const MOT_INSPECTION_ZONES: InspectionZone[] = [
  {
    id: "interior",
    zone: "Interior & Driver Controls",
    summary: "Cabin safety restraints, visibility, controls and statutory dashboard warning lamps.",
    items: [
      "Seats and seatbelts (security, webbing condition, latching and pretensioners)",
      "Mandatory dashboard warning lamps (airbags, ABS, ESC, electronic parking brake)",
      "Windscreen condition, wipers and washers for an unobstructed driver view",
      "Steering wheel security, column play, brake pedal travel and horn",
      "Doors, latches and interior/exterior mirrors",
    ],
  },
  {
    id: "exterior",
    zone: "Exterior, Lamps, Wheels & Tyres",
    summary: "Lighting alignment, bodywork integrity and legal tyre safety margins.",
    items: [
      "Headlamps, indicators, brake lights, fog lights, reflectors and headlamp beam aim",
      "Registration plates (legibility, character spacing, condition and secure fixing)",
      "Wheels and tyres (condition, security, load/size suitability and 1.6mm minimum car tread depth)",
      "Vehicle structure and bodywork checked for sharp edges or excessive corrosion in prescribed areas",
      "Towbar security and 13-pin electrical socket checks (where fitted)",
    ],
  },
  {
    id: "under-bonnet",
    zone: "Under-Bonnet Inspection",
    summary: "Accessible safety-critical reservoirs, pipework and structural mounts.",
    items: [
      "Brake master cylinder, servo unit and visible fluid reservoirs",
      "Fuel lines, manifolds and exhaust pipework for security or leaks",
      "Power steering reservoir and mechanical linkage integrity",
      "Engine mountings and under-bonnet structural integrity",
    ],
  },
  {
    id: "under-vehicle",
    zone: "Under-Vehicle & Suspension",
    summary: "Structural underside, suspension geometry, drive shafts and brake hydraulics.",
    items: [
      "Steering arms, joints, ball joints, bushes and shock absorbers",
      "Brake pipes, hoses, cables, callipers, discs and drums for wear or leaks",
      "Drive shafts, CV joints and boots; wheel bearings for excessive play",
      "Complete exhaust system integrity and fuel tank security",
    ],
  },
  {
    id: "emissions-brakes",
    zone: "Emissions & Brake Performance",
    summary: "Objective mechanical efficiency and tailpipe environmental testing.",
    items: [
      "Rolling-road brake tester (or decelerometer) measuring braking efficiency and axle balance",
      "Exhaust emissions testing matched to vehicle age and fuel type (petrol, diesel, hybrid)",
      "Diesel particulate filter (DPF) / catalytic converter presence and visible smoke checks",
    ],
  },
];

export const MOT_OUTCOMES = [
  {
    category: "Dangerous Defect",
    outcome: "Fail",
    severityColor: "red",
    drivingRule:
      "You CANNOT drive the vehicle away from the test centre. Driving with a dangerous defect risks a fine of up to £2,500, penalty points and a driving ban.",
    detail: "Poses a direct and immediate risk to road safety or causes serious environmental harm.",
  },
  {
    category: "Major Defect",
    outcome: "Fail",
    severityColor: "orange",
    drivingRule:
      "Fails the MOT. You may only drive it away if your previous MOT certificate is still valid, no dangerous defects were found, and the vehicle remains roadworthy — or directly to a pre-arranged repair/MOT appointment.",
    detail: "Could affect vehicle safety, put other road users at risk or impact the environment.",
  },
  {
    category: "Minor Defect",
    outcome: "Pass",
    severityColor: "blue",
    drivingRule: "Vehicle passes the MOT, though the defect is recorded and should be repaired promptly.",
    detail: "Does not currently pose a significant safety or environmental risk.",
  },
  {
    category: "Advisory",
    outcome: "Pass",
    severityColor: "slate",
    drivingRule: "Vehicle passes. Advisories highlight wear to monitor before your next inspection.",
    detail: "Not a formal failure today, but components (e.g., tyres or pads) are approaching wear limits.",
  },
] as const;

export const MOT_RETEST_RULES = [
  {
    scenario: "Left at original test station for repairs & retested within 10 working days",
    retestType: "Partial retest",
    feeRule: "No retest fee",
  },
  {
    scenario: "Taken away and returned before the end of the next working day (minor eligible items only)",
    retestType: "Partial retest (eligible minor items)",
    feeRule: "No retest fee",
  },
  {
    scenario: "Taken away for repairs and returned to the same station within 10 working days",
    retestType: "Partial retest",
    feeRule: "Partial retest fee may apply (capped below full test fee)",
  },
  {
    scenario: "Returned after 10 working days or taken to a different testing station",
    retestType: "Full MOT test required",
    feeRule: "Full MOT test fee applies",
  },
] as const;

export const OFFICIAL_GUIDANCE_NOTE =
  "Official MOT guidance is provided for general information. Please refer to GOV.UK for the latest requirements.";
