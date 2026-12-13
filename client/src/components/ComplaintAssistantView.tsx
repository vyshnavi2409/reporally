import React, { useEffect, useState } from 'react';
import {
  Megaphone,
  Download,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Save,
} from 'lucide-react';
import { api } from '../utils/api';
import { exportComplaintPDF, exportComplaintTXT } from '../utils/exporters';
import type { ComplaintDraftResult, DemoTrackingRecord, LanguageCode } from '../types';

interface ComplaintAssistantViewProps {
  language: LanguageCode;
  initialComplaint: ComplaintDraftResult | null;
  consentGiven: boolean;
  onConsentChange: (val: boolean) => void;
}

export const ComplaintAssistantView: React.FC<ComplaintAssistantViewProps> = ({
  language,
  initialComplaint,
  consentGiven,
  onConsentChange,
}) => {
  const [issueSummary, setIssueSummary] = useState(
    initialComplaint?.issueSummary ||
      'Drinking water pipeline is leaking and there has been no tap water supply in Ward 14.'
  );
  const [location, setLocation] = useState(initialComplaint?.location || 'Ward 14, Warangal');
  const [duration, setDuration] = useState(initialComplaint?.duration || '5 days');
  const [complainantName, setComplainantName] = useState(initialComplaint?.complainantName || '');
  const [urgency, setUrgency] = useState('high');

  const [routed, setRouted] = useState<ComplaintDraftResult | null>(initialComplaint);
  const [editedText, setEditedText] = useState(initialComplaint?.formalPetition || '');
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDemoModal, setConfirmDemoModal] = useState(false);
  const [trackingRecords, setTrackingRecords] = useState<DemoTrackingRecord[]>([]);

  const loadTracking = async () => {
    try {
      const res = await api.listDemoTracking();
      setTrackingRecords(res.records);
    } catch {
      // ignore initial error
    }
  };

  useEffect(() => {
    loadTracking();
  }, []);

  useEffect(() => {
    if (initialComplaint) {
      setRouted(initialComplaint);
      setIssueSummary(initialComplaint.issueSummary);
      setLocation(initialComplaint.location);
      setDuration(initialComplaint.duration);
      setComplainantName(initialComplaint.complainantName);
      setEditedText(initialComplaint.formalPetition);
    }
  }, [initialComplaint]);

  const handleGenerateDraft = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setStatusMessage(null);
    try {
      const res = await api.draftComplaint({
        issueSummary,
        location,
        duration,
        complainantName,
        urgency,
        language,
      });
      setRouted(res);
      setEditedText(res.formalPetition);
    } catch (err: any) {
      setStatusMessage(err.message || 'Could not generate complaint draft.');
    }
  };

  useEffect(() => {
    if (!routed) {
      handleGenerateDraft();
    }
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(editedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSaveComplaintDraft = async () => {
    if (!routed) return;
    setStatusMessage(null);
    try {
      const res = await api.saveComplaintDraft({
        category: routed.category,
        departmentName: routed.department.departmentName,
        subject: routed.subject,
        location,
        duration,
        draftText: editedText,
        language,
        readinessScore: routed.readinessScore,
        consentGiven,
      });
      setStatusMessage(`Complaint draft saved (ID: ${res.draft.id}). Not submitted to government yet.`);
    } catch (err: any) {
      setStatusMessage(err.message || 'Could not save draft.');
    }
  };

  const handleCreateDemoTracking = async () => {
    if (!routed) return;
    setConfirmDemoModal(false);
    try {
      const res = await api.createDemoTracking({
        departmentName: routed.department.departmentName,
        summary: `${routed.subject}: ${issueSummary.slice(0, 90)}`,
        slaDays: routed.department.slaDays,
        confirmedDemo: true,
      });
      setTrackingRecords((prev) => [res.record, ...prev]);
      setStatusMessage(
        `Simulated demo tracker logged (${res.record.demoReferenceCode}). Remember: this is demo-only, not an official government filing.`
      );
    } catch (err: any) {
      setStatusMessage(err.message || 'Could not create demo tracking record.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-6">
        <h2 className="font-serif text-2xl font-medium text-[#111827]">
          Structured Civic Complaint Assistant
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Describe any public-service issue in Telugu, Hindi, or English. We identify the responsible department, check readiness, and generate an editable petition draft.
        </p>

        <form onSubmit={handleGenerateDraft} className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <label className="md:col-span-2 space-y-1">
            <span className="text-slate-700 font-semibold">Public-Service Issue Description</span>
            <textarea
              rows={2}
              value={issueSummary}
              onChange={(e) => setIssueSummary(e.target.value)}
              placeholder="Describe the problem (e.g. Ward 14 water supply stopped, transformer burnt, pension delayed...)"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            />
          </label>

          <label className="space-y-1">
            <span className="text-slate-600 font-medium">Ward / Village / District</span>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Ward 14, Warangal"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
            />
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-slate-600 font-medium">Duration</span>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 5 days"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 font-medium">Your Name</span>
              <input
                type="text"
                value={complainantName}
                onChange={(e) => setComplainantName(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-600 font-medium">Urgency</span>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[#111827]"
              >
                <option value="normal">Normal</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
          </div>

          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#111827] text-white font-semibold hover:bg-slate-800"
            >
              <Megaphone className="w-4 h-4" /> Route &amp; Update Draft
            </button>
          </div>
        </form>
      </div>

      {routed && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Routing & Readiness Score */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div>
              <span className="text-[11px] font-mono uppercase text-orange-700 font-semibold">
                Matched Civic Authority
              </span>
              <h3 className="text-base font-bold text-[#111827] mt-1">
                {routed.department.departmentName}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Nodal Officer: {routed.department.nodalOfficer}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="text-[10px] text-emerald-700">Target SLA</p>
                <p className="font-bold text-emerald-900">{routed.department.slaDays} Days</p>
              </div>
              <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="text-[10px] text-indigo-700">Helpline</p>
                <p className="font-bold text-indigo-900">{routed.department.helpline}</p>
              </div>
            </div>

            <a
              href={routed.department.officialPortal}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-indigo-700 hover:underline font-medium"
            >
              Official Portal: {routed.department.portalName} <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <div className="pt-3 border-t border-slate-200">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-[#111827]">Complaint Readiness Score</span>
                <span
                  className={`text-xs font-mono font-bold ${
                    routed.readinessScore >= 80 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {routed.readinessScore}/100
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden mb-3">
                <div
                  className={`h-full transition-all ${
                    routed.readinessScore >= 80 ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${routed.readinessScore}%` }}
                />
              </div>
              <div className="space-y-1.5">
                {routed.checklist.map((item) => (
                  <div key={item.key} className="flex items-center gap-2 text-[11px]">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${item.met ? 'text-emerald-600' : 'text-slate-300'}`}
                    />
                    <span className={item.met ? 'text-slate-800' : 'text-slate-400'}>
                      {item.label} (+{item.points})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Editable Draft + Downloads */}
          <div className="lg:col-span-2 glass-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[#111827]">Editable Structured Complaint Draft</h3>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs text-slate-800 hover:bg-slate-200"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Text'}
              </button>
            </div>

            <textarea
              rows={12}
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:border-indigo-400"
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => onConsentChange(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600"
                />
                Consent to save draft locally
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSaveComplaintDraft}
                  disabled={!consentGiven}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-[#111827] disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" /> Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => exportComplaintPDF(routed, editedText)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111827] text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportComplaintTXT(routed, editedText)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-300 text-xs font-semibold text-[#111827] hover:bg-slate-50"
                >
                  <Download className="w-3.5 h-3.5" /> Download TXT
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDemoModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-50 border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  <Clock className="w-3.5 h-3.5" /> Log Demo Tracker
                </button>
              </div>
            </div>

            {statusMessage && <p className="text-xs text-emerald-700 font-medium">{statusMessage}</p>}
          </div>
        </div>
      )}

      {/* Clearly Labelled Demo Tracking Section */}
      <section className="glass-card rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-[#111827]">
              Complaint Tracking Preview (SIMULATED DEMO DATA ONLY)
            </h3>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            DEMO SIMULATION — NOT OFFICIAL GOVT PORTAL
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {trackingRecords.map((rec) => (
            <div
              key={rec.id}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono font-bold text-amber-800">{rec.demoReferenceCode}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                  {rec.stage}
                </span>
              </div>
              <p className="font-semibold text-[#111827]">{rec.departmentName}</p>
              <p className="text-slate-700">{rec.summary}</p>
              <p className="text-[10px] text-amber-800">{rec.disclaimer}</p>
            </div>
          ))}
        </div>
      </section>

      {confirmDemoModal && routed && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 space-y-4 border border-slate-200 shadow-2xl">
            <h4 className="text-base font-bold text-[#111827]">Confirm Simulated Demo Tracking</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              This creates a <strong>clearly labelled simulated demo record</strong> locally so you can preview tracking.
              To file an official grievance, please copy/download your draft and submit it at{' '}
              <span className="text-indigo-700 font-mono">{routed.department.officialPortal}</span>.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDemoModal(false)}
                className="px-4 py-2 rounded-full bg-slate-100 text-xs text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateDemoTracking}
                className="px-4 py-2 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800"
              >
                Confirm Demo Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
