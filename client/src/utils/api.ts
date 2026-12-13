import type {
  AuthUser,
  CitizenProfile,
  ComplaintDraftResult,
  DemoTrackingRecord,
  EvaluationResult,
  Scheme,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const json = await res.json();
  if (!res.ok || !json.ok) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json.data as T;
}

export const api = {
  health: () =>
    request<{
      status: string;
      geminiConfigured: boolean;
      storageMode: string;
      schemesCount: number;
      departmentsCount: number;
      verifiedDate: string;
    }>('/api/health'),

  getSchemes: () => request<{ schemes: Scheme[] }>('/api/schemes'),

  searchSchemes: (params: Record<string, string>) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined)
    ).toString();
    return request<{ count: number; results: { scheme: Scheme; score: number; matchedTerms: string[] }[] }>(
      `/api/schemes/search${qs ? `?${qs}` : ''}`
    );
  },

  evaluate: (profile: CitizenProfile, saveSession = false, consentGiven = false) =>
    request<{ profile: CitizenProfile; evaluation: EvaluationResult; savedSession: unknown }>(
      '/api/eligibility/evaluate',
      {
        method: 'POST',
        body: JSON.stringify({ profile, saveSession, consentGiven }),
      }
    ),

  chat: (payload: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
    language?: string;
    currentProfile: CitizenProfile;
  }) =>
    request<{
      transcript: string;
      detectedLanguage: 'en-IN' | 'te-IN' | 'hi-IN';
      intent: string;
      engineMode: string;
      profile: CitizenProfile;
      evaluation: EvaluationResult;
      complaintResult: ComplaintDraftResult | null;
      sources: {
        id: string;
        name: string;
        stateScope: string;
        benefitAmount: string;
        officialPortal: string;
        lastVerifiedDate: string;
      }[];
      assistantReply: string;
    }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveApplicationDraft: (payload: {
    schemeId: string;
    applicantName: string;
    language: string;
    formData: Record<string, string>;
    checkedDocuments: string[];
    consentGiven: boolean;
  }) =>
    request<{ draft: { id: string; updatedAt: string } }>('/api/drafts/applications', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  draftComplaint: (payload: {
    issueSummary: string;
    location: string;
    duration: string;
    complainantName: string;
    category?: string;
    urgency?: string;
    language?: string;
  }) =>
    request<ComplaintDraftResult>('/api/complaints/draft', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveComplaintDraft: (payload: {
    category: string;
    departmentName: string;
    subject: string;
    location: string;
    duration: string;
    draftText: string;
    language: string;
    readinessScore: number;
    consentGiven: boolean;
  }) =>
    request<{ draft: { id: string } }>('/api/drafts/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listDemoTracking: () =>
    request<{ isSimulatedDemo: boolean; disclaimer: string; records: DemoTrackingRecord[] }>(
      '/api/tracking/demo'
    ),

  createDemoTracking: (payload: {
    complaintDraftId?: string | null;
    departmentName: string;
    summary: string;
    slaDays: number;
    confirmedDemo: boolean;
  }) =>
    request<{ record: DemoTrackingRecord }>('/api/tracking/demo', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  setGeminiKey: (apiKey: string) =>
    request<{ geminiConfigured: boolean }>('/api/config/key', {
      method: 'POST',
      body: JSON.stringify({ apiKey }),
    }),

  authConfig: () => request<{ googleOAuthConfigured: boolean }>('/api/auth/config'),

  signup: (payload: {
    name: string;
    email: string;
    password: string;
    state?: string;
    preferredLanguage?: string;
    consentGiven: boolean;
  }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<{ token: string; user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: (token: string) =>
    request<{ user: AuthUser }>('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    }),

  googleDemoLogin: (email = 'citizen.demo@gmail.com', name = 'Ravi Kumar (Google Demo)') =>
    request<{ token: string; user: AuthUser; isDemoOAuth: boolean }>('/api/auth/google/demo', {
      method: 'POST',
      body: JSON.stringify({ email, name }),
    }),
};
