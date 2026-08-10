import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { auth } from '../lib/auth';
import type { User } from '../types';

export function Login() {
  const [email, setEmail] = useState('admin@erp.com'),
    [password, setPassword] = useState('Demo@123'),
    [error, setError] = useState(''),
    nav = useNavigate();
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const r = await api.post('/auth/login', { email, password });
      auth.set(r.data.data.accessToken, r.data.data.user as User);
      nav('/dashboard');
    } catch {
      setError('Invalid credentials. Use a seeded demo account.');
    }
  }

  return (
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top,_#cffafe_0%,_#eef2ff_48%,_#fefce8_100%)] p-4">
      <motion.form
        onSubmit={submit}
        className="w-full max-w-md rounded-2xl border border-white/70 bg-white/85 p-8 shadow-2xl shadow-cyan-100 backdrop-blur"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Link className="mb-5 inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900" to="/">
          <ArrowLeft size={14} />
          Back to landing
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">OpsFlow ERP</h1>
        <p className="mb-6 text-sm text-slate-500">Sign in to continue to your operations workspace.</p>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <label className="label">Email</label>
        <input value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="label mt-4">Password</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />

        <motion.button className="btn mt-6 w-full" whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
          Sign in
        </motion.button>

        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Demo credentials: admin@erp.com / Demo@123
        </div>
      </motion.form>
    </div>
  );
}
