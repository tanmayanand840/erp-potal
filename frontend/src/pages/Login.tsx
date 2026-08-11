import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Boxes, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { auth } from '../lib/auth';
import type { User } from '../types';

const DEMO_ROLES = [
  { label: 'Admin',     email: 'admin@erp.com',     color: 'bg-violet-100 text-violet-700' },
  { label: 'Sales',     email: 'sales@erp.com',     color: 'bg-blue-100 text-blue-700' },
  { label: 'Warehouse', email: 'warehouse@erp.com', color: 'bg-amber-100 text-amber-700' },
  { label: 'Accounts',  email: 'accounts@erp.com',  color: 'bg-emerald-100 text-emerald-700' },
];

export function Login() {
  const [email, setEmail]       = useState('admin@erp.com');
  const [password, setPassword] = useState('Demo@123');
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const nav = useNavigate();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const r = await api.post('/auth/login', { email, password });
      auth.set(r.data.data.accessToken, r.data.data.user as User);
      nav('/dashboard');
    } catch {
      setError('Invalid credentials. Check your email and password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left panel — branding */}
      <div className="hidden flex-col justify-between bg-slate-950 p-10 lg:flex lg:w-[420px]">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
            <Boxes size={16} className="text-white" />
          </div>
          <span className="text-sm font-semibold text-white">OpsFlow ERP</span>
        </div>

        <div>
          <p className="text-2xl font-semibold leading-snug text-white">
            Operations, inventory, and customer relationships — all in one workspace.
          </p>
          <div className="mt-8 space-y-3">
            {[
              'Role-based access for every team',
              'Real-time stock movement tracking',
              'Sales challan lifecycle management',
            ].map((f) => (
              <div key={f} className="flex items-center gap-2.5 text-sm text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                {f}
              </div>
            ))}
          </div>
        </div>

        <p className="text-xs text-slate-600">
          Built for wholesale &amp; distribution teams.
        </p>
      </div>

      {/* Right panel — form */}
      <div className="flex flex-1 flex-col items-center justify-center p-6">
        <motion.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <Link
            to="/"
            className="mb-8 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft size={14} />
            Back to home
          </Link>

          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Sign in
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Enter your credentials to access your workspace.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            {/* Error */}
            {error && (
              <motion.div
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
              >
                {error}
              </motion.div>
            )}

            {/* Email */}
            <div className="input-group">
              <label htmlFor="email" className="label">Email address</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>

            {/* Password */}
            <div className="input-group">
              <label htmlFor="password" className="label">Password</label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn w-full"
              disabled={loading}
            >
              {loading
                ? <><Loader2 size={15} className="animate-spin" />Signing in…</>
                : 'Sign in'}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Demo accounts — password: Demo@123
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ROLES.map((r) => (
                <button
                  key={r.email}
                  type="button"
                  onClick={() => { setEmail(r.email); setPassword('Demo@123'); setError(''); }}
                  className="flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100 transition-colors"
                >
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${r.color}`}>
                    {r.label}
                  </span>
                  <span className="truncate text-slate-500">{r.email.split('@')[0]}</span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
