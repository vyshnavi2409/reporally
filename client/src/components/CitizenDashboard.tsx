import React, { useState } from 'react';
import {
  Search,
  ShieldCheck,
  FileText,
  Megaphone,
  Mic,
  CheckCircle2,
  Play,
  Sparkles,
  Layers,
  AlertTriangle,
  Cpu,
  HeartHandshake,
} from 'lucide-react';
import type { ActiveTab, AuthUser, EvaluationResult, LanguageCode } from '../types';

interface CitizenDashboardProps {
  user: AuthUser;
  language: LanguageCode;
  evaluation: EvaluationResult | null;
  onNavigate: (tab: ActiveTab) => void;
  onOpenVoiceDrawer: () => void;
  onRunDemoScenario: (scenarioId: 'demo1' | 'demo2' | 'demo3' | 'demo4') => void;
}

type ExplainerTab = 'problem' | 'workflow' | 'architecture' | 'impact';

export const CitizenDashboard: React.FC<CitizenDashboardProps> = ({
  user,
  language,
  evaluation,
  onNavigate,
  onOpenVoiceDrawer,
  onRunDemoScenario,
}) => {
  const [explainerTab, setExplainerTab] = useState<ExplainerTab>('problem');

  const totalSchemes = evaluation?.summary.totalSchemes ?? 19;
  const eligibleCount = evaluation?.summary.eligibleCount ?? 0;

  const modules: {
    id: ActiveTab;
    title: string;
    desc: string;
    badge: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'schemes',
      title: 'Find Schemes',
      desc: 'Search Central & State schemes in Telugu, Hindi, or English with official portal links.',
      badge: `${totalSchemes} Verified`,
      icon: <Search className="w-5 h-5 text-indigo-600" />,
    },
    {
      id: 'eligibility',
      title: 'Check Eligibility',
      desc: 'Run transparent rule-by-rule verification (PASS / MISSING / FAIL) with zero AI guessing.',
      badge: eligibleCount > 0 ? `${eligibleCount} Matched` : 'Rule Audit',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
    },
    {
      id: 'forms',
      title: 'Fill Forms',
      desc: 'Plain-language field guides, document checklists, and PDF/TXT application drafts.',
      badge: 'PDF & TXT',
      icon: <FileText className="w-5 h-5 text-sky-600" />,
    },
    {
      id: 'complaints',
      title: 'File Complaints',
      desc: 'Route civic grievances to the exact department with readiness scoring and SLA details.',
      badge: '10 Depts',
      icon: <Megaphone className="w-5 h-5 text-orange-600" />,
    },
  ];

  const demos: { id: 'demo1' | 'demo2' | 'demo3' | 'demo4'; label: string }[] = [
    { id: 'demo1', label: 'Demo 1: Telugu Farmer' },
    { id: 'demo2', label: 'Demo 2: BPL Widow Audit' },
    { id: 'demo3', label: 'Demo 3: PM-KISAN Form' },
    { id: 'demo4', label: 'Demo 4: Water Complaint' },
  ];

  const explainerTabs: { id: ExplainerTab; label: string; icon: React.ReactNode }[] = [
    { id: 'problem', label: '1. The Problem', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    { id: 'workflow', label: '2. How It Works', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'architecture', label: '3. Tech Stack & Accuracy', icon: <Cpu className="w-3.5 h-3.5" /> },
    { id: 'impact', label: '4. Impact & Benefits', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Citizen Dashboard • {user.state || 'All India'} • {language}
          </div>
          <h1 className="font-serif text-3xl font-medium text-[#111827]">
            Namaste, {user.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Signed in as <span className="font-medium text-slate-800">{user.email}</span>. Explore how JanSahayak AI works or launch any live module below.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onRunDemoScenario('demo1')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-orange-50 border border-orange-200 text-orange-800 text-xs font-semibold hover:bg-orange-100"
          >
            <Play className="w-3.5 h-3.5" /> Try Telugu Demo
          </button>
          <button
            type="button"
            onClick={onOpenVoiceDrawer}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            <Mic className="w-4 h-4 text-orange-400" />
            Open Voice Assistant
          </button>
        </div>
      </section>

      {/* Live Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Verified Schemes
          </p>
          <p className="text-2xl font-extrabold text-[#111827] mt-1">{totalSchemes}</p>
          <p className="text-xs text-slate-500 mt-0.5">Central &amp; Telangana</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
            Eligible Matched
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{eligibleCount}</p>
          <p className="text-xs text-slate-500 mt-0.5">Rule-audited results</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-orange-700 uppercase tracking-wider">
            Civic Departments
          </p>
          <p className="text-2xl font-extrabold text-orange-700 mt-1">10</p>
          <p className="text-xs text-slate-500 mt-0.5">With SLA &amp; helplines</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">
            Languages Supported
          </p>
          <p className="text-lg font-extrabold text-indigo-700 mt-1.5">తెలుగు • हिंदी • EN</p>
          <p className="text-xs text-slate-500 mt-0.5">Voice &amp; text intake</p>
        </div>
      </section>

      {/* Interactive Project Explainer Section (For Presenting / Explaining the Project) */}
      <section className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
              Project Overview • Track 05 (Citizens)
            </span>
            <h2 className="font-serif text-2xl font-medium text-[#111827] mt-0.5">
              How JanSahayak AI Solves Citizen Service Access
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {explainerTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setExplainerTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  explainerTab === t.id
                    ? 'bg-[#111827] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {explainerTab === 'problem' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-orange-50/70 border border-orange-200">
              <p className="font-bold text-orange-900 text-sm mb-1.5">1. Language &amp; Literacy Gap</p>
              <p className="text-slate-700 leading-relaxed">
                Most government scheme portals and grievance forms are written in complex English, locking out millions of Telugu, Hindi, and regional-language citizens.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
              <p className="font-bold text-indigo-900 text-sm mb-1.5">2. AI Hallucination Risk</p>
              <p className="text-slate-700 leading-relaxed">
                Generic AI chatbots frequently invent fake government policies, guess wrong income/age thresholds, or generate broken official links.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <p className="font-bold text-emerald-900 text-sm mb-1.5">3. Rejected Forms &amp; Ignored Complaints</p>
              <p className="text-slate-700 leading-relaxed">
                Applications get rejected due to missing documents, while public grievances go unanswered because they reach the wrong department without SLA details.
              </p>
            </div>
          </div>
        )}

        {explainerTab === 'workflow' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {[
              {
                step: 'Step 1 • Voice / Text Intake',
                text: 'Citizen speaks or types in Telugu, Hindi, or English via Web Speech API or Gemini Audio.',
              },
              {
                step: 'Step 2 • Grounded Retrieval',
                text: 'Knowledge base searches 19 verified Central & Telangana schemes (verified 2026-03-01).',
              },
              {
                step: 'Step 3 • Deterministic Rule Audit',
                text: 'Explicit code evaluates PASS / MISSING / FAIL rules and asks targeted trilingual follow-ups.',
              },
              {
                step: 'Step 4 • Actionable Outcome',
                text: 'Download pre-filled application PDF/TXT or formal civic complaint petitions with SLA routing.',
              },
            ].map((item) => (
              <div key={item.step} className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-[#111827] mb-1">{item.step}</p>
                <p className="text-slate-600 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        )}

        {explainerTab === 'architecture' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="font-bold text-[#111827] text-sm">Full-Stack Architecture</p>
              <p className="text-slate-700">• <strong>Frontend:</strong> React 18, TypeScript, Tailwind CSS, Web Speech API, jsPDF</p>
              <p className="text-slate-700">• <strong>Backend:</strong> Node.js 22, Express REST API, scrypt Email/Password Auth</p>
              <p className="text-slate-700">• <strong>AI &amp; RAG:</strong> Gemini 2.5 Flash + deterministic multilingual fallback</p>
              <p className="text-slate-700">• <strong>Database:</strong> PostgreSQL schema (`schema.sql`) with local JSON fallback</p>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <p className="font-bold text-emerald-950 text-sm">Accuracy &amp; Privacy Guarantees</p>
              <p className="text-emerald-900">✓ <strong>0% Policy Hallucination:</strong> Rules run in deterministic code, never LLM guesswork</p>
              <p className="text-emerald-900">✓ <strong>10/10 Automated Tests Passing:</strong> Verified across all 4 hackathon scenarios</p>
              <p className="text-emerald-900">✓ <strong>Privacy-First:</strong> Explicit consent before saving drafts; zero Aadhaar/OTP stored</p>
              <p className="text-emerald-900">✓ <strong>Confirmation Gates:</strong> Never fabricates official portal submissions</p>
            </div>
          </div>
        )}

        {explainerTab === 'impact' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
              <p className="font-bold text-indigo-950 text-sm mb-1">For Citizens</p>
              <p className="text-slate-700 leading-relaxed">
                Discover Central &amp; State welfare benefits in minutes in Telugu, Hindi, or English without middlemen or travel.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <p className="font-bold text-emerald-950 text-sm mb-1">Higher Approval Rates</p>
              <p className="text-slate-700 leading-relaxed">
                Plain-language field guides and interactive document checklists prevent rejections caused by missing paperwork.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
              <p className="font-bold text-amber-950 text-sm mb-1">Accountable Governance</p>
              <p className="text-slate-700 leading-relaxed">
                0–100 complaint readiness scoring and department SLA routing ensure civic issues reach the right nodal officer complete on day one.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 4 Citizen Service Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {modules.map((card) => (
          <button
            key={card.id}
            onClick={() => onNavigate(card.id)}
            className="text-left p-5 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">{card.icon}</div>
              <span className="text-[11px] font-mono text-slate-500">{card.badge}</span>
            </div>
            <h2 className="text-base font-bold text-[#111827] group-hover:text-indigo-700">
              {card.title}
            </h2>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{card.desc}</p>
          </button>
        ))}
      </section>

      {/* Quick Demo Scenarios */}
      <section className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#111827]">
          <Sparkles className="w-4 h-4 text-orange-500" />
          Launch Live Scenarios:
        </div>
        <div className="flex flex-wrap gap-2">
          {demos.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onRunDemoScenario(d.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-50 border border-slate-200 hover:border-indigo-300 text-xs font-medium text-slate-700 hover:text-indigo-700"
            >
              <Play className="w-3 h-3 text-indigo-500" />
              {d.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
