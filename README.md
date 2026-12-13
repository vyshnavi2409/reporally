# JanSahayak AI — Citizens: Schemes, Forms, Complaints

A multilingual, voice-first AI citizen assistant built for **Track 05 (Citizens: schemes, forms, complaints)** using **React, TypeScript, Tailwind CSS, Node.js/Express, PostgreSQL (with automatic local JSON fallback), and Gemini API**.

## Key Features

1. **AI Citizen Assistant (`te-IN`, `hi-IN`, `en-IN`):**
   - Conversational chat with Web Speech API voice input, native Gemini audio transcription (when `GEMINI_API_KEY` is configured), and Text-to-Speech replies.
   - Grounded RAG pipeline retrieves verified schemes first and uses deterministic rule evaluation so policies, eligibility, and official links are never hallucinated.
2. **Find Schemes:**
   - Natural-language search across English, Telugu (`తెలుగు`), and Hindi (`हिंदी`) keywords with filters for state, category, and occupation.
   - Displays benefits, required documents, application steps, `lastVerifiedDate`, and official portal links.
3. **Transparent Eligibility Checker:**
   - Evaluates citizen attributes against explicit machine-readable scheme rules (`PASS`, `MISSING`, `FAIL`), classifying every scheme as `potentially_eligible`, `insufficient_information`, or `potentially_ineligible`.
   - Surfaces trilingual follow-up questions to unlock missing details.
4. **Application Form & Document Assistant:**
   - Plain-language explanations for every form field, interactive document readiness checklist, explicit consent before saving drafts, confirmation gate before opening external portals, and downloadable **PDF** & **TXT** drafts.
5. **Structured Complaint Assistant & Simulated Demo Tracker:**
   - Routes civic grievances across 10 public-service departments with Citizen Charter SLAs, helplines, 0–100 readiness scoring, editable petition text, PDF/TXT downloads, and clearly labelled **Simulated Demo Tracking** (`DEMO-TRACK-2026-XXXX`).

## Project Structure

- `server/index.js` — Express REST API server
- `server/db/schema.sql` — PostgreSQL schema (`government_schemes`, `eligibility_rules`, `users`, `eligibility_sessions`, `application_drafts`, `complaint_drafts`, `demo_tracking_records`)
- `server/db/store.js` — Dual-mode storage (PostgreSQL via `DATABASE_URL` or local JSON fallback)
- `server/data/schemes.json` & `server/data/departments.json` — Verified schemes & civic department routing catalog
- `server/engine/` — `retrievalEngine.js`, `eligibilityEngine.js`, `complaintRouter.js`, `fallbackParser.js`
- `server/services/geminiService.js` — Server-side Gemini 2.5 Flash grounded extractor
- `client/src/` — React + TypeScript + Tailwind CSS dashboard (`DashboardHome`, `ChatAssistant`, `FindSchemesView`, `EligibilityCheckerView`, `FormAssistantView`, `ComplaintAssistantView`)

## Setup Instructions

1. Copy `.env.example` to `.env` and optionally add `GEMINI_API_KEY` and `DATABASE_URL`:
   ```env
   GEMINI_API_KEY=your_key_here
   PORT=3005
   DATABASE_URL=
   FRONTEND_URL=http://localhost:5175
   SESSION_SECRET=jansahayak-dev-secret
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   ```
   *(If `DATABASE_URL` is omitted, the app runs seamlessly with local JSON persistence; if `GEMINI_API_KEY` is omitted, it runs with the deterministic multilingual engine.)*
2. *(Optional PostgreSQL setup)* Apply `server/db/schema.sql` to your Postgres database:
   ```bash
   psql "$DATABASE_URL" -f server/db/schema.sql
   ```
3. Install dependencies:
   ```bash
   npm install
   npm --prefix client install
   ```
4. Run tests:
   ```bash
   npm test
   ```
5. Start both API and Frontend:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5175`
   - Backend API: `http://localhost:3005`

## REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Service health, active storage mode, scheme counts |
| `GET` | `/api/schemes` & `/api/schemes/search` | Grounded multilingual scheme search & filters |
| `GET` | `/api/schemes/:id` & `/api/schemes/:id/checklist` | Scheme details, documents, steps, field explanations |
| `POST` | `/api/eligibility/evaluate` | Deterministic rule audit & consent-gated session save |
| `GET/POST/PUT` | `/api/drafts/applications` | Consent-gated application draft storage |
| `POST` | `/api/complaints/draft` | Complaint department routing, readiness score & petition draft |
| `GET/POST` | `/api/drafts/complaints` | Consent-gated complaint draft storage |
| `GET/POST` | `/api/tracking/demo` | Clearly labelled simulated demo tracking records |
| `POST` | `/api/chat` | Multilingual AI workflow (intent, RAG, rules, response) |

## Demo Scenarios (Available One-Click in Dashboard)

1. **Telugu Farmer Query:** Ask in Telugu (*45 yrs, Telangana rural farmer, 2 acres, ₹80,000 income*) → matches PM-KISAN, Rythu Bharosa (TS), Ayushman Bharat, PMAY-G, NFSA Ration, MGNREGA.
2. **Transparent Eligibility Audit:** Evaluate a 66-year-old BPL widow and inspect rule-by-rule `PASS`/`MISSING`/`FAIL` verification.
3. **Checklist & Form Draft:** Review PM-KISAN documents, plain-language field help, and export PDF/TXT.
4. **Civic Complaint Draft:** Describe a Ward 14 water supply outage, check readiness score, download formal PDF, and preview simulated demo tracking.
