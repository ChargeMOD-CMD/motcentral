# MOT Central & Repairs — UK Automotive Service Platform

Production-grade full-stack **Next.js App Router + React + TypeScript + Three.js (R3F/Drei) + GSAP + Lenis + Framer Motion + SQLite (`node:sqlite`)** platform built for **MOT Central & Repairs** (United Kingdom).

---

## Quick Start

```bash
npm install
cp .env.example .env.local
npm run lint
npm run build
npm start
```

Development mode:

```bash
npm run dev
```

Automated verification & live HTTP security audit:

```bash
npm run verify
```

---

## Pages & Routes

- `/` — Home Page (3D Three.js Inspection Bay Hero, Quick UK Plate Launcher, Services, 5-Step Process, MOT Hub, FAQs, Contact Summary)
- `/mot-testing` — Comprehensive UK MOT Testing Guide (GOV.UK aligned: scope vs servicing, GB 3-year vs NI 4-year rules, 1-month-minus-a-day early preservation, 5-zone inspection tabs, defect outcomes, partial retests, VT17 appeals, exemptions, statutory max fees)
- `/servicing` — Vehicle Servicing Tiers (Interim, Full, Major, Manufacturer-Specific, EV/Hybrid)
- `/repairs` — Vehicle Repair Categories (General, Brakes, Tyres, Suspension & Steering, Engine Diagnostics, Battery & Electrical, Exhausts)
- `/why-choose-us` — Workshop Standards & Honesty Commitments
- `/about` — About MOT Central & Repairs
- `/contact` — Contact Form, Opening Hours, Directions & Map Integration
- `/faq` — Searchable & Categorised FAQ Page + `FAQPage` JSON-LD
- `/book` — 7-Step Online Appointment Request System (UK VRM validation, optional DVLA VES adapter, preferred date/window adapter, UK phone validation, editable summary, PECR/GDPR consent, unique `MCR-...` reference & `.ics` download)
- `/privacy-policy`, `/cookie-policy`, `/terms-and-conditions`, `/booking-policy`, `/accessibility` — UK GDPR, PECR, Consumer Rights & WCAG 2.2 AA compliance pages
- `/admin/login` & `/admin` — Server-protected Workshop Operations Dashboard (bookings, status updates, formula-safe CSV export, enquiries, services, FAQs, chatbot KB, business/DVSA settings, OWASP audit log)

---

## Database Schema (SQLite via `node:sqlite`)

Initialized automatically in `src/lib/db.ts` (`./data/motcentral.db`, WAL mode, foreign keys enabled):

- `bookings` — Appointment requests, vehicle details, consent flags, status, idempotency payload hash
- `contact_enquiries` — Customer contact submissions & workflow status
- `services` — Configurable servicing/repair/MOT entries
- `faqs` — Categorised published FAQ entries
- `knowledge_entries` — Approved RAG chatbot knowledge chunks
- `business_settings` — Runtime JSON configuration merged over `src/config/business.ts`
- `admin_users` & `admin_sessions` — `scrypt`-hashed credentials & revocable signed session tokens
- `security_events` & `chat_audit_logs` — PII-scrubbed security and chatbot audit trails

---

## Environment Variables & Pending Integrations

See `.env.example` for all supported variables:

- **Required in Production:** `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL`, `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD`
- **Optional MFA:** `ADMIN_MFA_SECRET` (Base32 TOTP secret)
- **Optional Email (SMTP):** `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `WORKSHOP_NOTIFICATION_EMAIL`
- **Optional AI LLM:** `OPENAI_API_KEY` or `GEMINI_API_KEY` (when omitted, chatbot operates honestly in Verified FAQ & GOV.UK Guidance Mode)
- **Optional UK DVLA VES Lookup:** `DVLA_VES_API_KEY`
- **Optional Google Maps:** `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_URL`

---

## Pre-Launch Business Details Required From Owner

All placeholder values in `src/config/business.ts` (and editable under `/admin` → *Settings & Security*) remain marked unverified until confirmed:

1. Confirmed UK workshop street address, city, postcode & Google Maps embed URL
2. Confirmed telephone number & customer service email address
3. Confirmed weekly opening hours
4. Confirmed legal entity name, Companies House registration number, registered office & VAT number (if applicable)
5. DVSA Authorised Testing Station (VTS) verification status, authorised vehicle classes & owner-approved MOT pricing
6. Jurisdiction confirmation (`GB` vs `NI`)
7. Live workshop calendar/diary API credentials (if moving beyond request-based scheduling)
