import React, { useState } from 'react';
import { Loader2, Mail, Lock, User, MapPin, ArrowRight, AlertCircle } from 'lucide-react';
import { api } from '../utils/api';
import type { AuthUser, LanguageCode } from '../types';

interface AuthViewProps {
  mode: 'login' | 'signup';
  language: LanguageCode;
  googleOAuthConfigured: boolean;
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onContinueAsGuest: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  mode,
  language,
  googleOAuthConfigured,
  onSwitchMode,
  onAuthSuccess,
  onContinueAsGuest,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState('');
  const [consentGiven, setConsentGiven] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        const res = await api.signup({
          name,
          email,
          password,
          state,
          preferredLanguage: language,
          consentGiven,
        });
        onAuthSuccess(res.token, res.user);
      } else {
        const res = await api.login({ email, password });
        onAuthSuccess(res.token, res.user);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleClick = async () => {
    setError(null);
    if (googleOAuthConfigured) {
      window.location.href = '/api/auth/google';
      return;
    }
    setLoading(true);
    try {
      const res = await api.googleDemoLogin();
      onAuthSuccess(res.token, res.user);
    } catch (err: any) {
      setError(err.message || 'Google demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-6 flex justify-center">
      <div className="bg-white border border-slate-200 shadow-lg shadow-slate-900/5 w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-[11px] font-semibold mb-3">
            JanSahayak Citizen Account
          </span>
          <h1 className="font-serif text-3xl font-medium text-[#111827]">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="text-xs text-slate-600 mt-1.5">
            {mode === 'login'
              ? 'Sign in to access your saved scheme drafts and grievances.'
              : 'Optional account to save eligibility sessions & drafts with consent.'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setError(null);
              onSwitchMode('login');
            }}
            className={`py-2 rounded-full transition-colors ${
              mode === 'login' ? 'bg-[#111827] text-white' : 'text-slate-600 hover:text-[#111827]'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              onSwitchMode('signup');
            }}
            className={`py-2 rounded-full transition-colors ${
              mode === 'signup' ? 'bg-[#111827] text-white' : 'text-slate-600 hover:text-[#111827]'
            }`}
          >
            Sign up
          </button>
        </div>

        {/* Google OAuth Button */}
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-full bg-white text-[#111827] border border-slate-300 font-semibold text-xs hover:bg-slate-50 transition-colors disabled:opacity-60 shadow-2xs"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            {googleOAuthConfigured ? 'Continue with Google' : 'Continue with Google (Demo OAuth)'}
          </button>
          {!googleOAuthConfigured && (
            <p className="text-[10px] text-center text-slate-500">
              Demo Google OAuth active. Set GOOGLE_CLIENT_ID &amp; SECRET in .env for live OAuth.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-200" />
          <span className="text-[11px] text-slate-400">or with email</span>
          <div className="flex-1 h-px bg-slate-200" />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          {mode === 'signup' && (
            <>
              <label className="block space-y-1">
                <span className="text-slate-700 font-medium">Full Name</span>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Lakshmi Narayana"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[#111827] focus:outline-none focus:border-indigo-400"
                  />
                </div>
              </label>

              <label className="block space-y-1">
                <span className="text-slate-700 font-medium">State (Optional)</span>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[#111827] focus:outline-none focus:border-indigo-400"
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
                </div>
              </label>
            </>
          )}

          <label className="block space-y-1">
            <span className="text-slate-700 font-medium">Email Address</span>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[#111827] focus:outline-none focus:border-indigo-400"
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-slate-700 font-medium">Password</span>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[#111827] focus:outline-none focus:border-indigo-400"
              />
            </div>
          </label>

          {mode === 'signup' && (
            <label className="flex items-start gap-2 text-[11px] text-slate-600 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-indigo-600"
              />
              <span>
                I consent to JanSahayak AI storing my basic profile and drafts (no sensitive Aadhaar/OTP numbers collected).
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#111827] text-white font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50 mt-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                {mode === 'login' ? 'Log in' : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="text-center pt-1">
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="text-xs text-slate-500 hover:text-[#111827] underline underline-offset-4"
          >
            Continue as Guest without signing in
          </button>
        </div>
      </div>
    </div>
  );
};
