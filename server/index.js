import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  getAllSchemes,
  getSchemeById,
  searchSchemes,
  buildGroundedContext,
} from './engine/retrievalEngine.js';
import { evaluateSchemes, mergeProfiles } from './engine/eligibilityEngine.js';
import { getAllDepartments, routeComplaint } from './engine/complaintRouter.js';
import { buildGroundedReply } from './engine/fallbackParser.js';
import {
  processCitizenMessage,
  isGeminiConfigured,
  setRuntimeGeminiKey,
} from './services/geminiService.js';
import {
  getStorageMode,
  saveEligibilitySession,
  listApplicationDrafts,
  saveApplicationDraft,
  updateApplicationDraft,
  listComplaintDrafts,
  saveComplaintDraft,
  listDemoTrackingRecords,
  createDemoTrackingRecord,
  findUserByEmail,
  findUserById,
  createUser,
  upsertGoogleUser,
} from './db/store.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  isGoogleOAuthConfigured,
  buildGoogleAuthUrl,
  exchangeGoogleCode,
} from './services/authService.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3005;

app.use(cors());
app.use(express.json({ limit: '15mb' }));

function ok(res, data, status = 200) {
  return res.status(status).json({ ok: true, data });
}

function fail(res, message, status = 400) {
  return res.status(status).json({ ok: false, error: message });
}

app.get('/api/health', async (_req, res) => {
  const storageMode = await getStorageMode();
  return ok(res, {
    status: 'ok',
    service: 'JanSahayak AI',
    geminiConfigured: isGeminiConfigured(),
    storageMode,
    schemesCount: getAllSchemes().length,
    departmentsCount: getAllDepartments().length,
    languagesSupported: ['en-IN', 'te-IN', 'hi-IN'],
    verifiedDate: '2026-03-01',
  });
});

app.get('/api/schemes', (_req, res) => {
  return ok(res, { schemes: getAllSchemes() });
});

app.get('/api/schemes/search', (req, res) => {
  const { q = '', state = '', category = '', occupation = '', age, maxIncome } = req.query;
  const parsedAge = age !== undefined && age !== '' ? Number(age) : null;
  const parsedIncome = maxIncome !== undefined && maxIncome !== '' ? Number(maxIncome) : null;

  const hits = searchSchemes({
    q: String(q),
    state: String(state),
    category: String(category),
    occupation: String(occupation),
    age: Number.isNaN(parsedAge) ? null : parsedAge,
    maxIncome: Number.isNaN(parsedIncome) ? null : parsedIncome,
  });

  return ok(res, {
    count: hits.length,
    results: hits,
  });
});

app.get('/api/schemes/:id', (req, res) => {
  const scheme = getSchemeById(req.params.id);
  if (!scheme) return fail(res, 'Scheme not found.', 404);
  return ok(res, { scheme });
});

app.get('/api/schemes/:id/checklist', (req, res) => {
  const scheme = getSchemeById(req.params.id);
  if (!scheme) return fail(res, 'Scheme not found.', 404);
  return ok(res, {
    schemeId: scheme.id,
    schemeName: scheme.name,
    localNames: scheme.localNames,
    officialPortal: scheme.officialPortal,
    lastVerifiedDate: scheme.lastVerifiedDate,
    documentsRequired: scheme.documentsRequired,
    applicationSteps: scheme.applicationSteps,
    fieldExplanations: scheme.fieldExplanations,
  });
});

app.post('/api/eligibility/evaluate', async (req, res) => {
  const { profile, saveSession = false, consentGiven = false } = req.body || {};
  if (!profile || typeof profile !== 'object') {
    return fail(res, 'A valid citizen profile object is required.');
  }

  const evaluation = evaluateSchemes(profile);

  let savedSession = null;
  if (saveSession) {
    if (!consentGiven) {
      return fail(res, 'Explicit user consent is required before saving personal eligibility data.');
    }
    savedSession = await saveEligibilitySession({
      profile,
      summary: evaluation.summary,
      consentGiven: true,
    });
  }

  return ok(res, { profile, evaluation, savedSession });
});

app.get('/api/drafts/applications', async (_req, res) => {
  const drafts = await listApplicationDrafts();
  return ok(res, { drafts });
});

app.post('/api/drafts/applications', async (req, res) => {
  const { schemeId, applicantName = '', language = 'en-IN', formData = {}, checkedDocuments = [], consentGiven = false } = req.body || {};
  if (!schemeId || !getSchemeById(schemeId)) {
    return fail(res, 'Valid schemeId is required.');
  }
  if (!consentGiven) {
    return fail(res, 'Consent is required before saving an application draft.');
  }

  const draft = await saveApplicationDraft({
    schemeId,
    applicantName,
    language,
    formData,
    checkedDocuments,
    status: 'draft_ready_for_user_submission',
    consentGiven: true,
  });
  return ok(res, { draft }, 201);
});

app.put('/api/drafts/applications/:id', async (req, res) => {
  const updated = await updateApplicationDraft(req.params.id, req.body || {});
  if (!updated) return fail(res, 'Application draft not found.', 404);
  return ok(res, { draft: updated });
});

app.post('/api/complaints/draft', (req, res) => {
  const { issueSummary = '', location = '', duration = '', complainantName = '', category = '', urgency = 'normal', language = 'en-IN' } = req.body || {};
  if (!issueSummary || issueSummary.trim().length < 4) {
    return fail(res, 'Please provide a brief description of the public-service issue.');
  }

  const routed = routeComplaint({
    issueSummary,
    location,
    duration,
    complainantName,
    category,
    urgency,
    language,
  });
  return ok(res, routed);
});

app.get('/api/drafts/complaints', async (_req, res) => {
  const drafts = await listComplaintDrafts();
  return ok(res, { drafts });
});

app.post('/api/drafts/complaints', async (req, res) => {
  const {
    category = 'general_cpgrams',
    departmentName = 'CPGRAMS',
    subject = 'Citizen Grievance Draft',
    location = '',
    duration = '',
    draftText = '',
    language = 'en-IN',
    readinessScore = 0,
    consentGiven = false,
  } = req.body || {};

  if (!draftText.trim()) return fail(res, 'Complaint draft text cannot be empty.');
  if (!consentGiven) return fail(res, 'Consent is required before saving a complaint draft.');

  const saved = await saveComplaintDraft({
    category,
    departmentName,
    subject,
    location,
    duration,
    draftText,
    language,
    readinessScore,
    status: 'draft_saved_locally',
    consentGiven: true,
  });
  return ok(res, { draft: saved }, 201);
});

app.get('/api/tracking/demo', async (_req, res) => {
  const records = await listDemoTrackingRecords();
  return ok(res, {
    isSimulatedDemo: true,
    disclaimer: 'All tracking records shown here are SIMULATED DEMO DATA only and not real government portal submissions.',
    records,
  });
});

app.post('/api/tracking/demo', async (req, res) => {
  const { complaintDraftId = null, departmentName = '', summary = '', slaDays = 7, confirmedDemo = false } = req.body || {};
  if (!confirmedDemo) {
    return fail(res, 'User confirmation is required before logging a simulated demo tracking record.');
  }
  if (!departmentName.trim() || !summary.trim()) {
    return fail(res, 'departmentName and summary are required.');
  }
  const record = await createDemoTrackingRecord({
    complaintDraftId,
    departmentName,
    summary,
    slaDays: Number(slaDays) || 7,
  });
  return ok(res, { record }, 201);
});

app.post('/api/chat', async (req, res) => {
  const { text = '', audioBase64 = '', audioMimeType = '', language = '', currentProfile = {} } = req.body || {};
  if (!text.trim() && !audioBase64) {
    return fail(res, 'Please enter a message or record voice audio.');
  }

  const aiResult = await processCitizenMessage({
    text,
    audioBase64,
    audioMimeType,
    language,
    currentProfile,
  });

  const mergedProfile = mergeProfiles(currentProfile, aiResult.extractedProfile);
  const evaluation = evaluateSchemes(mergedProfile);
  const sources = buildGroundedContext(aiResult.transcript || text, mergedProfile).slice(0, 4);

  let complaintResult = null;
  if (aiResult.intent === 'file_complaint' || aiResult.complaint?.issueSummary) {
    complaintResult = routeComplaint({
      issueSummary: aiResult.complaint?.issueSummary || aiResult.transcript || text,
      location: aiResult.complaint?.location || mergedProfile.state || '',
      duration: aiResult.complaint?.duration || '',
      complainantName: mergedProfile.name || '',
      urgency: aiResult.complaint?.urgency || 'normal',
      language: aiResult.detectedLanguage,
    });
  }

  const assistantReply = buildGroundedReply({
    language: aiResult.detectedLanguage,
    intent: aiResult.intent,
    evaluation,
    complaintResult,
  });

  return ok(res, {
    transcript: aiResult.transcript,
    detectedLanguage: aiResult.detectedLanguage,
    intent: aiResult.intent,
    engineMode: aiResult.engineMode,
    profile: mergedProfile,
    evaluation,
    complaintResult,
    sources,
    assistantReply,
  });
});

app.post('/api/config/key', (req, res) => {
  const { apiKey = '' } = req.body || {};
  setRuntimeGeminiKey(apiKey);
  return ok(res, { geminiConfigured: isGeminiConfigured() });
});

// --- Authentication & Google OAuth Endpoints ---
app.get('/api/auth/config', (_req, res) => {
  return ok(res, { googleOAuthConfigured: isGoogleOAuthConfigured() });
});

app.post('/api/auth/signup', async (req, res) => {
  const { name = '', email = '', password = '', state = '', preferredLanguage = 'en-IN', consentGiven = false } =
    req.body || {};
  if (!name.trim() || !email.trim() || !email.includes('@')) {
    return fail(res, 'Valid name and email address are required.');
  }
  if (String(password).length < 6) {
    return fail(res, 'Password must be at least 6 characters.');
  }
  if (!consentGiven) {
    return fail(res, 'Please provide consent to create your account.');
  }
  const existing = await findUserByEmail(email);
  if (existing) {
    return fail(res, 'An account with this email already exists. Please log in.', 409);
  }
  const user = await createUser({
    name,
    email,
    passwordHash: hashPassword(password),
    state,
    preferredLanguage,
    authProvider: 'local',
    consentGiven: true,
  });
  const token = signToken(user);
  return ok(res, { token, user }, 201);
});

app.post('/api/auth/login', async (req, res) => {
  const { email = '', password = '' } = req.body || {};
  if (!email.trim() || !password) {
    return fail(res, 'Email and password are required.');
  }
  const found = await findUserByEmail(email);
  const hash = found?.passwordHash || found?.password_hash;
  if (!found || !hash || !verifyPassword(password, hash)) {
    return fail(res, 'Invalid email or password.', 401);
  }
  const user = await findUserById(found.id);
  const token = signToken(user);
  return ok(res, { token, user });
});

app.get('/api/auth/me', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload) return fail(res, 'Invalid or expired session token.', 401);
  const user = await findUserById(payload.sub);
  if (!user) return fail(res, 'User not found.', 404);
  return ok(res, { user });
});

app.get('/api/auth/google', (req, res) => {
  if (!isGoogleOAuthConfigured()) {
    return fail(
      res,
      'Google OAuth credentials (GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET) are not configured on the server.',
      501
    );
  }
  return res.redirect(buildGoogleAuthUrl(req));
});

app.get('/api/auth/google/callback', async (req, res) => {
  const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5175').trim();
  const code = String(req.query.code || '');
  if (!code) {
    return res.redirect(`${frontendUrl}/?authError=missing_code`);
  }
  try {
    const profile = await exchangeGoogleCode(code, req);
    const user = await upsertGoogleUser({ ...profile, authProvider: 'google' });
    const token = signToken(user);
    return res.redirect(`${frontendUrl}/?authToken=${encodeURIComponent(token)}`);
  } catch (err) {
    return res.redirect(`${frontendUrl}/?authError=${encodeURIComponent(err.message)}`);
  }
});

app.post('/api/auth/google/demo', async (req, res) => {
  const { email = 'citizen.demo@gmail.com', name = 'Ravi Kumar (Google Demo)' } = req.body || {};
  const user = await upsertGoogleUser({
    googleSub: `demo-sub-${email}`,
    email,
    name,
    authProvider: 'google-demo',
  });
  const token = signToken(user);
  return ok(res, { token, user, isDemoOAuth: true });
});

// Serve built Vite frontend for single-service Node/Render deployments
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../client/dist');
if (!process.env.VERCEL && fs.existsSync(path.join(clientDist, 'index.html'))) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(clientDist, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`JanSahayak AI server listening on http://localhost:${PORT}`);
  });
}

export default app;
