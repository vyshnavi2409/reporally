export type LanguageCode = 'en-IN' | 'te-IN' | 'hi-IN';

export type ActiveTab =
  | 'dashboard'
  | 'schemes'
  | 'eligibility'
  | 'forms'
  | 'complaints'
  | 'login'
  | 'signup';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  state?: string;
  preferredLanguage: LanguageCode;
  authProvider: 'local' | 'google' | 'google-demo';
  avatarUrl?: string;
  consentGiven: boolean;
}

export interface CitizenProfile {
  name?: string;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  maritalStatus?: 'single' | 'married' | 'widow';
  state?: string;
  district?: string;
  areaType?: 'rural' | 'urban';
  occupation?: string;
  annualIncomeINR?: number;
  ownsLandHectares?: number;
  category?: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
  isBPL?: boolean;
  hasDisability?: boolean;
  isPregnant?: boolean;
  hasGirlChild?: boolean;
  girlChildAge?: number;
}

export interface DocumentItem {
  name: string;
  purpose: string;
  mandatory: boolean;
}

export interface FieldExplanation {
  key: string;
  label: string;
  simpleExplanation: string;
  example: string;
  sensitive: boolean;
}

export interface Scheme {
  id: string;
  name: string;
  shortName: string;
  localNames?: {
    te?: string;
    hi?: string;
  };
  ministry: string;
  stateScope: string;
  category: string;
  benefitSummary: string;
  benefitAmount: string;
  officialPortal: string;
  lastVerifiedDate: string;
  sourceLabel: string;
  applicationMode: string;
  applicationSteps: string[];
  documentsRequired: DocumentItem[];
  fieldExplanations: FieldExplanation[];
  keywords: string[];
}

export interface AuditRuleEntry {
  id: string;
  label: string;
  field: string;
  operator: string;
  expected: unknown;
  actual: unknown;
  status: 'PASS' | 'MISSING' | 'FAIL';
  orGroup: string | null;
}

export type EligibilityStatus =
  | 'potentially_eligible'
  | 'insufficient_information'
  | 'potentially_ineligible';

export interface SchemeEvaluation {
  schemeId: string;
  scheme: Scheme;
  status: EligibilityStatus;
  matchedRulesCount: number;
  totalRulesCount: number;
  confidence: number;
  audit: AuditRuleEntry[];
  missingFields: string[];
}

export interface RecommendedQuestion {
  field: string;
  en: string;
  hi: string;
  te: string;
  unlocksSchemesCount: number;
  quickOptions: { label: string; patch: Partial<CitizenProfile> }[];
}

export interface EvaluationResult {
  summary: {
    totalSchemes: number;
    eligibleCount: number;
    insufficientCount: number;
    ineligibleCount: number;
    verifiedDate: string;
  };
  eligible: SchemeEvaluation[];
  insufficient: SchemeEvaluation[];
  ineligible: SchemeEvaluation[];
  results: SchemeEvaluation[];
  recommendedNextQuestions: RecommendedQuestion[];
}

export interface DepartmentInfo {
  category: string;
  title: string;
  departmentName: string;
  portalName: string;
  officialPortal: string;
  helpline: string;
  nodalOfficer: string;
  escalationAuthority: string;
  slaDays: number;
}

export interface ComplaintDraftResult {
  category: string;
  department: DepartmentInfo;
  subject: string;
  issueSummary: string;
  location: string;
  duration: string;
  complainantName: string;
  urgency: string;
  readinessScore: number;
  checklist: { key: string; label: string; met: boolean; points: number }[];
  suggestions: string[];
  formalPetition: string;
  submissionNotice: string;
}

export interface DemoTrackingRecord {
  id: string;
  demoReferenceCode: string;
  complaintDraftId: string | null;
  departmentName: string;
  summary: string;
  stage: string;
  slaDays: number;
  isSimulatedDemo: boolean;
  disclaimer: string;
  createdAt: string;
}

export interface ChatSource {
  id: string;
  name: string;
  stateScope: string;
  benefitAmount: string;
  officialPortal: string;
  lastVerifiedDate: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language?: LanguageCode;
  engineMode?: string;
  sources?: ChatSource[];
  timestamp: string;
}
