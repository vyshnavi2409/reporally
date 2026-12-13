-- JanSahayak AI PostgreSQL Schema
-- Stores verified scheme definitions, explicit eligibility rules, optional users,
-- consent-gated sessions/drafts, and clearly labelled demo tracking records.

CREATE TABLE IF NOT EXISTS government_schemes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  local_names JSONB NOT NULL DEFAULT '{}'::jsonb,
  ministry TEXT NOT NULL,
  state_scope TEXT NOT NULL DEFAULT 'ALL',
  category TEXT NOT NULL,
  benefit_summary TEXT NOT NULL,
  benefit_amount TEXT NOT NULL,
  application_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  documents_required JSONB NOT NULL DEFAULT '[]'::jsonb,
  field_explanations JSONB NOT NULL DEFAULT '[]'::jsonb,
  official_portal TEXT NOT NULL,
  last_verified_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS eligibility_rules (
  id TEXT PRIMARY KEY,
  scheme_id TEXT NOT NULL REFERENCES government_schemes(id) ON DELETE CASCADE,
  rule_key TEXT NOT NULL,
  label TEXT NOT NULL,
  field_name TEXT NOT NULL,
  operator TEXT NOT NULL,
  expected_value JSONB NOT NULL,
  or_group TEXT
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  auth_provider TEXT NOT NULL DEFAULT 'local',
  google_sub TEXT,
  avatar_url TEXT,
  preferred_language TEXT NOT NULL DEFAULT 'en-IN',
  state TEXT,
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS eligibility_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  profile_json JSONB NOT NULL,
  summary_json JSONB NOT NULL,
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS application_drafts (
  id TEXT PRIMARY KEY,
  scheme_id TEXT NOT NULL REFERENCES government_schemes(id) ON DELETE CASCADE,
  applicant_name TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT 'en-IN',
  form_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  checked_documents JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'draft',
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaint_drafts (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  department_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  duration TEXT NOT NULL DEFAULT '',
  draft_text TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en-IN',
  readiness_score INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS demo_tracking_records (
  id TEXT PRIMARY KEY,
  demo_reference_code TEXT NOT NULL UNIQUE,
  complaint_draft_id TEXT REFERENCES complaint_drafts(id) ON DELETE SET NULL,
  department_name TEXT NOT NULL,
  summary TEXT NOT NULL,
  stage TEXT NOT NULL DEFAULT 'SIMULATED_SUBMITTED',
  sla_days INT NOT NULL DEFAULT 7,
  is_simulated_demo BOOLEAN NOT NULL DEFAULT TRUE,
  disclaimer TEXT NOT NULL DEFAULT 'Simulated demo tracking only. Not an official government submission.',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
