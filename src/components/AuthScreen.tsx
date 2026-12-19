import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useGym } from '../context/GymContext';
import { BrandLogo } from './ui/BrandLogo';

export function AuthScreen() {
  const { db, login, loginAsDemoRole, resetPasswordRequest } = useGym();
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    const res = login(email, password);
    if (!res.ok) {
      setError(res.error ?? 'Unable to sign in.');
    }
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!email.trim() || !newPassword) {
      setError('Enter your registered email and a new password (min 6 characters).');
      return;
    }
    const res = resetPasswordRequest(email, newPassword);
    if (!res.ok) {
      setError(res.error ?? 'Could not reset password.');
    } else {
      setSuccess('Password updated locally. You can now sign in.');
      setMode('login');
      setPassword('');
      setNewPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white grid lg:grid-cols-12 items-stretch">
      {/* Left visual panel (desktop) */}
      <div className="hidden lg:flex lg:col-span-7 relative flex-col justify-between p-10 overflow-hidden bg-[#0E0E11] border-r border-white/8">
        <img
          src="/src/assets/images/reema_gym_login_hero.jpg"
          alt="REEMA GYM interior"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/55 to-[#0B0B0D]/60" />

        <div className="relative z-10">
          <BrandLogo
            logoUrl={db.gymSettings.logoUrl}
            gymName={db.gymSettings.gymName}
            size="md"
          />
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-medium tracking-wide text-[#FF784E] mb-3">
            Gym Operations Console
          </p>
          <h1 className="font-display text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.08] text-white [text-wrap:balance]">
            Run every member, session, and rupee with total clarity.
          </h1>
          <p className="mt-4 text-sm text-zinc-300 leading-relaxed max-w-lg">
            Built for mobile-first Android APK operations and front-desk workflows—managing memberships, attendance, partial payments, expenses, staff payroll, and exportable reports.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-zinc-400">
          <span>Offline-first local storage</span>
          <span aria-hidden="true">·</span>
          <span>Role-based access</span>
          <span aria-hidden="true">·</span>
          <span>PDF & Excel reporting</span>
        </div>
      </div>

      {/* Right auth form */}
      <div className="lg:col-span-5 flex flex-col justify-center px-5 py-10 sm:px-10 xl:px-14 bg-[#0B0B0D]">
        <div className="w-full max-w-md mx-auto">
          <div className="lg:hidden mb-8">
            <BrandLogo
              logoUrl={db.gymSettings.logoUrl}
              gymName={db.gymSettings.gymName}
              size="md"
            />
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {mode === 'login' ? 'Sign in to console' : 'Reset local password'}
          </h2>
          <p className="mt-1.5 text-sm text-zinc-400">
            {mode === 'login'
              ? 'Enter your staff or admin credentials to manage REEMA GYM.'
              : 'Update the password for an existing local account.'}
          </p>

          {error && (
            <div className="mt-5 p-3.5 rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/35 text-sm text-[#FDA4AF]">
              {error}
            </div>
          )}

          {success && (
            <div className="mt-5 p-3.5 rounded-xl bg-[#FF521B]/12 border border-[#FF521B]/35 text-sm text-[#FFB096]">
              {success}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@reemagym.local"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#131317] border border-white/10 focus:border-[#FF521B] focus:outline-none text-white placeholder:text-zinc-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="block text-xs font-medium text-zinc-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setSuccess('');
                    }}
                    className="text-xs font-medium text-[#FF784E] hover:text-[#FF521B] transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[46px] pl-10 pr-11 rounded-xl bg-[#131317] border border-white/10 focus:border-[#FF521B] focus:outline-none text-white placeholder:text-zinc-500 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-4 rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all"
              >
                Sign in
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleForgot} className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Registered email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reset-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@reemagym.local"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#131317] border border-white/10 focus:border-[#FF521B] focus:outline-none text-white placeholder:text-zinc-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reset-new-password" className="block text-xs font-medium text-zinc-300 mb-1.5">
                  New password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="reset-new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#131317] border border-white/10 focus:border-[#FF521B] focus:outline-none text-white placeholder:text-zinc-500"
                  />
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className="flex-1 min-h-[46px] rounded-xl bg-white/8 hover:bg-white/12 text-zinc-200 text-sm font-medium transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-xl bg-[#FF521B] hover:bg-[#E03E0D] text-white text-sm font-semibold transition-colors"
                >
                  Update password
                </button>
              </div>
            </form>
          )}

          {/* Quick role access for local evaluation */}
          <div className="mt-8 pt-6 border-t border-white/8">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#FF521B] shrink-0" />
              <span>Local demo workspace access (switch roles to test permissions)</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => loginAsDemoRole('admin')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#131317] hover:bg-[#1B1B21] border border-white/10 text-xs font-semibold text-white transition-colors"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => loginAsDemoRole('receptionist')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#131317] hover:bg-[#1B1B21] border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
              >
                Receptionist
              </button>
              <button
                type="button"
                onClick={() => loginAsDemoRole('trainer')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#131317] hover:bg-[#1B1B21] border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
              >
                Trainer
              </button>
            </div>
            <p className="mt-3 text-[11px] text-zinc-500 leading-relaxed">
              Demo storage runs locally on this device because cloud database setup was skipped. Export JSON backups from Settings anytime, or wire Firebase Auth & Firestore using the included setup guide.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
