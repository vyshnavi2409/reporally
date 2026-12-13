import React, { useState } from 'react';
import {
  Search,
  ShieldCheck,
  FileText,
  Megaphone,
  Mic,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Lock,
  ExternalLink,
  Volume2,
} from 'lucide-react';
import type { ActiveTab, AuthUser, EvaluationResult, LanguageCode } from '../types';

interface DashboardHomeProps {
  language: LanguageCode;
  evaluation: EvaluationResult | null;
  currentUser: AuthUser | null;
  onNavigate: (tab: ActiveTab) => void;
  onQuickAsk: (text: string) => void;
  onOpenVoiceDrawer: () => void;
  onRunDemoScenario: (scenarioId: 'demo1' | 'demo2' | 'demo3' | 'demo4') => void;
}

const COPY = {
  'en-IN': {
    eyebrow: "India's Grounded Citizen AI Platform",
    title: 'AI for every citizen from India',
    subtitle:
      'Built on verified government rules. Powered by multilingual voice in Telugu, Hindi & English. Delivering transparent eligibility, forms & grievances.',
    platformHeading: 'The Citizen Platform\nIndia Relies On',
    placeholder: 'Ask in Telugu, Hindi, or English — e.g. "I am a Telangana farmer with 2 acres..."',
  },
  'te-IN': {
    eyebrow: 'భారతదేశపు విశ్వసనీయ పౌర AI వేదిక',
    title: 'ప్రతి భారతీయ పౌరుడి కోసం AI',
    subtitle:
      'ధృవీకరించబడిన ప్రభుత్వ నియమాలపై ఆధారితం. తెలుగు, హిందీ మరియు ఇంగ్లీష్ వాయిస్‌తో పథకాలు, ఫారాలు మరియు ఫిర్యాదుల సహాయం.',
    platformHeading: 'ప్రతి పౌరుడు విశ్వసించే\nసహాయక వేదిక',
    placeholder: 'తెలుగులో అడగండి — ఉదా: "నేను తెలంగాణ రైతును, 2 ఎకరాల భూమి ఉంది..."',
  },
  'hi-IN': {
    eyebrow: 'भारत का विश्वसनीय नागरिक AI मंच',
    title: 'भारत के हर नागरिक के लिए AI',
    subtitle:
      'सत्यापित सरकारी नियमों पर आधारित। तेलुगु, हिंदी और अंग्रेजी आवाज़ में योजनाएं, फॉर्म और शिकायतों की पारदर्शी सहायता।',
    platformHeading: 'हर नागरिक के लिए\nसरल और सटीक मंच',
    placeholder: 'हिंदी में पूछें — उदा: "मेरी उम्र 66 साल है, विधवा हूँ और BPL कार्ड है..."',
  },
};

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  language,
  evaluation,
  currentUser,
  onNavigate,
  onQuickAsk,
  onOpenVoiceDrawer,
  onRunDemoScenario,
}) => {
  const [quickInput, setQuickInput] = useState('');
  const [showcaseTab, setShowcaseTab] = useState<
    'ask' | 'schemes' | 'eligibility' | 'forms' | 'complaints'
  >('ask');

  const c = COPY[language] || COPY['en-IN'];
  const eligibleCount = evaluation?.summary.eligibleCount ?? 0;
  const totalSchemes = evaluation?.summary.totalSchemes ?? 19;

  const showcaseTabs: {
    id: 'ask' | 'schemes' | 'eligibility' | 'forms' | 'complaints';
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: 'ask', label: 'Ask AI', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'schemes', label: 'Find Schemes', icon: <Search className="w-4 h-4" /> },
    { id: 'eligibility', label: 'Eligibility Rules', icon: <ShieldCheck className="w-4 h-4" /> },
    { id: 'forms', label: 'Form Checklist', icon: <FileText className="w-4 h-4" /> },
    { id: 'complaints', label: 'Voice Grievance', icon: <Volume2 className="w-4 h-4" /> },
  ];

  const demos: { id: 'demo1' | 'demo2' | 'demo3' | 'demo4'; label: string }[] = [
    { id: 'demo1', label: 'Telugu Farmer Query' },
    { id: 'demo2', label: 'BPL Widow Audit' },
    { id: 'demo3', label: 'PM-KISAN Checklist' },
    { id: 'demo4', label: 'Ward 14 Complaint' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickInput.trim();
    if (!trimmed) {
      onOpenVoiceDrawer();
      return;
    }
    setQuickInput('');
    onQuickAsk(trimmed);
  };

  return (
    <div className="bg-white">
      {/* 1. Sarvam-Inspired Saffron-to-Lavender Mesh Hero */}
      <section className="sarvam-hero-mesh pt-14 pb-20 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          {/* Ornamental Flourish */}
          <div className="flex items-center justify-center gap-3 mb-4 opacity-90">
            <span className="w-12 h-px bg-white/80" />
            <svg className="w-6 h-4 text-white" viewBox="0 0 24 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 14C9 14 7 11 7 8C7 5 9.5 3 12 2C14.5 3 17 5 17 8C17 11 15 14 12 14Z" />
              <path d="M2 12C4.5 12 6 9.5 6 7M22 12C19.5 12 18 9.5 18 7" />
            </svg>
            <span className="w-12 h-px bg-white/80" />
          </div>

          <div className="inline-block border-y border-indigo-400/40 py-1 px-4 mb-6">
            <span className="text-xs font-semibold tracking-wide text-indigo-700">
              {c.eyebrow}
            </span>
          </div>

          <h1 className="font-serif text-4xl sm:text-6xl font-medium text-[#111827] tracking-tight leading-[1.08]">
            {c.title}
          </h1>

          <p className="mt-5 text-sm sm:text-base text-slate-700 max-w-xl mx-auto leading-relaxed">
            {c.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(currentUser ? 'eligibility' : 'signup')}
              className="px-6 py-3 rounded-full bg-[#111827] text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 transition-colors shadow-sm"
            >
              {currentUser ? 'Check Eligibility' : 'Sign up'}
            </button>
            <button
              type="button"
              onClick={onOpenVoiceDrawer}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#111827] border border-slate-200 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition-colors shadow-sm"
            >
              <Mic className="w-4 h-4 text-orange-500" />
              Try Voice Assistant
            </button>
          </div>
        </div>
      </section>

      {/* 2. Interactive Tabbed Showcase ("The Citizen Platform India Relies On") */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <h2 className="font-serif text-3xl sm:text-5xl text-center text-[#111827] font-medium whitespace-pre-line leading-tight mb-10">
          {c.platformHeading}
        </h2>

        <div className="rounded-3xl border border-slate-200 overflow-hidden shadow-lg shadow-indigo-950/5 bg-white">
          {/* Top Tabs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 border-b border-slate-200 bg-slate-50/70">
            {showcaseTabs.map((tab) => {
              const active = showcaseTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setShowcaseTab(tab.id);
                    if (tab.id !== 'ask') onNavigate(tab.id);
                  }}
                  className={`flex items-center justify-center gap-2 py-3.5 px-3 text-xs font-semibold transition-colors border-b-2 ${
                    active
                      ? 'bg-white text-indigo-600 border-indigo-600'
                      : 'text-slate-600 border-transparent hover:text-[#111827] hover:bg-white/60'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Soft Lavender Interactive Canvas */}
          <div className="sarvam-workbench-glow px-6 py-12 sm:py-16">
            <div className="max-w-2xl mx-auto text-center space-y-6">
              {/* Demo Starter Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {demos.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onRunDemoScenario(d.id)}
                    className="px-4 py-2 rounded-full bg-white border border-slate-200/90 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 shadow-xs transition-all"
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {/* Clean Prompt Input Box */}
              <form
                onSubmit={handleSubmit}
                className="bg-white rounded-2xl border border-slate-200 shadow-md shadow-indigo-950/5 p-3.5 text-left"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={quickInput}
                    onChange={(e) => setQuickInput(e.target.value)}
                    placeholder={c.placeholder}
                    className="flex-1 text-sm text-[#111827] placeholder:text-slate-400 bg-transparent px-2 py-1.5 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Ask JanSahayak AI"
                    className="p-2.5 rounded-xl bg-[#111827] text-white hover:bg-slate-800 transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenVoiceDrawer}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 font-medium hover:bg-orange-100"
                    >
                      <Mic className="w-3 h-3" /> Voice Input
                    </button>
                    <span>Grounded in</span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                      {totalSchemes} Verified Schemes
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                      Rule Engine
                    </span>
                  </div>
                  {eligibleCount > 0 && (
                    <span className="text-emerald-700 font-semibold">
                      {eligibleCount} eligible matched
                    </span>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Four Feature Modules Grid */}
      <section className="max-w-5xl mx-auto px-4 pb-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              id: 'schemes' as ActiveTab,
              title: 'Find Schemes',
              desc: 'Search Central & State schemes in Telugu, Hindi, or English with official portal links.',
              badge: `${totalSchemes} Schemes`,
              icon: <Search className="w-5 h-5 text-indigo-600" />,
            },
            {
              id: 'eligibility' as ActiveTab,
              title: 'Check Eligibility',
              desc: 'Rule-by-rule audit showing potentially eligible, insufficient info, or ineligible.',
              badge: eligibleCount > 0 ? `${eligibleCount} Matched` : 'Rule Audit',
              icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
            },
            {
              id: 'forms' as ActiveTab,
              title: 'Fill Forms',
              desc: 'Plain-language field guides, document checklists, and PDF / TXT draft downloads.',
              badge: 'PDF & TXT',
              icon: <FileText className="w-5 h-5 text-sky-600" />,
            },
            {
              id: 'complaints' as ActiveTab,
              title: 'File Complaints',
              desc: 'Department routing, readiness score, formal petition PDF & demo tracker.',
              badge: '10 Depts',
              icon: <Megaphone className="w-5 h-5 text-orange-600" />,
            },
          ].map((card) => (
            <button
              key={card.id}
              onClick={() => onNavigate(card.id)}
              className="text-left p-5 rounded-2xl bg-[#FAFAFA] border border-slate-200 hover:border-indigo-300 hover:bg-white hover:shadow-md transition-all group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">{card.icon}</div>
                <span className="text-[11px] font-mono text-slate-500">{card.badge}</span>
              </div>
              <h3 className="text-base font-bold text-[#111827] group-hover:text-indigo-700">
                {card.title}
              </h3>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{card.desc}</p>
            </button>
          ))}
        </div>
      </section>

      {/* 4. Security & Governance Strip (Screenshot 3 Inspiration) */}
      <section className="max-w-5xl mx-auto px-4 pb-14">
        <div className="rounded-3xl bg-[#FAFAFA] border border-slate-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-md">
            <h3 className="text-xl font-bold text-[#111827]">Accuracy &amp; citizen privacy</h3>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Every eligibility result is traced to explicit government rules. We require user consent before storing drafts, never collect Aadhaar/OTP secrets, and never fabricate submissions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" /> Verified 2026-03-01
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Zero Policy Hallucination
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-50 border border-orange-200 text-orange-800 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" /> Consent-First Storage
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              <ExternalLink className="w-3.5 h-3.5" /> Official Portal Links
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              Full Rule Audit Trail
            </span>
          </div>
        </div>
      </section>

      {/* 5. Dark Indigo Radial Globe CTA Banner (Screenshot 4 Inspiration) */}
      <section className="max-w-5xl mx-auto px-4 pb-16">
        <div className="sarvam-cta-banner rounded-3xl p-10 sm:p-14 text-center relative overflow-hidden">
          <svg
            className="absolute inset-x-0 bottom-0 w-full h-44 opacity-20 pointer-events-none"
            viewBox="0 0 800 200"
            fill="none"
          >
            <ellipse cx="400" cy="210" rx="340" ry="150" stroke="white" strokeWidth="1" />
            <ellipse cx="400" cy="210" rx="220" ry="150" stroke="white" strokeWidth="1" />
            <ellipse cx="400" cy="210" rx="100" ry="150" stroke="white" strokeWidth="1" />
            <line x1="60" y1="160" x2="740" y2="160" stroke="white" strokeWidth="1" />
          </svg>

          <div className="relative z-10 max-w-xl mx-auto space-y-6">
            <h2 className="font-serif text-3xl sm:text-5xl font-medium text-white leading-tight">
              Access India&apos;s Welfare Schemes with JanSahayak
            </h2>
            <div className="flex justify-center">
              <span className="text-white text-2xl">✦</span>
            </div>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate(currentUser ? 'schemes' : 'signup')}
                className="px-6 py-2.5 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 border border-white/15 transition-colors"
              >
                {currentUser ? 'Explore All Schemes' : 'Sign Up'}
              </button>
              <button
                type="button"
                onClick={() => onRunDemoScenario('demo1')}
                className="px-6 py-2.5 rounded-full bg-white/95 text-[#111827] text-xs font-semibold hover:bg-white transition-colors"
              >
                Try Telugu Demo
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
