import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const STORE_PATH = process.env.VERCEL
  ? '/tmp/jansahayak-runtime-store.json'
  : path.join(DATA_DIR, 'runtime-store.json');

let memoryFallbackStore = null;

const SEED_DATA = {
  users: [],
  eligibilitySessions: [],
  applicationDrafts: [],
  complaintDrafts: [],
  demoTrackingRecords: [
    {
      id: 'demo-seed-1',
      demoReferenceCode: 'DEMO-TRACK-2026-1042',
      complaintDraftId: null,
      departmentName: 'Municipal Water Works / State Jal Board (PHED)',
      summary: 'Demo Sample: Irregular drinking water supply in Ward 14 for 5 days',
      stage: 'SIMULATED_ASSIGNED_TO_NODAL_OFFICER',
      slaDays: 7,
      isSimulatedDemo: true,
      disclaimer:
        'SIMULATED DEMO DATA ONLY — This is sample tracking data for demonstration and NOT an official government submission.',
      createdAt: '2026-12-10T09:30:00.000Z',
    },
    {
      id: 'demo-seed-2',
      demoReferenceCode: 'DEMO-TRACK-2026-1089',
      complaintDraftId: null,
      departmentName: 'Department of Social Welfare / NSAP & PFMS Cell',
      summary: 'Demo Sample: Old-age pension DBT credit pending for 2 months',
      stage: 'SIMULATED_UNDER_VERIFICATION',
      slaDays: 15,
      isSimulatedDemo: true,
      disclaimer:
        'SIMULATED DEMO DATA ONLY — This is sample tracking data for demonstration and NOT an official government submission.',
      createdAt: '2026-12-11T14:15:00.000Z',
    },
  ],
};

let pgPool = null;
let pgInitAttempted = false;

async function getPgPool() {
  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) return null;
  if (pgPool) return pgPool;
  if (pgInitAttempted) return null;

  pgInitAttempted = true;
  try {
    const pool = new pg.Pool({ connectionString: dbUrl });
    await pool.query('SELECT 1');
    pgPool = pool;
    return pgPool;
  } catch (err) {
    console.warn('[Store] PostgreSQL unavailable, using local JSON fallback:', err.message);
    return null;
  }
}

function readLocalStore() {
  if (memoryFallbackStore && process.env.VERCEL) {
    return memoryFallbackStore;
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = structuredClone(SEED_DATA);
    try {
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    } catch {
      memoryFallbackStore = initial;
    }
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: parsed.users || [],
      eligibilitySessions: parsed.eligibilitySessions || [],
      applicationDrafts: parsed.applicationDrafts || [],
      complaintDrafts: parsed.complaintDrafts || [],
      demoTrackingRecords:
        parsed.demoTrackingRecords && parsed.demoTrackingRecords.length > 0
          ? parsed.demoTrackingRecords
          : structuredClone(SEED_DATA.demoTrackingRecords),
    };
  } catch {
    return structuredClone(SEED_DATA);
  }
}

function writeLocalStore(data) {
  memoryFallbackStore = data;
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
  } catch {
    // Keep in-memory fallback when filesystem is read-only
  }
}

function genId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export async function getStorageMode() {
  const pool = await getPgPool();
  return pool ? 'postgresql' : 'local-json-fallback';
}

export async function saveEligibilitySession({ profile, summary, consentGiven }) {
  if (!consentGiven) {
    throw new Error('Explicit user consent is required before saving personal session data.');
  }
  const id = genId('elig');
  const record = {
    id,
    profile,
    summary,
    consentGiven: true,
    createdAt: new Date().toISOString(),
  };

  const pool = await getPgPool();
  if (pool) {
    await pool.query(
      'INSERT INTO eligibility_sessions (id, profile_json, summary_json, consent_given) VALUES ($1, $2, $3, $4)',
      [id, JSON.stringify(profile), JSON.stringify(summary), true]
    );
    return record;
  }

  const store = readLocalStore();
  store.eligibilitySessions.unshift(record);
  store.eligibilitySessions = store.eligibilitySessions.slice(0, 50);
  writeLocalStore(store);
  return record;
}

export async function listApplicationDrafts() {
  const pool = await getPgPool();
  if (pool) {
    const { rows } = await pool.query(
      'SELECT id, scheme_id AS "schemeId", applicant_name AS "applicantName", language, form_data AS "formData", checked_documents AS "checkedDocuments", status, consent_given AS "consentGiven", updated_at AS "updatedAt" FROM application_drafts ORDER BY updated_at DESC LIMIT 50'
    );
    return rows;
  }
  return readLocalStore().applicationDrafts;
}

export async function saveApplicationDraft({
  schemeId,
  applicantName = '',
  language = 'en-IN',
  formData = {},
  checkedDocuments = [],
  status = 'draft',
  consentGiven = false,
}) {
  if (!consentGiven) {
    throw new Error('Consent is required before storing an application draft.');
  }
  const id = genId('app');
  const record = {
    id,
    schemeId,
    applicantName,
    language,
    formData,
    checkedDocuments,
    status,
    consentGiven: true,
    updatedAt: new Date().toISOString(),
  };

  const pool = await getPgPool();
  if (pool) {
    await pool.query(
      'INSERT INTO application_drafts (id, scheme_id, applicant_name, language, form_data, checked_documents, status, consent_given) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [
        id,
        schemeId,
        applicantName,
        language,
        JSON.stringify(formData),
        JSON.stringify(checkedDocuments),
        status,
        true,
      ]
    );
    return record;
  }

  const store = readLocalStore();
  store.applicationDrafts.unshift(record);
  store.applicationDrafts = store.applicationDrafts.slice(0, 50);
  writeLocalStore(store);
  return record;
}

export async function updateApplicationDraft(id, patch) {
  const pool = await getPgPool();
  if (pool) {
    const existingRes = await pool.query('SELECT * FROM application_drafts WHERE id = $1', [id]);
    if (existingRes.rows.length === 0) return null;
    const row = existingRes.rows[0];
    const updated = {
      applicantName: patch.applicantName ?? row.applicant_name,
      language: patch.language ?? row.language,
      formData: patch.formData ?? row.form_data,
      checkedDocuments: patch.checkedDocuments ?? row.checked_documents,
      status: patch.status ?? row.status,
    };
    await pool.query(
      'UPDATE application_drafts SET applicant_name=$2, language=$3, form_data=$4, checked_documents=$5, status=$6, updated_at=NOW() WHERE id=$1',
      [
        id,
        updated.applicantName,
        updated.language,
        JSON.stringify(updated.formData),
        JSON.stringify(updated.checkedDocuments),
        updated.status,
      ]
    );
    return {
      id,
      schemeId: row.scheme_id,
      ...updated,
      consentGiven: row.consent_given,
      updatedAt: new Date().toISOString(),
    };
  }

  const store = readLocalStore();
  const idx = store.applicationDrafts.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  store.applicationDrafts[idx] = {
    ...store.applicationDrafts[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  writeLocalStore(store);
  return store.applicationDrafts[idx];
}

export async function listComplaintDrafts() {
  const pool = await getPgPool();
  if (pool) {
    const { rows } = await pool.query(
      'SELECT id, category, department_name AS "departmentName", subject, location, duration, draft_text AS "draftText", language, readiness_score AS "readinessScore", status, consent_given AS "consentGiven", updated_at AS "updatedAt" FROM complaint_drafts ORDER BY updated_at DESC LIMIT 50'
    );
    return rows;
  }
  return readLocalStore().complaintDrafts;
}

export async function saveComplaintDraft({
  category,
  departmentName,
  subject,
  location = '',
  duration = '',
  draftText,
  language = 'en-IN',
  readinessScore = 0,
  status = 'draft',
  consentGiven = false,
}) {
  if (!consentGiven) {
    throw new Error('Consent is required before storing a complaint draft.');
  }
  const id = genId('cmp');
  const record = {
    id,
    category,
    departmentName,
    subject,
    location,
    duration,
    draftText,
    language,
    readinessScore,
    status,
    consentGiven: true,
    updatedAt: new Date().toISOString(),
  };

  const pool = await getPgPool();
  if (pool) {
    await pool.query(
      'INSERT INTO complaint_drafts (id, category, department_name, subject, location, duration, draft_text, language, readiness_score, status, consent_given) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',
      [id, category, departmentName, subject, location, duration, draftText, language, readinessScore, status, true]
    );
    return record;
  }

  const store = readLocalStore();
  store.complaintDrafts.unshift(record);
  store.complaintDrafts = store.complaintDrafts.slice(0, 50);
  writeLocalStore(store);
  return record;
}

export async function listDemoTrackingRecords() {
  const pool = await getPgPool();
  if (pool) {
    const { rows } = await pool.query(
      'SELECT id, demo_reference_code AS "demoReferenceCode", complaint_draft_id AS "complaintDraftId", department_name AS "departmentName", summary, stage, sla_days AS "slaDays", is_simulated_demo AS "isSimulatedDemo", disclaimer, created_at AS "createdAt" FROM demo_tracking_records ORDER BY created_at DESC LIMIT 50'
    );
    return rows;
  }
  return readLocalStore().demoTrackingRecords;
}

export async function createDemoTrackingRecord({
  complaintDraftId = null,
  departmentName,
  summary,
  slaDays = 7,
}) {
  const id = genId('trk');
  const code = `DEMO-TRACK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const record = {
    id,
    demoReferenceCode: code,
    complaintDraftId,
    departmentName,
    summary,
    stage: 'SIMULATED_LOGGED_FOR_DEMO',
    slaDays,
    isSimulatedDemo: true,
    disclaimer:
      'SIMULATED DEMO TRACKING RECORD — Generated locally for hackathon testing. No real government portal submission has occurred.',
    createdAt: new Date().toISOString(),
  };

  const pool = await getPgPool();
  if (pool) {
    await pool.query(
      'INSERT INTO demo_tracking_records (id, demo_reference_code, complaint_draft_id, department_name, summary, stage, sla_days, is_simulated_demo, disclaimer) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [id, code, complaintDraftId, departmentName, summary, record.stage, slaDays, true, record.disclaimer]
    );
    return record;
  }

  const store = readLocalStore();
  store.demoTrackingRecords.unshift(record);
  store.demoTrackingRecords = store.demoTrackingRecords.slice(0, 50);
  writeLocalStore(store);
  return record;
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.displayName || row.display_name || row.name,
    email: row.email,
    state: row.state || '',
    preferredLanguage: row.preferredLanguage || row.preferred_language || 'en-IN',
    authProvider: row.authProvider || row.auth_provider || 'local',
    avatarUrl: row.avatarUrl || row.avatar_url || '',
    consentGiven: Boolean(row.consentGiven ?? row.consent_given),
  };
}

export async function findUserByEmail(email) {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return null;

  const pool = await getPgPool();
  if (pool) {
    const { rows } = await pool.query('SELECT * FROM users WHERE LOWER(email) = $1 LIMIT 1', [normalized]);
    return rows[0] || null;
  }
  return readLocalStore().users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function findUserById(id) {
  if (!id) return null;
  const pool = await getPgPool();
  if (pool) {
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    return sanitizeUser(rows[0]);
  }
  const found = readLocalStore().users.find((u) => u.id === id);
  return sanitizeUser(found);
}

export async function createUser({
  name,
  email,
  passwordHash = '',
  state = '',
  preferredLanguage = 'en-IN',
  authProvider = 'local',
  googleSub = '',
  avatarUrl = '',
  consentGiven = true,
}) {
  const id = genId('usr');
  const normalizedEmail = email.trim().toLowerCase();
  const record = {
    id,
    displayName: name.trim(),
    email: normalizedEmail,
    passwordHash,
    authProvider,
    googleSub,
    avatarUrl,
    preferredLanguage,
    state,
    consentGiven: Boolean(consentGiven),
    createdAt: new Date().toISOString(),
  };

  const pool = await getPgPool();
  if (pool) {
    await pool.query(
      'INSERT INTO users (id, display_name, email, password_hash, auth_provider, google_sub, avatar_url, preferred_language, state, consent_given) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      [
        id,
        record.displayName,
        normalizedEmail,
        passwordHash,
        authProvider,
        googleSub,
        avatarUrl,
        preferredLanguage,
        state,
        Boolean(consentGiven),
      ]
    );
    return sanitizeUser(record);
  }

  const store = readLocalStore();
  store.users.unshift(record);
  writeLocalStore(store);
  return sanitizeUser(record);
}

export async function upsertGoogleUser({ googleSub = '', email, name, avatarUrl = '', authProvider = 'google' }) {
  const normalized = email.trim().toLowerCase();
  const existing = await findUserByEmail(normalized);
  if (existing) {
    const pool = await getPgPool();
    if (pool) {
      await pool.query(
        'UPDATE users SET display_name = $2, google_sub = $3, avatar_url = $4, auth_provider = $5 WHERE id = $1',
        [existing.id, name, googleSub, avatarUrl, authProvider]
      );
      return findUserById(existing.id);
    }
    const store = readLocalStore();
    const idx = store.users.findIndex((u) => u.id === existing.id);
    if (idx !== -1) {
      store.users[idx] = { ...store.users[idx], displayName: name, googleSub, avatarUrl, authProvider };
      writeLocalStore(store);
    }
    return sanitizeUser(store.users[idx]);
  }

  return createUser({
    name,
    email: normalized,
    authProvider,
    googleSub,
    avatarUrl,
    consentGiven: true,
  });
}
