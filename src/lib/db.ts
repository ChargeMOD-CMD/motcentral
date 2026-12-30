import { accessSync, constants, mkdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { DatabaseSync as DatabaseSyncType, SQLInputValue } from "node:sqlite";
import { neon } from "@neondatabase/serverless";
import {
  defaultBusinessConfig,
  type BusinessConfig,
} from "@/config/business";
import { GOV_UK_LINKS } from "@/data/motGuidance";
import { hashPassword } from "@/lib/security";

export interface ServiceRecord {
  id: number;
  slug: string;
  category: "mot" | "servicing" | "repairs";
  title: string;
  short_description: string;
  full_description: string;
  benefits_json: string;
  included_json: string;
  price_display: string;
  price_pence: number | null;
  image_path: string;
  enabled: number;
  requires_dvsa: number;
  sort_order: number;
  updated_at: string;
}

export interface FaqRecord {
  id: number;
  category: string;
  question: string;
  answer: string;
  official_link_label: string | null;
  official_link_url: string | null;
  sort_order: number;
  published: number;
  updated_at: string;
}

export interface KnowledgeEntryRecord {
  id: number;
  title: string;
  category: string;
  content: string;
  source_type: "official_govuk" | "business_verified" | "faq";
  source_url: string | null;
  enabled: number;
  updated_at: string;
}

export interface BookingRecord {
  id: number;
  reference_number: string;
  service_type: string;
  service_subtype: string;
  vrm: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: number;
  fuel_type: string;
  mileage: string;
  issue_description: string;
  additional_notes: string;
  preferred_date: string;
  preferred_time_window: string;
  availability_mode: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_notes: string;
  privacy_accepted: number;
  marketing_opt_in: number;
  status: string;
  internal_notes: string;
  payload_hash: string;
  created_at: string;
  updated_at: string;
}

export interface ContactEnquiryRecord {
  id: number;
  reference_number: string;
  full_name: string;
  email: string;
  phone: string;
  vrm: string;
  subject: string;
  message: string;
  privacy_accepted: number;
  marketing_opt_in: number;
  status: string;
  internal_notes: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUserRecord {
  id: number;
  email: string;
  name: string;
  role: string;
  password_hash: string;
  mfa_enabled: number;
  created_at: string;
  last_login_at: string | null;
}

export interface SecurityEventRecord {
  id: number;
  event_type: string;
  severity: "info" | "warn" | "high";
  route: string;
  ip_hash: string;
  summary: string;
  correlation_id: string;
  created_at: string;
}

export interface ExecuteResult {
  rowCount: number;
  rows: Array<Record<string, unknown>>;
}

export interface AppDatabase {
  dialect: "postgres" | "sqlite";
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[]
  ): Promise<T | undefined>;
  execute(sql: string, params?: unknown[]): Promise<ExecuteResult>;
}

let dbClientPromise: Promise<AppDatabase> | null = null;
let cachedConfig: BusinessConfig | null = null;
let cachedConfigAt = 0;
const CONFIG_CACHE_TTL_MS = 2_500;

function getPostgresConnectionUrl(): string | null {
  const candidate =
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.NEON_DATABASE_URL ||
    "";
  const trimmed = candidate.trim();
  if (trimmed.startsWith("postgres://") || trimmed.startsWith("postgresql://")) {
    return trimmed;
  }
  return null;
}

/**
 * Load Node's built-in `node:sqlite` via `process.getBuiltinModule` so both
 * Turbopack (`next dev`) and Webpack (`next build`) resolve it natively at
 * runtime without static CommonJS external resolution errors.
 */
function loadSqlite(): typeof import("node:sqlite") {
  if (typeof process.getBuiltinModule !== "function") {
    throw new Error(
      "process.getBuiltinModule is unavailable; Node.js 22.5+ is required for node:sqlite."
    );
  }
  const sqlite = process.getBuiltinModule("node:sqlite");
  if (!sqlite) {
    throw new Error(
      "Built-in module 'node:sqlite' could not be loaded. Ensure Node.js 22.5+ (or 24+) is active."
    );
  }
  return sqlite;
}

function isReadOnlyServerlessEnv(): boolean {
  return Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      process.env.NOW_REGION
  );
}

function openSqliteWithFallback(): DatabaseSyncType {
  const { DatabaseSync } = loadSqlite();
  const candidates: string[] = [];

  if (process.env.SQLITE_DB_PATH) {
    candidates.push(path.resolve(process.cwd(), process.env.SQLITE_DB_PATH));
  }

  if (isReadOnlyServerlessEnv()) {
    candidates.push(path.join(os.tmpdir(), "motcentral.db"));
  } else {
    candidates.push(path.resolve(process.cwd(), "./data/motcentral.db"));
    candidates.push(path.join(os.tmpdir(), "motcentral.db"));
  }

  for (const candidate of candidates) {
    try {
      const dir = path.dirname(candidate);
      mkdirSync(dir, { recursive: true });
      accessSync(dir, constants.W_OK);
      const db = new DatabaseSync(candidate);
      try {
        db.exec("PRAGMA journal_mode = WAL;");
      } catch {
        db.exec("PRAGMA journal_mode = DELETE;");
      }
      db.exec("PRAGMA foreign_keys = ON;");
      return db;
    } catch {
      // Fall back to next writable path (e.g. /tmp on serverless environments)
    }
  }

  const memDb = new DatabaseSync(":memory:");
  memDb.exec("PRAGMA foreign_keys = ON;");
  return memDb;
}

/**
 * Translates Postgres numbered placeholders (`$1`, `$2`, ...) outside single-quoted
 * string literals into positional `?` placeholders for SQLite fallback execution.
 */
function translatePgToSqlite(
  sql: string,
  params: unknown[]
): { sql: string; params: SQLInputValue[] } {
  const ordered: SQLInputValue[] = [];
  let out = "";
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i]!;
    if (ch === "'") {
      if (inSingleQuote && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      out += ch;
      continue;
    }

    if (!inSingleQuote && ch === "$") {
      let j = i + 1;
      while (j < sql.length && sql[j]! >= "0" && sql[j]! <= "9") {
        j++;
      }
      if (j > i + 1) {
        const paramIndex = Number(sql.slice(i + 1, j)) - 1;
        const val = params[paramIndex];
        ordered.push((val === undefined ? null : val) as SQLInputValue);
        out += "?";
        i = j - 1;
        continue;
      }
    }

    out += ch;
  }

  return { sql: out, params: ordered };
}

function createSqliteClient(rawDb: DatabaseSyncType): AppDatabase {
  return {
    dialect: "sqlite",
    async query<T = Record<string, unknown>>(
      sql: string,
      params: unknown[] = []
    ): Promise<T[]> {
      const translated = translatePgToSqlite(sql, params);
      const rows = rawDb.prepare(translated.sql).all(...translated.params);
      return toPlainRows<T>(rows);
    },
    async queryOne<T = Record<string, unknown>>(
      sql: string,
      params: unknown[] = []
    ): Promise<T | undefined> {
      const translated = translatePgToSqlite(sql, params);
      const row = rawDb.prepare(translated.sql).get(...translated.params);
      return row ? ({ ...(row as Record<string, unknown>) } as T) : undefined;
    },
    async execute(sql: string, params: unknown[] = []): Promise<ExecuteResult> {
      const translated = translatePgToSqlite(sql, params);
      const upper = translated.sql.trim().toUpperCase();
      if (
        upper.startsWith("SELECT") ||
        upper.startsWith("WITH") ||
        /\bRETURNING\b/i.test(translated.sql)
      ) {
        const rows = toPlainRows<Record<string, unknown>>(
          rawDb.prepare(translated.sql).all(...translated.params)
        );
        return { rowCount: rows.length, rows };
      }
      const res = rawDb.prepare(translated.sql).run(...translated.params);
      return { rowCount: Number(res.changes ?? 0), rows: [] };
    },
  };
}

function createPostgresClient(connectionUrl: string): AppDatabase {
  const sqlClient = neon(connectionUrl, { fullResults: true });

  return {
    dialect: "postgres",
    async query<T = Record<string, unknown>>(
      sql: string,
      params: unknown[] = []
    ): Promise<T[]> {
      const result = await sqlClient.query(sql, params);
      return toPlainRows<T>(result.rows);
    },
    async queryOne<T = Record<string, unknown>>(
      sql: string,
      params: unknown[] = []
    ): Promise<T | undefined> {
      const result = await sqlClient.query(sql, params);
      const first = result.rows[0];
      return first ? ({ ...(first as Record<string, unknown>) } as T) : undefined;
    },
    async execute(sql: string, params: unknown[] = []): Promise<ExecuteResult> {
      const result = await sqlClient.query(sql, params);
      const rows = toPlainRows<Record<string, unknown>>(result.rows);
      return {
        rowCount: Number(result.rowCount ?? rows.length ?? 0),
        rows,
      };
    },
  };
}

const POSTGRES_SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    reference_number TEXT NOT NULL UNIQUE,
    service_type TEXT NOT NULL,
    service_subtype TEXT NOT NULL,
    vrm TEXT NOT NULL,
    vehicle_make TEXT NOT NULL,
    vehicle_model TEXT NOT NULL,
    vehicle_year INTEGER NOT NULL,
    fuel_type TEXT NOT NULL,
    mileage TEXT NOT NULL DEFAULT '',
    issue_description TEXT NOT NULL DEFAULT '',
    additional_notes TEXT NOT NULL DEFAULT '',
    preferred_date TEXT NOT NULL,
    preferred_time_window TEXT NOT NULL,
    availability_mode TEXT NOT NULL DEFAULT 'enquiry_request',
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_notes TEXT NOT NULL DEFAULT '',
    privacy_accepted INTEGER NOT NULL DEFAULT 1,
    marketing_opt_in INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'New Request',
    internal_notes TEXT NOT NULL DEFAULT '',
    payload_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_ref ON bookings(reference_number)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status)`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_hash_created ON bookings(payload_hash, created_at)`,
  `CREATE TABLE IF NOT EXISTS contact_enquiries (
    id SERIAL PRIMARY KEY,
    reference_number TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    vrm TEXT NOT NULL DEFAULT '',
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    privacy_accepted INTEGER NOT NULL DEFAULT 1,
    marketing_opt_in INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'New',
    internal_notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS services (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    short_description TEXT NOT NULL,
    full_description TEXT NOT NULL,
    benefits_json TEXT NOT NULL,
    included_json TEXT NOT NULL,
    price_display TEXT NOT NULL,
    price_pence INTEGER,
    image_path TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    requires_dvsa INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS faqs (
    id SERIAL PRIMARY KEY,
    category TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    official_link_label TEXT,
    official_link_url TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS knowledge_entries (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    content TEXT NOT NULL,
    source_type TEXT NOT NULL,
    source_url TEXT,
    enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS business_settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    password_hash TEXT NOT NULL,
    mfa_enabled INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    last_login_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    ip_hash TEXT NOT NULL,
    user_agent_summary TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_admin_sessions_token ON admin_sessions(token_hash)`,
  `CREATE TABLE IF NOT EXISTS security_events (
    id SERIAL PRIMARY KEY,
    event_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    route TEXT NOT NULL,
    ip_hash TEXT NOT NULL,
    summary TEXT NOT NULL,
    correlation_id TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS chat_audit_logs (
    id SERIAL PRIMARY KEY,
    session_hash TEXT NOT NULL,
    mode TEXT NOT NULL,
    blocked_injection INTEGER NOT NULL DEFAULT 0,
    message_length INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )`,
];

function ensureSqliteSchema(rawDb: DatabaseSyncType): void {
  rawDb.exec(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      service_type TEXT NOT NULL,
      service_subtype TEXT NOT NULL,
      vrm TEXT NOT NULL,
      vehicle_make TEXT NOT NULL,
      vehicle_model TEXT NOT NULL,
      vehicle_year INTEGER NOT NULL,
      fuel_type TEXT NOT NULL,
      mileage TEXT NOT NULL DEFAULT '',
      issue_description TEXT NOT NULL DEFAULT '',
      additional_notes TEXT NOT NULL DEFAULT '',
      preferred_date TEXT NOT NULL,
      preferred_time_window TEXT NOT NULL,
      availability_mode TEXT NOT NULL DEFAULT 'enquiry_request',
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_notes TEXT NOT NULL DEFAULT '',
      privacy_accepted INTEGER NOT NULL DEFAULT 1,
      marketing_opt_in INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'New Request',
      internal_notes TEXT NOT NULL DEFAULT '',
      payload_hash TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_ref ON bookings(reference_number);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_bookings_hash_created ON bookings(payload_hash, created_at);

    CREATE TABLE IF NOT EXISTS contact_enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_number TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      vrm TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      privacy_accepted INTEGER NOT NULL DEFAULT 1,
      marketing_opt_in INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'New',
      internal_notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      short_description TEXT NOT NULL,
      full_description TEXT NOT NULL,
      benefits_json TEXT NOT NULL,
      included_json TEXT NOT NULL,
      price_display TEXT NOT NULL,
      price_pence INTEGER,
      image_path TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      requires_dvsa INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      official_link_label TEXT,
      official_link_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      published INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS knowledge_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      content TEXT NOT NULL,
      source_type TEXT NOT NULL,
      source_url TEXT,
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS business_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      password_hash TEXT NOT NULL,
      mfa_enabled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_login_at TEXT
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      ip_hash TEXT NOT NULL,
      user_agent_summary TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES admin_users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS security_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      severity TEXT NOT NULL,
      route TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      summary TEXT NOT NULL,
      correlation_id TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_hash TEXT NOT NULL,
      mode TEXT NOT NULL,
      blocked_injection INTEGER NOT NULL DEFAULT 0,
      message_length INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

async function seedInitialData(db: AppDatabase): Promise<void> {
  const now = new Date().toISOString();

  // Single-roundtrip seed status check
  const counts = await db.queryOne<{
    s: number | string;
    f: number | string;
    k: number | string;
    b: number | string;
    a: number | string;
  }>(
    `SELECT
      (SELECT COUNT(*) FROM services) AS s,
      (SELECT COUNT(*) FROM faqs) AS f,
      (SELECT COUNT(*) FROM knowledge_entries) AS k,
      (SELECT COUNT(*) FROM business_settings) AS b,
      (SELECT COUNT(*) FROM admin_users) AS a`
  );

  const serviceCount = Number(counts?.s ?? 0);
  const faqCount = Number(counts?.f ?? 0);
  const kbCount = Number(counts?.k ?? 0);
  const cfgCount = Number(counts?.b ?? 0);
  const adminCount = Number(counts?.a ?? 0);

  if (serviceCount > 0 && faqCount > 0 && kbCount > 0 && cfgCount > 0 && adminCount > 0) {
    return;
  }

  // 1. Seed default services if empty
  if (serviceCount === 0) {
    const seedServices: Array<{
      slug: string;
      category: "mot" | "servicing" | "repairs";
      title: string;
      shortDesc: string;
      fullDesc: string;
      benefits: string[];
      included: string[];
      priceDisplay: string;
      image: string;
      requiresDvsa: number;
      sort: number;
    }> = [
      {
        slug: "mot-inspection-preparation",
        category: "mot",
        title: "MOT Testing & Pre-MOT Support",
        shortDesc:
          "Structured pre-MOT safety checks, MOT preparation, and official MOT test enquiries subject to verified DVSA station authorisation.",
        fullDesc:
          "We help UK motorists prepare their vehicle against GOV.UK road safety and environmental standards—covering lighting, tyres, brakes, suspension, visibility and emissions. Official MOT testing is only performed by an authorised DVSA testing station for confirmed vehicle classes.",
        benefits: [
          "Inspection focus aligned with GOV.UK statutory safety standards",
          "Clear explanation of dangerous, major, minor and advisory findings",
          "Transparent estimates before any remedial repair work proceeds",
          "Guidance on preserving your MOT anniversary date (up to one month minus a day early)",
        ],
        included: [
          "Exterior lamps, headlamp aim check & registration plate legibility",
          "Tyre tread depth (1.6mm minimum for cars), sidewall & wheel inspection",
          "Brake pad, disc, pipe & parking brake operation review",
          "Steering, suspension joints, shock absorbers & exhaust security",
          "Wipers, washers, windscreen vision zone & dashboard warning lamp check",
        ],
        priceDisplay:
          "Workshop MOT fee pending confirmation (GOV.UK Class 4 statutory max £54.85)",
        image: "/images/workshop/reception-workshop-interior.jpg",
        requiresDvsa: 1,
        sort: 1,
      },
      {
        slug: "interim-service",
        category: "servicing",
        title: "Interim Service",
        shortDesc:
          "Essential 6-month or high-mileage maintenance covering engine oil, oil filter, safety fluids and core roadworthiness checks.",
        fullDesc:
          "Designed for drivers covering higher annual mileage or seeking mid-year peace of mind between annual services. An Interim Service inspects safety-critical wear items alongside fresh engine oil and filter replacement.",
        benefits: [
          "Supports engine longevity and clean lubrication between annual intervals",
          "Early visibility of brake, tyre and fluid wear before MOT due dates",
          "Clear written checklist and itemised estimate for any advisories",
        ],
        included: [
          "Engine oil drain & replacement (specification matched to vehicle)",
          "Oil filter replacement & sump plug washer check",
          "Brake fluid, coolant, power steering & screenwash level checks",
          "Tyre tread, pressure & visual brake pad/disc assessment",
          "Exterior lighting, wipers, battery condition & under-bonnet leak check",
        ],
        priceDisplay: "Quote on enquiry (owner pricing pending)",
        image: "/images/workshop/engine-diagnostics.jpg",
        requiresDvsa: 0,
        sort: 2,
      },
      {
        slug: "full-service",
        category: "servicing",
        title: "Full Service",
        shortDesc:
          "Comprehensive annual vehicle servicing covering filters, fluids, braking, steering, suspension and diagnostic system health.",
        fullDesc:
          "Our annual Full Service goes well beyond a statutory MOT safety test—inspecting internal service items, replacing key filtration components, and verifying mechanical and electronic health across the vehicle.",
        benefits: [
          "Covers mechanical maintenance items outside the scope of an MOT test",
          "Helps reduce unexpected breakdown risks and protects fuel efficiency",
          "Includes diagnostic fault-code health scan and service light reset",
        ],
        included: [
          "Engine oil & oil filter replacement",
          "Air filter inspection/replacement & cabin pollen filter check",
          "Full underbody steering, suspension, driveshaft & exhaust inspection",
          "Wheels-off visual brake inspection & brake fluid condition test",
          "Battery load test, alternator charging check & OBD fault-code scan",
        ],
        priceDisplay: "Quote on enquiry (owner pricing pending)",
        image: "/images/workshop/reception-workshop-interior.jpg",
        requiresDvsa: 0,
        sort: 3,
      },
      {
        slug: "major-service",
        category: "servicing",
        title: "Major Service",
        shortDesc:
          "In-depth multi-year maintenance schedule including full filtration, spark plugs or fuel filters (where applicable), and fluid renewal checks.",
        fullDesc:
          "Recommended typically every 24 months or 24,000 miles depending on manufacturer schedule. Addresses longer-interval service items alongside full mechanical inspection.",
        benefits: [
          "Comprehensive inspection for long-term mechanical reliability",
          "Covers longer-interval consumables such as cabin filters, fuel/spark components",
          "Itemised workshop findings before any additional work is authorised",
        ],
        included: [
          "All Full Service items plus cabin pollen & air filter renewal",
          "Spark plug replacement (petrol, where due) or fuel filter inspection (diesel)",
          "Brake fluid moisture test & scheduled fluid renewal guidance",
          "Cooling system pressure & antifreeze strength verification",
          "Transmission/drivetrain visual leak inspection & road-test evaluation",
        ],
        priceDisplay: "Quote on enquiry (owner pricing pending)",
        image: "/images/workshop/engine-diagnostics.jpg",
        requiresDvsa: 0,
        sort: 4,
      },
      {
        slug: "manufacturer-specific-service",
        category: "servicing",
        title: "Manufacturer-Specific Service",
        shortDesc:
          "Servicing carried out to your vehicle manufacturer's mileage and age schedule using appropriate parts and fluid specifications.",
        fullDesc:
          "Built around official manufacturer maintenance schedules for modern petrol, diesel and hybrid vehicles—keeping service schedules tailored to exact OEM intervals.",
        benefits: [
          "Tailored to your vehicle's exact age, mileage and engine code schedule",
          "Appropriate OEM-grade lubricants and service parts upon confirmation",
          "Transparent pricing quote provided before booking confirmation",
        ],
        included: [
          "Schedule lookup matched to make, model, year & mileage",
          "Specified OEM-grade engine oil and filter replacements",
          "Manufacturer-mandated safety & electronic health checks",
          "Service indicator reset & digital/stamped service record update",
        ],
        priceDisplay: "Tailored quote on enquiry",
        image: "/images/workshop/reception-workshop-interior.jpg",
        requiresDvsa: 0,
        sort: 5,
      },
      {
        slug: "ev-hybrid-servicing",
        category: "servicing",
        title: "Electric & Hybrid Vehicle Servicing",
        shortDesc:
          "Dedicated inspection and maintenance enquiry for hybrid and battery-electric vehicles (subject to technician confirmation).",
        fullDesc:
          "High-voltage hybrid and electric vehicles require tailored inspection protocols covering thermal management fluids, regenerative braking wear, reduction-gear checks and high-voltage cable routing inspection.",
        benefits: [
          "Focuses on EV-specific wear areas such as brake corrosion & suspension load",
          "Checks coolant loops, cabin filtration and 12V auxiliary battery health",
          "Workshop availability confirmed by enquiry based on vehicle model",
        ],
        included: [
          "12V auxiliary battery & charging port visual inspection",
          "High-voltage orange cabling & undertray protection visual check",
          "Thermal coolant levels, brake fluid condition & brake calliper slide check",
          "Tyre load rating, uneven wear check & diagnostic health readout",
        ],
        priceDisplay: "Quote on enquiry (confirm model & capability)",
        image: "/images/workshop/engine-diagnostics.jpg",
        requiresDvsa: 0,
        sort: 6,
      },
      {
        slug: "general-vehicle-repairs",
        category: "repairs",
        title: "General Vehicle Repairs",
        shortDesc:
          "Mechanical repairs from MOT failure rectification to cooling, clutch, timing and drivetrain troubleshooting.",
        fullDesc:
          "Whether your vehicle has failed its MOT or developed an unexpected mechanical fault, we investigate the root cause and provide a clear, itemised repair estimate prior to commencing work.",
        benefits: [
          "Root-cause mechanical investigation rather than guesswork",
          "Clear written estimate and customer approval before repairs start",
          "Supports MOT failure rectification and advisory prevention",
        ],
        included: [
          "Initial fault inspection & technician assessment",
          "Itemised parts and labour repair quotation",
          "Post-repair functional verification and roadworthiness check",
        ],
        priceDisplay: "Estimate after inspection",
        image: "/images/workshop/reception-workshop-interior.jpg",
        requiresDvsa: 0,
        sort: 7,
      },
      {
        slug: "brake-inspection-repairs",
        category: "repairs",
        title: "Brake Inspection & Repairs",
        shortDesc:
          "Inspection and replacement of brake pads, discs, callipers, hoses, ABS sensors and hydraulic brake fluid.",
        fullDesc:
          "Braking performance is critical to everyday safety and a frequent reason for MOT failures. We inspect friction material, disc thickness, hydraulic lines, callipers and electronic parking brake actuators.",
        benefits: [
          "Addresses vibration, pulling, squealing or MOT brake imbalances",
          "Checks hydraulic integrity and brake fluid boiling-point condition",
          "Transparent component-by-component assessment",
        ],
        included: [
          "Pad & disc thickness measurement and run-out inspection",
          "Calliper piston & slider pin freedom check",
          "Flexible hose, rigid brake pipe & wheel cylinder leak check",
          "Brake fluid moisture testing & system bleed where required",
        ],
        priceDisplay: "Estimate after inspection",
        image: "/images/workshop/engine-diagnostics.jpg",
        requiresDvsa: 0,
        sort: 8,
      },
      {
        slug: "tyre-services",
        category: "repairs",
        title: "Tyre Services",
        shortDesc:
          "Tyre condition inspections, puncture assessments, replacements, balancing and valve checks for UK road legality.",
        fullDesc:
          "UK law requires a minimum tread depth of 1.6mm across the central three-quarters of the breadth of the tread around the entire circumference for cars. We inspect tyres for tread wear, sidewall bulges, cuts and pressure loss.",
        benefits: [
          "Protects stopping distances, wet-weather grip and MOT compliance",
          "Identifies uneven wear patterns pointing to alignment or suspension issues",
          "Balanced fitment and valve stem inspection",
        ],
        included: [
          "Multi-point tread depth measurement across inner, centre and outer shoulders",
          "Sidewall & bead integrity check for bulges, cords or cracking",
          "Tyre supply enquiry matched to vehicle load & speed rating",
          "Wheel balancing & valve inspection",
        ],
        priceDisplay: "Quote by tyre size",
        image: "/images/workshop/reception-workshop-interior.jpg",
        requiresDvsa: 0,
        sort: 9,
      },
      {
        slug: "suspension-and-steering",
        category: "repairs",
        title: "Suspension & Steering",
        shortDesc:
          "Diagnosis and repair of coil springs, shock absorbers, wishbones, track rod ends, bushes and wheel bearings.",
        fullDesc:
          "UK road surfaces place heavy demand on springs, dampers and ball joints. We diagnose knocking noises, steering play, uneven tyre wear and MOT suspension advisories.",
        benefits: [
          "Restores predictable cornering stability and ride composure",
          "Prevents premature tyre wear and MOT major defects",
          "Thorough play-detection on bushes, ball joints and bearings",
        ],
        included: [
          "Coil spring fracture & shock absorber leak inspection",
          "Control arm bushes, anti-roll bar drop links & ball joint play check",
          "Steering rack gaiters, track rod ends & power steering inspection",
          "Wheel bearing noise and play assessment",
        ],
        priceDisplay: "Estimate after inspection",
        image: "/images/workshop/engine-diagnostics.jpg",
        requiresDvsa: 0,
        sort: 10,
      },
      {
        slug: "engine-diagnostics",
        category: "repairs",
        title: "Engine Diagnostics",
        shortDesc:
          "Dealer-level OBD fault-code scanning, live sensor data analysis, warning-light troubleshooting and electrical diagnostics.",
        fullDesc:
          "An illuminated Engine Management, ABS, DPF or Airbag warning light will often cause an MOT failure. We combine diagnostic code reading with live sensor waveform and mechanical testing to pinpoint faults accurately.",
        benefits: [
          "Goes beyond basic code reading to verify real sensor & wiring faults",
          "Helps resolve warning lamps prior to MOT inspection",
          "Clear explanation of diagnostic findings and next steps",
        ],
        included: [
          "Full-vehicle ECU module scan & freeze-frame data retrieval",
          "Live fuel-trim, boost, O2, EGR & DPF pressure telemetry review",
          "Sensor continuity, vacuum leak & ignition troubleshooting",
          "Written diagnostic summary and repair recommendation",
        ],
        priceDisplay: "Quote on enquiry",
        image: "/images/workshop/engine-diagnostics.jpg",
        requiresDvsa: 0,
        sort: 11,
      },
      {
        slug: "battery-electrical-repairs",
        category: "repairs",
        title: "Battery & Electrical Repairs",
        shortDesc:
          "12V/AGM/EFB battery testing and replacement, alternators, starter motors, lighting circuits and parasitic drain checks.",
        fullDesc:
          "Modern vehicles rely heavily on stable charging and battery health—especially start-stop AGM/EFB systems. We test battery cranking health, alternator ripple/output and lighting fault circuits.",
        benefits: [
          "Prevents cold-weather non-start failures and erratic module faults",
          "Correct battery specification and BMS coding where required",
          "Resolves headlamp, brake light and indicator faults before MOT",
        ],
        included: [
          "Conductance & load testing for standard, EFB and AGM batteries",
          "Alternator charging voltage & starter draw analysis",
          "Exterior lamp wiring, earth point & relay troubleshooting",
          "Battery Management System (BMS) registration where supported",
        ],
        priceDisplay: "Estimate after test",
        image: "/images/workshop/engine-diagnostics.jpg",
        requiresDvsa: 0,
        sort: 12,
      },
      {
        slug: "exhaust-system-repairs",
        category: "repairs",
        title: "Exhaust System Repairs",
        shortDesc:
          "Exhaust leak inspection, silencers, flexi-pipes, mounts, catalytic converters, DPF sensor lines and emissions rectification.",
        fullDesc:
          "A blowing exhaust, broken hanger or emissions fault can affect cabin safety, fuel economy and MOT emissions compliance. We inspect the full exhaust run from manifold to tailpipe.",
        benefits: [
          "Addresses loud exhaust leaks, rattles and failed emissions tests",
          "Inspects catalytic converter, lambda sensors & DPF pressure pipes",
          "Replacement sections or brackets quoted transparently",
        ],
        included: [
          "Full underbody exhaust gas-tightness & hanger bracket inspection",
          "Flexible coupling, middle box & rear silencer condition check",
          "Lambda / NOx / differential pressure pipe visual check",
          "Emissions readiness verification following repair",
        ],
        priceDisplay: "Estimate after inspection",
        image: "/images/workshop/reception-workshop-interior.jpg",
        requiresDvsa: 0,
        sort: 13,
      },
    ];

    for (const s of seedServices) {
      await db.execute(
        `INSERT INTO services (
          slug, category, title, short_description, full_description,
          benefits_json, included_json, price_display, price_pence,
          image_path, enabled, requires_dvsa, sort_order, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        ON CONFLICT (slug) DO NOTHING`,
        [
          s.slug,
          s.category,
          s.title,
          s.shortDesc,
          s.fullDesc,
          JSON.stringify(s.benefits),
          JSON.stringify(s.included),
          s.priceDisplay,
          null,
          s.image,
          1,
          s.requiresDvsa,
          s.sort,
          now,
        ]
      );
    }
  }

  // 2. Seed verified FAQs if empty
  if (faqCount === 0) {
    const seedFaqs: Array<[string, string, string, string | null, string | null]> = [
      [
        "MOT Bookings",
        "How do I book an MOT or appointment request with MOT Central & Repairs?",
        "You can submit an appointment request online using our 7-step booking form by selecting your service, entering your UK registration and vehicle details, and choosing your preferred date and time window. Please note that unless live workshop calendar integration and DVSA testing station verification are marked active, submissions are appointment requests pending confirmation by our team.",
        "GOV.UK: Getting an MOT",
        GOV_UK_LINKS.bookingAnMot,
      ],
      [
        "MOT Rules & Expiry",
        "When does my vehicle need its first MOT, and how often is it required?",
        "In Great Britain (England, Scotland and Wales), most cars, vans and motorcycles require their first MOT on the third anniversary of their registration, and every year after that. In Northern Ireland, private cars and motorcycles generally need their first MOT at 4 years old (while light goods vehicles follow the 3-year rule) and tests are conducted at government-run DVA centres.",
        "GOV.UK: When to get an MOT",
        GOV_UK_LINKS.gettingAnMot,
      ],
      [
        "MOT Rules & Expiry",
        "Can I book an MOT early and keep my existing renewal date?",
        "Yes—under GOV.UK rules for Great Britain, you can have your MOT carried out up to one month (minus a day) before your current MOT expires and preserve the same renewal date for the following year. For example, if your MOT expires on 15 May, the earliest you can test to retain 15 May next year is 16 April. Note that this date-preservation rule does not apply if your previous test was carried out in Northern Ireland and your next test is in Great Britain.",
        "GOV.UK: Getting an MOT",
        GOV_UK_LINKS.gettingAnMot,
      ],
      [
        "MOT Rules & Expiry",
        "Does an MOT test replace a regular vehicle service?",
        "No. GOV.UK explicitly notes that an MOT checks whether a vehicle meets road safety and environmental standards at the time of the test—it is NOT a substitute for regular servicing and does not test the internal mechanical condition of the engine, clutch or gearbox.",
        "GOV.UK: The MOT test",
        GOV_UK_LINKS.theMotTest,
      ],
      [
        "Failed MOTs & Retests",
        "What happens if my vehicle fails its MOT (Major vs Dangerous defects)?",
        "A vehicle fails if it has any 'Major' or 'Dangerous' defects. If a 'Dangerous' defect is recorded, it is illegal to drive the vehicle on public roads—you cannot drive it away from the test centre and face fines up to £2,500, penalty points and a driving ban. If only 'Major' defects are recorded, you can only drive it away if your previous MOT certificate is still valid, no dangerous defects were found, and the vehicle remains roadworthy.",
        "GOV.UK: After the test",
        GOV_UK_LINKS.afterTheTest,
      ],
      [
        "Failed MOTs & Retests",
        "How do MOT partial retests and retest fees work?",
        "If your vehicle fails and stays at the original test station for repairs and is retested within 10 working days, only a partial retest is needed with no fee. If you take it away and return before the end of the next working day for specific minor items (such as wipers, mirrors, horn or certain lamps), there is also no retest fee. Returning within 10 working days after external repairs may incur a partial retest fee; after 10 working days or at another station, a full MOT test and fee are required.",
        "GOV.UK: MOT retests",
        GOV_UK_LINKS.retests,
      ],
      [
        "MOT Rules & Expiry",
        "Which vehicles are exempt from an MOT test?",
        "New cars are exempt until their 3rd anniversary in Great Britain (4th anniversary in Northern Ireland). Vehicles built or first registered more than 40 years ago are generally exempt provided no substantial changes have been made to core components (chassis, body, axles, engine) in the last 30 years (owners usually declare exemption using form V112 when taxing). Certain specialist vehicles such as agricultural tractors and pre-March 2015 electric goods vehicles are also exempt, though all vehicles on UK roads must remain roadworthy.",
        "GOV.UK: Vehicles exempt from MOT",
        GOV_UK_LINKS.exemptions,
      ],
      [
        "MOT Rules & Expiry",
        "How much can an MOT test cost under UK regulations?",
        "GOV.UK sets statutory maximum fees (with zero VAT charged on MOT tests): for example £54.85 for standard Class 4 cars (up to 8 passenger seats), £29.65 for standard motorcycles (£37.80 with sidecar), and £58.60 for Class 7 goods vehicles (3,001–3,500kg). Individual workshops can charge less than the maximum; our workshop's confirmed test price is published once verified by the business owner.",
        "GOV.UK: MOT test fees",
        GOV_UK_LINKS.motTestFees,
      ],
      [
        "Vehicle Servicing",
        "What is the difference between an Interim, Full and Major Service?",
        "An Interim Service covers essential mid-year oil/filter changes and core safety checks. A Full Service is a comprehensive annual inspection including oil, oil filter, air/pollen checks, brakes, suspension and diagnostic fault scanning. A Major Service adds longer-interval schedule items such as spark plugs (where applicable), cabin/fuel filtration and deeper fluid checks.",
        null,
        null,
      ],
      [
        "Vehicle Repairs",
        "Do you offer vehicle repairs and diagnostics if I have a warning light or fault?",
        "Yes—you can request repairs covering brakes, tyres, suspension and steering, engine diagnostics, battery and electrical faults, exhausts and general mechanical work. We always inspect the issue and provide a clear estimate for your approval before carrying out repairs.",
        null,
        null,
      ],
      [
        "Booking Changes & Payments",
        "How do I change or cancel an appointment request, and what payment methods are accepted?",
        "To amend or cancel a pending request, please quote your booking reference number (e.g. MCR-...) via our Contact page or workshop contact channels once confirmed. We do not collect payment card details through this online booking request form; accepted workshop payment methods are confirmed with your booking confirmation.",
        null,
        null,
      ],
      [
        "Workshop & Contact",
        "Where is MOT Central & Repairs located and what are your opening hours?",
        "Our workshop street address, telephone number, email and confirmed opening hours are managed centrally and will display across the Contact and Footer sections as soon as verified by the business owner. In the meantime, you can submit enquiries and appointment requests online 24/7.",
        null,
        null,
      ],
    ];

    for (let idx = 0; idx < seedFaqs.length; idx++) {
      const f = seedFaqs[idx]!;
      await db.execute(
        `INSERT INTO faqs (
          category, question, answer, official_link_label, official_link_url,
          sort_order, published, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, 1, $7)`,
        [f[0], f[1], f[2], f[3], f[4], idx + 1, now]
      );
    }
  }

  // 3. Seed Knowledge Base for RAG Chatbot if empty
  if (kbCount === 0) {
    const seedKb: Array<
      [string, string, string, "official_govuk" | "business_verified", string | null]
    > = [
      [
        "Booking Process & Preferred Appointment Requests",
        "booking",
        "Customers can request an MOT enquiry, servicing, or mechanical repair via /book in 7 clear steps: selecting a service, entering UK vehicle registration and vehicle info, providing issue/service details, picking a preferred date and time window, entering contact info, reviewing and accepting the privacy notice (marketing consent is separate and optional), and receiving a unique reference number. Requests remain 'Pending Confirmation' until confirmed by the workshop.",
        "business_verified",
        null,
      ],
      [
        "GOV.UK MOT Due Date & Early Testing Rules",
        "mot_legal",
        "In Great Britain (England, Scotland, Wales), cars/vans/motorcycles generally need their first MOT at 3 years old and annually thereafter. You can test up to 1 month (minus a day) before expiry to keep next year's renewal date (e.g. expiry 15 May -> test from 16 April). In Northern Ireland, private cars/motorcycles first test at 4 years at DVA centres, and GB date preservation does not apply after an NI test.",
        "official_govuk",
        GOV_UK_LINKS.gettingAnMot,
      ],
      [
        "GOV.UK MOT Scope vs Servicing",
        "mot_legal",
        "An MOT assesses minimum road safety and environmental standards at the time of testing. It does not check the general mechanical condition of the engine, clutch or gearbox and is not a substitute for regular vehicle servicing.",
        "official_govuk",
        GOV_UK_LINKS.theMotTest,
      ],
      [
        "GOV.UK MOT Statutory Maximum Fees",
        "mot_fees",
        "Statutory maximum MOT fees set by GOV.UK (no VAT payable): Standard Class 4 cars up to 8 seats £54.85; Standard motorcycle £29.65 (with sidecar £37.80); Class 4 (9–12 seats) £57.30; Class 4A £64.00; Class 5 (13–16 seats) £59.55; Class 5 (>16 seats) £80.65; Class 7 goods vehicles (3,001–3,500kg) £58.60. MOT Central & Repairs' own workshop pricing is shown only once confirmed by the business owner.",
        "official_govuk",
        GOV_UK_LINKS.motTestFees,
      ],
      [
        "GOV.UK Failed MOT, Driving Rules & Retests",
        "mot_retests",
        "MOT results classify defects as Dangerous (fail — illegal to drive away, fine up to £2,500, points & ban), Major (fail — only drive if previous MOT valid, no dangerous defects, and roadworthy), Minor (pass with note), or Advisory (pass with wear warning). Leaving the vehicle at the test station for repair and retest within 10 working days qualifies for a free partial retest. Returning by end of next working day for eligible minor items is also free.",
        "official_govuk",
        GOV_UK_LINKS.retests,
      ],
      [
        "GOV.UK MOT Appeals & History Checker",
        "mot_appeals",
        "Drivers can check past MOT results and mileage free at gov.uk/check-mot-history. To appeal an incorrect MOT result in GB, contact the test station first, do NOT carry out repairs, and submit the DVSA complaint form (formerly VT17) to csccomplaints@dvsa.gov.uk within 14 working days of a fail (or 28 days / 3 months for corrosion on a pass).",
        "official_govuk",
        GOV_UK_LINKS.appeals,
      ],
      [
        "GOV.UK MOT Exemptions",
        "mot_exemptions",
        "Vehicles under 3 years old (4 years in NI for cars/motorcycles) do not need an MOT. Classic vehicles built or first registered over 40 years ago are generally exempt if no substantial changes occurred in the past 30 years (form V112 applies when taxing). Vehicles must still be kept roadworthy.",
        "official_govuk",
        GOV_UK_LINKS.exemptions,
      ],
    ];

    for (const k of seedKb) {
      await db.execute(
        `INSERT INTO knowledge_entries (
          title, category, content, source_type, source_url, enabled, updated_at
        ) VALUES ($1, $2, $3, $4, $5, 1, $6)`,
        [k[0], k[1], k[2], k[3], k[4], now]
      );
    }
  }

  // 4. Seed default business_settings JSON snapshot if absent
  if (cfgCount === 0) {
    await db.execute(
      `INSERT INTO business_settings (key, value_json, updated_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO NOTHING`,
      ["config", JSON.stringify(defaultBusinessConfig), now]
    );
  }

  // 5. Bootstrap initial Admin user if table is empty
  if (adminCount === 0) {
    const seedEmail = (
      process.env.ADMIN_SEED_EMAIL || "admin@motcentralrepairs.example"
    ).toLowerCase();
    const seedPassword =
      process.env.ADMIN_SEED_PASSWORD || "WorkshopAdmin!2026";
    const hash = hashPassword(seedPassword);
    await db.execute(
      `INSERT INTO admin_users (email, name, role, password_hash, mfa_enabled, created_at)
       VALUES ($1, $2, 'owner_admin', $3, $4, $5)
       ON CONFLICT (email) DO NOTHING`,
      [
        seedEmail,
        "Workshop Administrator",
        hash,
        process.env.ADMIN_MFA_SECRET ? 1 : 0,
        now,
      ]
    );
  }
}

async function initializeDatabase(): Promise<AppDatabase> {
  const pgUrl = getPostgresConnectionUrl();
  if (pgUrl) {
    const pgClient = createPostgresClient(pgUrl);
    try {
      await seedInitialData(pgClient);
      return pgClient;
    } catch {
      // Tables may not exist yet on a fresh branch — create schema then seed
      const sqlClient = neon(pgUrl, { fullResults: true });
      await sqlClient.transaction((tx) =>
        POSTGRES_SCHEMA_STATEMENTS.map((stmt) => tx.query(stmt))
      );
      await seedInitialData(pgClient);
      return pgClient;
    }
  }

  const rawDb = openSqliteWithFallback();
  ensureSqliteSchema(rawDb);
  const sqliteClient = createSqliteClient(rawDb);
  await seedInitialData(sqliteClient);
  return sqliteClient;
}

export async function getDb(): Promise<AppDatabase> {
  if (!dbClientPromise) {
    dbClientPromise = initializeDatabase().catch((err) => {
      dbClientPromise = null;
      throw err;
    });
  }
  return dbClientPromise;
}

export function toPlainRows<T>(rows: unknown[]): T[] {
  return rows.map((row) => ({ ...(row as Record<string, unknown>) }) as T);
}

export async function getBusinessConfig(): Promise<BusinessConfig> {
  if (cachedConfig && Date.now() - cachedConfigAt < CONFIG_CACHE_TTL_MS) {
    return cachedConfig;
  }

  let row: { value_json: string } | undefined;
  try {
    const db = await getDb();
    row = await db.queryOne<{ value_json: string }>(
      "SELECT value_json FROM business_settings WHERE key = 'config'"
    );
  } catch {
    row = undefined;
  }

  let merged = structuredClone(defaultBusinessConfig);
  if (row) {
    try {
      const parsed = JSON.parse(row.value_json) as Partial<BusinessConfig>;
      merged = {
        ...merged,
        ...parsed,
        // Always derive siteUrl dynamically from runtime env unless stored explicitly for custom domain
        siteUrl: defaultBusinessConfig.siteUrl,
        legalEntity: { ...merged.legalEntity, ...parsed.legalEntity },
        contact: { ...merged.contact, ...parsed.contact },
        openingHours: { ...merged.openingHours, ...parsed.openingHours },
        dvsa: { ...merged.dvsa, ...parsed.dvsa },
        availability: { ...merged.availability, ...parsed.availability },
        integrations: {
          ...merged.integrations,
          ...parsed.integrations,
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
        },
        socialLinks: { ...merged.socialLinks, ...parsed.socialLinks },
      };
    } catch {
      // Fallback safely to defaultBusinessConfig
    }
  }

  cachedConfig = merged;
  cachedConfigAt = Date.now();
  return merged;
}

export async function saveBusinessConfig(updated: BusinessConfig): Promise<void> {
  const db = await getDb();
  await db.execute(
    `INSERT INTO business_settings (key, value_json, updated_at)
     VALUES ('config', $1, $2)
     ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
    [JSON.stringify(updated), new Date().toISOString()]
  );
  cachedConfig = updated;
  cachedConfigAt = Date.now();
}

export async function logSecurityEvent(params: {
  eventType: string;
  severity: "info" | "warn" | "high";
  route: string;
  ipHash: string;
  summary: string;
  correlationId: string;
}): Promise<void> {
  try {
    const db = await getDb();
    await db.execute(
      `INSERT INTO security_events (
        event_type, severity, route, ip_hash, summary, correlation_id, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        params.eventType,
        params.severity,
        params.route,
        params.ipHash,
        params.summary.slice(0, 240),
        params.correlationId,
        new Date().toISOString(),
      ]
    );
  } catch {
    // Logging must never crash a request path
  }
}
