import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { MEDIA_ASSETS } from '../../assets/media';
import { BrandLogo } from '../../components/BrandLogo';
import { Modal } from '../../components/Modal';
import { UserRole } from '../../data/types';
import { DEMO_USERS } from '../../services/procurementService';
import { useProcurement } from '../../services/ProcurementContext';

export const LoginPage: React.FC = () => {
  const { login, addToast } = useProcurement();
  const navigate = useNavigate();

  const [role, setRole] = useState<UserRole>('buyer');
  const [email, setEmail] = useState<string>(DEMO_USERS.buyer.email);
  const [password, setPassword] = useState<string>('Enterprise@2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [imageFailed, setImageFailed] = useState(false);

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setEmail(DEMO_USERS[nextRole].email);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid corporate email address.');
      return;
    }
    if (password.trim().length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    login(role, email, rememberMe);
    navigate(role === 'buyer' ? '/buyer/overview' : '/vendor/overview');
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) return;
    addToast({
      type: 'info',
      title: 'Password reset link sent',
      description: `Recovery instructions dispatched to ${resetEmail}.`,
    });
    setForgotOpen(false);
    setResetEmail('');
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-12">
      {/* Left Enterprise Visual Panel */}
      <div className="relative hidden flex-col justify-between bg-[#0F172A] p-10 text-white lg:col-span-6 lg:flex xl:col-span-7">
        <div className="flex items-center justify-between">
          <BrandLogo variant="light" />
          <span className="text-xs font-medium text-slate-400">
            Procurement &amp; AP Control Plane
          </span>
        </div>

        <div className="my-auto max-w-2xl space-y-6 py-8">
          <div className="space-y-3">
            <h1 className="font-display text-3xl font-bold tracking-tight text-white xl:text-4xl [text-wrap:balance]">
              Vendor Performance and Invoice Management System
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-300">
              Unify purchase order orchestration, delivery verification, quality inspection, and automated 3-way invoice matching across your supplier network.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-700/70 bg-slate-900 shadow-2xl">
            {!imageFailed ? (
              <img
                src={MEDIA_ASSETS.loginIllustration}
                alt="Enterprise supply chain hub and vendor analytics platform"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="aspect-video w-full object-cover"
              />
            ) : (
              <div className="flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 p-8 text-center">
                <ShieldCheck className="h-12 w-12 text-blue-400" />
                <p className="mt-3 font-display text-lg font-semibold text-white">
                  End-to-End Procurement Visibility
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  PO Issuance · Goods Receipt QA · 3-Way Invoice Matching
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="font-display text-xl font-bold text-white tabular-nums">99.2%</p>
              <p className="mt-1 text-xs text-slate-400">3-Way Match Accuracy</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="font-display text-xl font-bold text-blue-400 tabular-nums">4.2x</p>
              <p className="mt-1 text-xs text-slate-400">Faster AP Settlement</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <p className="font-display text-xl font-bold text-purple-400 tabular-nums">Real-Time</p>
              <p className="mt-1 text-xs text-slate-400">Supplier SLA Scoring</p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Veridian Global Procurement Suite</span>
          <span>SOC 2 Type II · Enterprise Edition</span>
        </div>
      </div>

      {/* Right Authentication Form */}
      <div className="flex min-h-screen items-center justify-center bg-white px-4 py-10 sm:px-8 lg:col-span-6 xl:col-span-5">
        <div className="w-full max-w-md space-y-7">
          <div className="lg:hidden">
            <BrandLogo variant="dark" />
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
              Sign in to your workspace
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Select your portal role and verify credentials to continue.
            </p>
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">
              Portal Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleRoleChange('buyer')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  role === 'buyer'
                    ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    role === 'buyer'
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Building2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">Buyer</p>
                  <p className="text-xs text-slate-500 truncate">Procurement &amp; AP</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRoleChange('vendor')}
                className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all ${
                  role === 'vendor'
                    ? 'border-purple-600 bg-purple-50/70 ring-1 ring-purple-600'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    role === 'vendor'
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Store className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900">Vendor</p>
                  <p className="text-xs text-slate-500 truncate">Supplier Partner</p>
                </div>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Corporate Email
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                />
                <span>Remember me on this device</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setForgotOpen(true);
                }}
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:from-blue-700 hover:to-purple-700 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <span>Sign In to {role === 'buyer' ? 'Buyer Dashboard' : 'Vendor Portal'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-700">Demo Credentials Pre-loaded</p>
            <p className="mt-1 text-xs text-slate-500">
              Switch between <span className="font-medium text-slate-700">Buyer</span> and{' '}
              <span className="font-medium text-slate-700">Vendor</span> above to preview each role&apos;s workspace with synchronized live data.
            </p>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Workspace Password"
        subtitle="Enter your corporate email to receive a password reset link."
        size="md"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Account Email
            </label>
            <input
              id="reset-email"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              required
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Send Reset Link
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
