import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  XCircle,
  ExternalLink,
  FileText,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Save,
} from 'lucide-react';
import type { CitizenProfile, EvaluationResult, LanguageCode, Scheme, SchemeEvaluation } from '../types';

interface EligibilityCheckerViewProps {
  language: LanguageCode;
  profile: CitizenProfile;
  evaluation: EvaluationResult | null;
  consentGiven: boolean;
  onConsentChange: (val: boolean) => void;
  onUpdateProfile: (patch: Partial<CitizenProfile>) => void;
  onResetProfile: () => void;
  onSaveSession: () => Promise<void>;
  onSelectForForm: (scheme: Scheme) => void;
}

export const EligibilityCheckerView: React.FC<EligibilityCheckerViewProps> = ({
  language,
  profile,
  evaluation,
  consentGiven,
  onConsentChange,
  onUpdateProfile,
  onResetProfile,
  onSaveSession,
  onSelectForForm,
}) => {
  const [filter, setFilter] = useState<
    'all' | 'potentially_eligible' | 'insufficient_information' | 'potentially_ineligible'
  >('all');
  const [expandedAudit, setExpandedAudit] = useState<Record<string, boolean>>({});
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const toggleAudit = (id: string) =>
    setExpandedAudit((prev) => ({ ...prev, [id]: !prev[id] }));

  const items: SchemeEvaluation[] = (evaluation?.results || []).filter((item) =>
    filter === 'all' ? true : item.status === filter
  );

  const handleSave = async () => {
    setSaveMessage(null);
    await onSaveSession();
    setSaveMessage('Eligibility session saved securely with your consent.');
  };

  return (
    <div className="space-y-5">
      {/* Citizen Details Form */}
      <section className="glass-card rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#111827]">
              Transparent Eligibility Checker
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              All results are computed deterministically against explicit scheme rules — never guessed by AI.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetProfile}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-700 hover:bg-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Details
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Age (Years)</span>
            <input
              type="number"
              min={0}
              max={110}
              value={profile.age ?? ''}
              onChange={(e) =>
                onUpdateProfile({ age: e.target.value === '' ? undefined : Number(e.target.value) })
              }
              placeholder="e.g. 45"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            />
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">State</span>
            <select
              value={profile.state ?? ''}
              onChange={(e) => onUpdateProfile({ state: e.target.value || undefined })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            >
              <option value="">Select State</option>
              <option value="Telangana">Telangana</option>
              <option value="Andhra Pradesh">Andhra Pradesh</option>
              <option value="Uttar Pradesh">Uttar Pradesh</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="Bihar">Bihar</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Tamil Nadu">Tamil Nadu</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Occupation</span>
            <select
              value={profile.occupation ?? ''}
              onChange={(e) => onUpdateProfile({ occupation: e.target.value || undefined })}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            >
              <option value="">Select Occupation</option>
              <option value="farmer">Farmer / Cultivator</option>
              <option value="student">Student</option>
              <option value="daily_wage">Daily Wage Worker</option>
              <option value="self_employed">Self-Employed / Shop</option>
              <option value="street_vendor">Street Vendor</option>
              <option value="artisan">Artisan / Craftsperson</option>
              <option value="homemaker">Homemaker</option>
              <option value="unemployed">Unemployed</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Annual Family Income (₹)</span>
            <input
              type="number"
              min={0}
              step={5000}
              value={profile.annualIncomeINR ?? ''}
              onChange={(e) =>
                onUpdateProfile({
                  annualIncomeINR: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
              placeholder="e.g. 80000"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            />
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Area Type</span>
            <select
              value={profile.areaType ?? ''}
              onChange={(e) =>
                onUpdateProfile({ areaType: (e.target.value || undefined) as 'rural' | 'urban' | undefined })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            >
              <option value="">Select Area</option>
              <option value="rural">Rural (Village)</option>
              <option value="urban">Urban (City/Town)</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Gender</span>
            <select
              value={profile.gender ?? ''}
              onChange={(e) =>
                onUpdateProfile({ gender: (e.target.value || undefined) as 'female' | 'male' | undefined })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            >
              <option value="">Select Gender</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Category</span>
            <select
              value={profile.category ?? ''}
              onChange={(e) =>
                onUpdateProfile({
                  category: (e.target.value || undefined) as CitizenProfile['category'],
                })
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            >
              <option value="">Select Category</option>
              <option value="General">General</option>
              <option value="OBC">OBC</option>
              <option value="SC">SC</option>
              <option value="ST">ST</option>
              <option value="EWS">EWS</option>
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Agricultural Land (Hectares)</span>
            <input
              type="number"
              min={0}
              step={0.1}
              value={profile.ownsLandHectares ?? ''}
              onChange={(e) =>
                onUpdateProfile({
                  ownsLandHectares: e.target.value === '' ? undefined : Number(e.target.value),
                })
              }
              placeholder="e.g. 0.81 (2 acres)"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            />
          </label>
        </div>

        {/* Boolean toggles & Consent save */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 text-xs">
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.isBPL)}
                onChange={(e) => onUpdateProfile({ isBPL: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600"
              />
              BPL / White Ration Card
            </label>
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={profile.maritalStatus === 'widow'}
                onChange={(e) =>
                  onUpdateProfile({ maritalStatus: e.target.checked ? 'widow' : undefined })
                }
                className="rounded border-slate-300 text-indigo-600"
              />
              Widow
            </label>
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.hasDisability)}
                onChange={(e) => onUpdateProfile({ hasDisability: e.target.checked })}
                className="rounded border-slate-300 text-indigo-600"
              />
              Person with Disability
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => onConsentChange(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              I consent to save my non-sensitive session
            </label>
            <button
              type="button"
              onClick={handleSave}
              disabled={!consentGiven}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#111827] text-white font-semibold hover:bg-slate-800 disabled:opacity-40"
            >
              <Save className="w-3.5 h-3.5" /> Save Session
            </button>
          </div>
        </div>
        {saveMessage && <p className="mt-2 text-xs text-emerald-700 font-medium">{saveMessage}</p>}
      </section>

      {/* Recommended Follow-up Questions */}
      {evaluation && evaluation.recommendedNextQuestions.length > 0 && (
        <section className="rounded-2xl p-4 bg-amber-50/70 border border-amber-200">
          <p className="text-xs font-bold text-amber-900 mb-2">
            Answer 1–2 Quick Questions to Unlock Insufficient-Info Schemes:
          </p>
          <div className="space-y-2.5">
            {evaluation.recommendedNextQuestions.map((q) => (
              <div
                key={q.field}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-white border border-amber-200/80"
              >
                <span className="text-xs text-slate-800">
                  {language === 'te-IN' ? q.te : language === 'hi-IN' ? q.hi : q.en}{' '}
                  <span className="text-[11px] text-slate-500">
                    (checks {q.unlocksSchemesCount} schemes)
                  </span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {q.quickOptions.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onUpdateProfile(opt.patch)}
                      className="text-xs px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-medium hover:bg-amber-200"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Summary & Filter Pills */}
      {evaluation && (
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: `All (${evaluation.summary.totalSchemes})` },
            {
              key: 'potentially_eligible',
              label: `Potentially Eligible (${evaluation.summary.eligibleCount})`,
            },
            {
              key: 'insufficient_information',
              label: `Insufficient Info (${evaluation.summary.insufficientCount})`,
            },
            {
              key: 'potentially_ineligible',
              label: `Potentially Ineligible (${evaluation.summary.ineligibleCount})`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as any)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                filter === tab.key
                  ? 'bg-[#111827] border-[#111827] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Scheme Evaluation Cards */}
      <div className="space-y-3">
        {items.map((item) => {
          const isAuditOpen = Boolean(expandedAudit[item.schemeId]);
          const statusStyle =
            item.status === 'potentially_eligible'
              ? {
                  badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                  label: 'Potentially Eligible',
                  icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
                }
              : item.status === 'insufficient_information'
                ? {
                    badge: 'bg-amber-50 text-amber-800 border-amber-200',
                    label: 'Insufficient Information',
                    icon: <HelpCircle className="w-4 h-4 text-amber-600" />,
                  }
                : {
                    badge: 'bg-rose-50 text-rose-800 border-rose-200',
                    label: 'Potentially Ineligible',
                    icon: <XCircle className="w-4 h-4 text-rose-600" />,
                  };

          return (
            <div key={item.schemeId} className="glass-card rounded-2xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full border ${statusStyle.badge}`}
                    >
                      {statusStyle.icon}
                      {statusStyle.label}
                    </span>
                    <span className="text-xs font-mono text-slate-500">
                      {item.matchedRulesCount}/{item.totalRulesCount} rule groups met
                    </span>
                    <span className="text-xs text-emerald-700 font-semibold">
                      {item.scheme.benefitAmount}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-bold text-[#111827]">{item.scheme.name}</h3>
                  <p className="text-xs text-slate-600 mt-0.5">{item.scheme.benefitSummary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleAudit(item.schemeId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-800 hover:bg-slate-200"
                  >
                    Rule Audit {isAuditOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectForForm(item.scheme)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    <FileText className="w-3.5 h-3.5" /> Fill Form
                  </button>
                </div>
              </div>

              {isAuditOpen && (
                <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
                  {item.audit.map((rule) => (
                    <div
                      key={rule.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold ${
                            rule.status === 'PASS'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rule.status === 'MISSING'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {rule.status}
                        </span>
                        <span className="text-slate-800">{rule.label}</span>
                        {rule.orGroup && (
                          <span className="text-[10px] text-slate-500">(OR group: {rule.orGroup})</span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-600">
                        Your value: {rule.actual === null ? 'Not provided' : String(rule.actual)}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span>Last verified: {item.scheme.lastVerifiedDate}</span>
                    <a
                      href={item.scheme.officialPortal}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-700 hover:underline font-medium"
                    >
                      Official Portal ({item.scheme.sourceLabel}) <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
