import React, { useEffect, useState } from 'react';
import {
  FileText,
  CheckSquare,
  Square,
  Download,
  ExternalLink,
  HelpCircle,
  Save,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../utils/api';
import { exportApplicationPDF, exportApplicationTXT } from '../utils/exporters';
import type { CitizenProfile, EvaluationResult, LanguageCode, Scheme } from '../types';

interface FormAssistantViewProps {
  language: LanguageCode;
  schemes: Scheme[];
  selectedScheme: Scheme | null;
  onSelectScheme: (scheme: Scheme) => void;
  profile: CitizenProfile;
  evaluation: EvaluationResult | null;
  consentGiven: boolean;
  onConsentChange: (val: boolean) => void;
}

export const FormAssistantView: React.FC<FormAssistantViewProps> = ({
  language,
  schemes,
  selectedScheme,
  onSelectScheme,
  profile,
  evaluation,
  consentGiven,
  onConsentChange,
}) => {
  const activeScheme = selectedScheme || schemes[0] || null;
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmPortalModal, setConfirmPortalModal] = useState(false);

  useEffect(() => {
    if (!activeScheme) return;
    const prefilled: Record<string, string> = {
      applicantName: profile.name || '',
      state: profile.state || '',
      district: profile.district || '',
      age: profile.age !== undefined ? String(profile.age) : '',
      occupation: profile.occupation || '',
      annualIncomeINR: profile.annualIncomeINR !== undefined ? String(profile.annualIncomeINR) : '',
    };
    for (const field of activeScheme.fieldExplanations) {
      if (!(field.key in prefilled)) {
        prefilled[field.key] = '';
      }
    }
    setFormData(prefilled);
    setCheckedDocs([]);
    setSaveNotice(null);
  }, [activeScheme?.id, profile.name, profile.state, profile.age, profile.occupation, profile.annualIncomeINR]);

  if (!activeScheme) {
    return <div className="glass-card rounded-2xl p-6 text-sm text-slate-600">Loading schemes...</div>;
  }

  const audit =
    evaluation?.results.find((r) => r.schemeId === activeScheme.id)?.audit || [];

  const toggleDoc = (name: string) => {
    setCheckedDocs((prev) =>
      prev.includes(name) ? prev.filter((d) => d !== name) : [...prev, name]
    );
  };

  const handleSaveDraft = async () => {
    setSaveNotice(null);
    try {
      const res = await api.saveApplicationDraft({
        schemeId: activeScheme.id,
        applicantName: formData.applicantName || 'Citizen Draft',
        language,
        formData,
        checkedDocuments: checkedDocs,
        consentGiven,
      });
      setSaveNotice(`Draft saved locally (ID: ${res.draft.id}). Review before submitting on official portal.`);
    } catch (err: any) {
      setSaveNotice(err.message || 'Could not save draft.');
    }
  };

  const readinessPct =
    activeScheme.documentsRequired.length > 0
      ? Math.round((checkedDocs.length / activeScheme.documentsRequired.length) * 100)
      : 100;

  return (
    <div className="space-y-5">
      {/* Scheme Selector */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#111827]">
              Application Form &amp; Document Assistant
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Plain-language field guides, document checklist, and downloadable application drafts (no sensitive Aadhaar/OTP stored).
            </p>
          </div>
          <select
            aria-label="Choose government scheme"
            value={activeScheme.id}
            onChange={(e) => {
              const found = schemes.find((s) => s.id === e.target.value);
              if (found) onSelectScheme(found);
            }}
            className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#111827] max-w-sm"
          >
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName} — {s.benefitAmount}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Editable Draft & Plain Language Explanations */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-600" /> Editable Application Draft
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Verified {activeScheme.lastVerifiedDate}
            </span>
          </div>

          <div className="space-y-3">
            {activeScheme.fieldExplanations.map((field) => (
              <div key={field.key} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#111827]">{field.label}</label>
                  {formData[field.key] && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                      Pre-filled ✓
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-600 mb-2 flex items-start gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  <span>
                    {field.simpleExplanation} (Example: <span className="text-slate-800 font-medium">{field.example}</span>)
                  </span>
                </p>
                <input
                  type="text"
                  value={formData[field.key] || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  placeholder={field.example}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-[#111827] focus:outline-none focus:border-indigo-400"
                />
              </div>
            ))}
          </div>

          {/* Consent + Save + Download */}
          <div className="pt-3 border-t border-slate-200 space-y-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => onConsentChange(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600"
              />
              I give consent to save this non-sensitive application draft
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={!consentGiven}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-[#111827] hover:bg-slate-200 disabled:opacity-40"
              >
                <Save className="w-3.5 h-3.5" /> Save Draft
              </button>
              <button
                type="button"
                onClick={() => exportApplicationPDF(activeScheme, formData, checkedDocs, audit)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111827] text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" /> Download PDF
              </button>
              <button
                type="button"
                onClick={() => exportApplicationTXT(activeScheme, formData, checkedDocs, audit)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-300 text-xs font-semibold text-[#111827] hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" /> Download TXT
              </button>
            </div>
            {saveNotice && <p className="text-xs text-emerald-700 font-medium">{saveNotice}</p>}
          </div>
        </div>

        {/* Document Checklist & Step-by-Step Guide */}
        <div className="space-y-4">
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-[#111827]">Document Readiness Checklist</h3>
              <span className="text-xs font-mono text-emerald-700 font-semibold">{readinessPct}% Ready</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-4">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${readinessPct}%` }}
              />
            </div>

            <div className="space-y-2.5">
              {activeScheme.documentsRequired.map((doc) => {
                const checked = checkedDocs.includes(doc.name);
                return (
                  <button
                    key={doc.name}
                    type="button"
                    onClick={() => toggleDoc(doc.name)}
                    className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-colors ${
                      checked
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-[#111827]">
                        {doc.name}{' '}
                        {doc.mandatory && (
                          <span className="text-[10px] text-orange-700 font-normal">(Required)</span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-0.5">{doc.purpose}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h3 className="text-base font-bold text-[#111827]">How to Submit Safely</h3>
            <p className="text-[11px] text-slate-500">Mode: {activeScheme.applicationMode}</p>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-700">
              {activeScheme.applicationSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setConfirmPortalModal(true)}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold hover:bg-indigo-100"
            >
              Proceed to Official Portal <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Gate Modal before external portal */}
      {confirmPortalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 space-y-4 border border-slate-200 shadow-2xl">
            <div className="flex items-center gap-2 text-orange-600">
              <ShieldAlert className="w-5 h-5" />
              <h4 className="text-base font-bold text-[#111827]">Confirm Before Opening Official Portal</h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              JanSahayak AI has prepared your draft locally, but <strong>never submits forms automatically</strong>.
              Please verify all details on the official portal:
            </p>
            <p className="text-xs font-mono text-indigo-700 break-all">{activeScheme.officialPortal}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPortalModal(false)}
                className="px-4 py-2 rounded-full bg-slate-100 text-xs text-slate-700 hover:bg-slate-200"
              >
                Cancel
              </button>
              <a
                href={activeScheme.officialPortal}
                target="_blank"
                rel="noreferrer"
                onClick={() => setConfirmPortalModal(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111827] text-xs font-semibold text-white hover:bg-slate-800"
              >
                Open Official Site <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
