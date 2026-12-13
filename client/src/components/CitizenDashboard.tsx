import React from 'react';
import {
  Search,
  ShieldCheck,
  FileText,
  Megaphone,
  Mic,
  CheckCircle2,
  Play,
  Sparkles,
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

export const CitizenDashboard: React.FC<CitizenDashboardProps> = ({
  user,
  language,
  evaluation,
  onNavigate,
  onOpenVoiceDrawer,
  onRunDemoScenario,
}) => {
  const totalSchemes = evaluation?.summary.totalSchemes ?? 19;
  const eligibleCount = evaluation?.summary.eligibleCount ?? 0;
  const insufficientCount = evaluation?.summary.insufficientCount ?? 0;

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

  return (
    <div className="space-y-6">
      {/* Welcome & Status Banner */}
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
            You are signed in ({user.email}). Choose a service module below or speak to JanSahayak AI.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenVoiceDrawer}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors shrink-0"
        >
          <Mic className="w-4 h-4 text-orange-400" />
          Open AI Voice Assistant
        </button>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Verified Knowledge Base
          </p>
          <p className="text-2xl font-extrabold text-[#111827] mt-1">{totalSchemes} Schemes</p>
          <p className="text-xs text-slate-500 mt-0.5">Central &amp; Telangana • Verified 2026-03-01</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
            Potentially Eligible
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{eligibleCount}</p>
          <p className="text-xs text-slate-500 mt-0.5">Rule-audited against your profile</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider">
            Need 1–2 Answers
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{insufficientCount}</p>
          <p className="text-xs text-slate-500 mt-0.5">Answer quick questions in Eligibility</p>
        </div>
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
          Quick Demo Scenarios:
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
