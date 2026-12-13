import React, { useEffect, useState } from 'react';
import {
  Search,
  ExternalLink,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Calendar,
  Loader2,
} from 'lucide-react';
import { api } from '../utils/api';
import type { LanguageCode, Scheme } from '../types';

interface FindSchemesViewProps {
  language: LanguageCode;
  onSelectForForm: (scheme: Scheme) => void;
  onCheckEligibility: () => void;
}

const CATEGORIES = [
  'All',
  'Agriculture',
  'Healthcare',
  'Pension',
  'Housing',
  'Food Security',
  'Education',
  'Women & Child',
  'Livelihood & Credit',
];

const STATES = ['All', 'Telangana', 'Andhra Pradesh', 'Uttar Pradesh', 'Maharashtra', 'Bihar'];

export const FindSchemesView: React.FC<FindSchemesViewProps> = ({
  language,
  onSelectForForm,
  onCheckEligibility,
}) => {
  const [query, setQuery] = useState('');
  const [stateFilter, setStateFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [occupationFilter, setOccupationFilter] = useState('');
  const [results, setResults] = useState<{ scheme: Scheme; matchedTerms: string[] }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const runSearch = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.searchSchemes({
        q: query,
        state: stateFilter === 'All' ? '' : stateFilter,
        category: categoryFilter === 'All' ? '' : categoryFilter,
        occupation: occupationFilter,
      });
      setResults(data.results.map((r) => ({ scheme: r.scheme, matchedTerms: r.matchedTerms })));
    } catch (err: any) {
      setError(err.message || 'Failed to search schemes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch();
  }, [stateFilter, categoryFilter, occupationFilter]);

  const getLocalizedName = (s: Scheme) => {
    if (language === 'te-IN' && s.localNames?.te) return s.localNames.te;
    if (language === 'hi-IN' && s.localNames?.hi) return s.localNames.hi;
    return s.name;
  };

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#111827]">
              Find Government Schemes
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Grounded search across verified Central &amp; State schemes in English, తెలుగు, and हिंदी.
            </p>
          </div>
          <button
            onClick={onCheckEligibility}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
          >
            <ShieldCheck className="w-4 h-4" /> Check My Exact Eligibility
          </button>
        </div>

        {/* Search & Filters */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search e.g. farmer, రైతు, किसान, scholarship, pension..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#111827] placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
            />
          </div>

          <select
            aria-label="Filter by state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
          >
            {STATES.map((st) => (
              <option key={st} value={st}>
                State: {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filter by occupation"
              value={occupationFilter}
              onChange={(e) => setOccupationFilter(e.target.value)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
            >
              <option value="">Any Occupation</option>
              <option value="farmer">Farmer</option>
              <option value="student">Student</option>
              <option value="self_employed">Self-Employed</option>
              <option value="artisan">Artisan</option>
              <option value="daily_wage">Daily Wage</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-slate-500 text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading verified schemes...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map(({ scheme, matchedTerms }) => {
            const expanded = expandedId === scheme.id;
            return (
              <div key={scheme.id} className="glass-card rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {scheme.category} • {scheme.stateScope === 'ALL' ? 'All India' : scheme.stateScope}
                    </span>
                    <span className="text-xs font-mono font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                      {scheme.benefitAmount}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-[#111827]">{getLocalizedName(scheme)}</h3>
                  {language !== 'en-IN' && (
                    <p className="text-[11px] text-slate-500 mt-0.5">{scheme.name}</p>
                  )}
                  <p className="text-[11px] text-slate-500 mt-1">{scheme.ministry}</p>
                  <p className="mt-2.5 text-xs text-slate-700 leading-relaxed">
                    {scheme.benefitSummary}
                  </p>

                  {matchedTerms.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {matchedTerms.map((t) => (
                        <span
                          key={t}
                          className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-600"
                        >
                          match: {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {expanded && (
                    <div className="mt-4 pt-3 border-t border-slate-200 space-y-3 text-xs">
                      <div>
                        <p className="font-semibold text-[#111827] mb-1">Required Documents:</p>
                        <ul className="space-y-1 text-slate-700">
                          {scheme.documentsRequired.map((d) => (
                            <li key={d.name} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>
                                <strong>{d.name}</strong> — {d.purpose}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-semibold text-[#111827] mb-1">Application Steps:</p>
                        <ol className="list-decimal list-inside space-y-1 text-slate-700">
                          {scheme.applicationSteps.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <a
                      href={scheme.officialPortal}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-700 hover:underline font-medium"
                    >
                      {scheme.sourceLabel} <ExternalLink className="w-3 h-3" />
                    </a>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Verified {scheme.lastVerifiedDate}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : scheme.id)}
                      className="text-xs px-2.5 py-1.5 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200"
                    >
                      {expanded ? 'Hide Details' : 'Docs & Steps'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectForForm(scheme)}
                      className="inline-flex items-center gap-1 text-xs px-3.5 py-1.5 rounded-full bg-[#111827] text-white font-semibold hover:bg-slate-800"
                    >
                      <FileText className="w-3.5 h-3.5" /> Prepare Form
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
