import React, { useEffect, useState } from 'react';
import {
  Settings,
  Mic,
  X,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { api } from './utils/api';
import { DashboardHome } from './components/DashboardHome';
import { CitizenDashboard } from './components/CitizenDashboard';
import { ChatAssistant } from './components/ChatAssistant';
import { FindSchemesView } from './components/FindSchemesView';
import { EligibilityCheckerView } from './components/EligibilityCheckerView';
import { FormAssistantView } from './components/FormAssistantView';
import { ComplaintAssistantView } from './components/ComplaintAssistantView';
import { AuthView } from './components/AuthView';
import type {
  ActiveTab,
  AuthUser,
  ChatMessage,
  CitizenProfile,
  ComplaintDraftResult,
  EvaluationResult,
  LanguageCode,
  Scheme,
} from './types';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [language, setLanguage] = useState<LanguageCode>('en-IN');
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [profile, setProfile] = useState<CitizenProfile>({});
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [selectedScheme, setSelectedScheme] = useState<Scheme | null>(null);
  const [latestComplaint, setLatestComplaint] = useState<ComplaintDraftResult | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);

  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [storageMode, setStorageMode] = useState('local-json-fallback');
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');

  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Namaste! Ask in Telugu (తెలుగు), Hindi (हिंदी), or English about schemes, eligibility, forms, or civic complaints.',
      language: 'en-IN',
      timestamp: new Date().toISOString(),
    },
  ]);

  useEffect(() => {
    (async () => {
      try {
        const savedToken = localStorage.getItem('jansahayak_token');

        const [h, s, ev] = await Promise.all([
          api.health(),
          api.getSchemes(),
          api.evaluate({}),
        ]);
        setGeminiConfigured(h.geminiConfigured);
        setStorageMode(h.storageMode);
        setSchemes(s.schemes);
        setEvaluation(ev.evaluation);

        if (savedToken) {
          try {
            const meRes = await api.me(savedToken);
            setCurrentUser(meRes.user);
            setActiveTab('citizen-dashboard');
            setProfile((prev) => ({
              ...prev,
              name: prev.name || meRes.user.name,
              state: prev.state || meRes.user.state || undefined,
            }));
          } catch {
            localStorage.removeItem('jansahayak_token');
          }
        }
      } catch (err) {
        console.error('Initialization error:', err);
      }
    })();
  }, []);

  const handleAuthSuccess = (token: string, user: AuthUser) => {
    localStorage.setItem('jansahayak_token', token);
    setCurrentUser(user);
    setConsentGiven(true);
    setProfile((prev) => ({
      ...prev,
      name: prev.name || user.name,
      state: prev.state || user.state || undefined,
    }));
    setActiveTab('citizen-dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('jansahayak_token');
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  const refreshEligibility = async (nextProfile: CitizenProfile) => {
    setProfile(nextProfile);
    try {
      const res = await api.evaluate(nextProfile);
      setEvaluation(res.evaluation);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateProfile = (patch: Partial<CitizenProfile>) => {
    refreshEligibility({ ...profile, ...patch });
  };

  const handleResetProfile = () => {
    refreshEligibility({});
  };

  const handleSendMessage = async (payload: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
  }) => {
    setIsAssistantOpen(true);
    setChatLoading(true);
    setChatError(null);

    if (payload.text) {
      setMessages((prev) => [
        ...prev,
        {
          id: `u-${Date.now()}`,
          role: 'user',
          text: payload.text!,
          timestamp: new Date().toISOString(),
        },
      ]);
    }

    try {
      const res = await api.chat({
        ...payload,
        language,
        currentProfile: profile,
      });

      if (!payload.text && res.transcript) {
        setMessages((prev) => [
          ...prev,
          {
            id: `u-${Date.now()}`,
            role: 'user',
            text: res.transcript,
            timestamp: new Date().toISOString(),
          },
        ]);
      }

      setProfile(res.profile);
      setEvaluation(res.evaluation);
      setLanguage(res.detectedLanguage);

      if (res.complaintResult) {
        setLatestComplaint(res.complaintResult);
        setActiveTab('complaints');
      } else if (res.intent === 'eligibility_check') {
        setActiveTab('eligibility');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.assistantReply,
          language: res.detectedLanguage,
          engineMode: res.engineMode,
          sources: res.sources,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err: any) {
      setChatError(err.message || 'Network error while contacting assistant.');
    } finally {
      setChatLoading(false);
    }
  };

  const handleRunDemoScenario = async (scenarioId: 'demo1' | 'demo2' | 'demo3' | 'demo4') => {
    if (scenarioId === 'demo1') {
      setLanguage('te-IN');
      setActiveTab('eligibility');
      await handleSendMessage({
        text: 'నాకు 45 సంవత్సరాలు, నేను తెలంగాణ గ్రామీణ రైతును, 2 ఎకరాల భూమి ఉంది, వార్షిక ఆదాయం 80,000 రూపాయలు. నాకు ఏ ప్రభుత్వ పథకాలు వర్తిస్తాయి?',
      });
    } else if (scenarioId === 'demo2') {
      setLanguage('hi-IN');
      await refreshEligibility({
        age: 66,
        gender: 'female',
        maritalStatus: 'widow',
        isBPL: true,
        state: 'Uttar Pradesh',
      });
      setActiveTab('eligibility');
    } else if (scenarioId === 'demo3') {
      const pmKisan = schemes.find((s) => s.id === 'pm-kisan') || schemes[0];
      if (pmKisan) setSelectedScheme(pmKisan);
      setActiveTab('forms');
    } else if (scenarioId === 'demo4') {
      setLanguage('hi-IN');
      await handleSendMessage({
        text: 'Ward 14 mein 5 din se peene ka paani nahi aa raha hai, pipeline leak hai, complaint darj karni hai.',
      });
      setActiveTab('complaints');
    }
  };

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.setGeminiKey(apiKeyInput);
    setGeminiConfigured(res.geminiConfigured);
    setShowSettings(false);
  };

  const navItems: { id: ActiveTab; label: string; badge?: number }[] = [
    ...(currentUser ? [{ id: 'citizen-dashboard' as ActiveTab, label: 'Dashboard' }] : []),
    { id: 'schemes', label: 'Find Schemes' },
    {
      id: 'eligibility',
      label: 'Check Eligibility',
      badge: evaluation?.summary.eligibleCount,
    },
    { id: 'forms', label: 'Fill Forms' },
    { id: 'complaints', label: 'File Complaints' },
  ];

  return (
    <div className="min-h-screen bg-white text-[#111827] flex flex-col">
      {/* Top Announcement Ribbon */}
      <div className="bg-[#F8FAFC] border-b border-slate-200/80 py-1.5 px-4 text-center text-[11px] text-slate-600">
        <span className="text-indigo-400 mr-2">✦ ✦</span>
        JanSahayak Track 05 Citizen AI is live in Telugu, Hindi &amp; English.{' '}
        <button
          type="button"
          onClick={() => handleRunDemoScenario('demo1')}
          className="text-indigo-600 font-semibold underline underline-offset-2 hover:text-indigo-800"
        >
          Try Telugu Demo now
        </button>
        <span className="text-indigo-400 ml-2">✦ ✦</span>
      </div>

      {/* Clean White Sticky Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <button
            onClick={() => setActiveTab(currentUser ? 'citizen-dashboard' : 'dashboard')}
            className="text-left flex items-center gap-2"
          >
            <span className="font-extrabold text-xl tracking-tight text-[#111827]">
              jansahayak
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                  activeTab === item.id
                    ? 'text-[#111827] font-semibold underline underline-offset-8 decoration-2 decoration-orange-500'
                    : 'text-slate-600 hover:text-[#111827]'
                }`}
              >
                {item.label}
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <select
              aria-label="Preferred language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="text-xs bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 text-slate-700 focus:outline-none focus:border-indigo-400"
            >
              <option value="en-IN">EN</option>
              <option value="te-IN">తెలుగు</option>
              <option value="hi-IN">हिंदी</option>
            </select>

            {currentUser ? (
              <div className="inline-flex items-center gap-2 pl-2 pr-1.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs">
                <span className="w-6 h-6 rounded-full bg-[#111827] text-white font-bold flex items-center justify-center text-[10px]">
                  {currentUser.name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline text-[#111827] font-semibold max-w-[110px] truncate">
                  {currentUser.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-1 rounded-full text-slate-500 hover:text-[#111827] hover:bg-white"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className="px-4 py-1.5 rounded-full bg-[#111827] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('signup')}
                  className="hidden sm:inline-flex px-4 py-1.5 rounded-full bg-slate-100 text-[#111827] border border-slate-200 text-xs font-semibold hover:bg-slate-200/70 transition-colors"
                >
                  Sign Up
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowSettings(true)}
              aria-label="Open API settings"
              className="p-2 rounded-full bg-slate-50 border border-slate-200 text-slate-600 hover:text-[#111827]"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden px-4 pb-2 flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setActiveTab(currentUser ? 'citizen-dashboard' : 'dashboard')}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
              activeTab === 'dashboard' || activeTab === 'citizen-dashboard'
                ? 'bg-[#111827] text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {currentUser ? 'Dashboard' : 'Home'}
          </button>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${
                activeTab === item.id ? 'bg-[#111827] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'dashboard' ? (
          <DashboardHome
            language={language}
            evaluation={evaluation}
            currentUser={currentUser}
            onNavigate={setActiveTab}
            onQuickAsk={(text) => handleSendMessage({ text })}
            onOpenVoiceDrawer={() => setIsAssistantOpen(true)}
            onRunDemoScenario={handleRunDemoScenario}
          />
        ) : (
          <div className="max-w-5xl mx-auto px-4 py-8">
            {activeTab === 'citizen-dashboard' && currentUser && (
              <CitizenDashboard
                user={currentUser}
                language={language}
                evaluation={evaluation}
                onNavigate={setActiveTab}
                onOpenVoiceDrawer={() => setIsAssistantOpen(true)}
                onRunDemoScenario={handleRunDemoScenario}
              />
            )}

            {activeTab === 'schemes' && (
              <FindSchemesView
                language={language}
                onSelectForForm={(scheme) => {
                  setSelectedScheme(scheme);
                  setActiveTab('forms');
                }}
                onCheckEligibility={() => setActiveTab('eligibility')}
              />
            )}

            {activeTab === 'eligibility' && (
              <EligibilityCheckerView
                language={language}
                profile={profile}
                evaluation={evaluation}
                consentGiven={consentGiven}
                onConsentChange={setConsentGiven}
                onUpdateProfile={handleUpdateProfile}
                onResetProfile={handleResetProfile}
                onSaveSession={async () => {
                  await api.evaluate(profile, true, consentGiven);
                }}
                onSelectForForm={(scheme) => {
                  setSelectedScheme(scheme);
                  setActiveTab('forms');
                }}
              />
            )}

            {activeTab === 'forms' && (
              <FormAssistantView
                language={language}
                schemes={schemes}
                selectedScheme={selectedScheme}
                onSelectScheme={setSelectedScheme}
                profile={profile}
                evaluation={evaluation}
                consentGiven={consentGiven}
                onConsentChange={setConsentGiven}
              />
            )}

            {activeTab === 'complaints' && (
              <ComplaintAssistantView
                language={language}
                initialComplaint={latestComplaint}
                consentGiven={consentGiven}
                onConsentChange={setConsentGiven}
              />
            )}

            {(activeTab === 'login' || activeTab === 'signup') && (
              <AuthView
                mode={activeTab}
                language={language}
                onSwitchMode={(m) => setActiveTab(m)}
                onAuthSuccess={handleAuthSuccess}
                onContinueAsGuest={() => setActiveTab(currentUser ? 'citizen-dashboard' : 'dashboard')}
              />
            )}
          </div>
        )}
      </main>

      {/* Editorial Footer (Sarvam AI Screenshot 5 Inspiration) */}
      <footer className="bg-[#FAFAFA] border-t border-slate-200 pt-12 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 pb-8 grid grid-cols-2 sm:grid-cols-4 gap-8 text-xs">
          <div className="col-span-2 sm:col-span-1 space-y-3">
            <span className="font-extrabold text-lg text-[#111827] block">jansahayak</span>
            <p className="text-slate-500 leading-relaxed">
              Voice-first multilingual citizen platform for Indian schemes, eligibility, forms, and civic grievances.
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-slate-800 font-semibold shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              Built with RepoRally
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-[#111827]">Citizen Services</p>
            <ul className="space-y-1.5 text-slate-600">
              <li><button onClick={() => setActiveTab('schemes')} className="hover:text-[#111827]">Find Schemes</button></li>
              <li><button onClick={() => setActiveTab('eligibility')} className="hover:text-[#111827]">Eligibility Checker</button></li>
              <li><button onClick={() => setActiveTab('forms')} className="hover:text-[#111827]">Application Assistant</button></li>
              <li><button onClick={() => setActiveTab('complaints')} className="hover:text-[#111827]">Complaint Router</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-[#111827]">Languages</p>
            <ul className="space-y-1.5 text-slate-600">
              <li><button onClick={() => setLanguage('te-IN')} className="hover:text-[#111827]">తెలుగు (Telugu)</button></li>
              <li><button onClick={() => setLanguage('hi-IN')} className="hover:text-[#111827]">हिंदी (Hindi)</button></li>
              <li><button onClick={() => setLanguage('en-IN')} className="hover:text-[#111827]">English (India)</button></li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-[#111827]">Trust &amp; Account</p>
            <ul className="space-y-1.5 text-slate-600">
              <li><button onClick={() => setActiveTab('login')} className="hover:text-[#111827]">Log In</button></li>
              <li><button onClick={() => setActiveTab('signup')} className="hover:text-[#111827]">Create Account</button></li>
              <li className="text-slate-400">Verified: 2026-03-01</li>
            </ul>
          </div>
        </div>

        {/* Clean Editorial Brand Wordmark (unclipped) */}
        <div className="max-w-6xl mx-auto px-4 pt-2 pb-10 select-none pointer-events-none">
          <p className="sarvam-wordmark-fill font-extrabold tracking-tight text-5xl sm:text-7xl md:text-8xl leading-[1.15] text-center opacity-90">
            jansahayak
          </p>
        </div>
      </footer>

      {/* Floating Voice Button */}
      {!isAssistantOpen && (
        <button
          type="button"
          onClick={() => setIsAssistantOpen(true)}
          aria-label="Open AI Citizen Assistant"
          className="fixed bottom-5 right-5 z-30 flex items-center gap-2 px-4 py-3 rounded-full bg-[#111827] text-white shadow-lg hover:bg-slate-800 transition-transform hover:scale-105 text-xs font-semibold"
        >
          <Mic className="w-4 h-4 text-orange-400" /> Voice &amp; Chat
        </button>
      )}

      {/* Slide-over Light AI Assistant Drawer */}
      {isAssistantOpen && (
        <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/35 backdrop-blur-xs">
          <div className="flex-1" onClick={() => setIsAssistantOpen(false)} />
          <div className="w-full max-w-md bg-white border-l border-slate-200 h-full p-3 flex flex-col shadow-2xl">
            <div className="flex items-center justify-end mb-2">
              <button
                type="button"
                onClick={() => setIsAssistantOpen(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-xs text-slate-700 hover:bg-slate-200"
              >
                Close <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <ChatAssistant
                language={language}
                onLanguageChange={setLanguage}
                messages={messages}
                isLoading={chatLoading}
                error={chatError}
                onSendMessage={handleSendMessage}
                geminiConfigured={geminiConfigured}
              />
            </div>
          </div>
        </div>
      )}

      {/* Light Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 space-y-4 border border-slate-200 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#111827]">Server AI &amp; Storage Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-[#111827]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Storage: <span className="font-mono text-emerald-700 font-semibold">{storageMode}</span> • API Keys stay strictly on the server.
            </p>
            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <label className="block space-y-1 text-xs">
                <span className="text-slate-700 font-medium">Optional Gemini API Key</span>
                <input
                  type="password"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIza..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-[#111827]"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 text-xs text-slate-700"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#111827] text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Apply Key
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
