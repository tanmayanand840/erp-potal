import { ArrowRight, Boxes, ClipboardList, ShieldCheck, TrendingUp, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { auth } from '../lib/auth';

const features = [
  {
    title: 'Customer Intelligence',
    text: 'Track follow-ups, account health, and deal movement with one unified CRM flow.',
    icon: Users,
  },
  {
    title: 'Inventory Confidence',
    text: 'Watch stock levels and warehouse movements before low-stock risk turns into revenue loss.',
    icon: Boxes,
  },
  {
    title: 'Challan Velocity',
    text: 'Create and confirm sales challans quickly while maintaining clear audit trails for operations.',
    icon: ClipboardList,
  },
];

export function Landing() {
  const hasSession = Boolean(auth.get());

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,_#fdf6e3_0%,_#fff8ea_38%,_#fefefe_100%)] px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <motion.header
          className="mb-12 flex items-center justify-between"
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <p className="text-xl font-semibold tracking-tight text-slate-900">OpsFlow ERP</p>
          <div className="flex items-center gap-2">
            <Link className="btn-secondary" to="/login">
              Sign in
            </Link>
            <Link className="btn" to={hasSession ? '/dashboard' : '/login'}>
              {hasSession ? 'Go to dashboard' : 'Try demo'}
            </Link>
          </div>
        </motion.header>

        <section className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
          >
            <p className="mb-3 inline-flex rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-amber-900">
              Wholesale Ops Stack
            </p>
            <h1 className="text-balance text-4xl font-semibold leading-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Run sales, stock, and customer workflows from one interactive command center.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              A modern ERP + CRM experience built for real operations teams. Faster updates, cleaner tracking, and smarter day-to-day decisions.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link className="btn flex items-center gap-2" to={hasSession ? '/dashboard' : '/login'}>
                  Launch workspace
                  <ArrowRight size={16} />
                </Link>
              </motion.div>
              <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
                <Link className="btn-secondary" to="/login">
                  Use demo account
                </Link>
              </motion.div>
            </div>
          </motion.div>

          <motion.div
            className="rounded-3xl border border-amber-200/80 bg-white/80 p-6 shadow-xl shadow-amber-100 backdrop-blur"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <p className="text-sm font-medium text-slate-500">Snapshot</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                ['Daily challans', '42'],
                ['Fulfillment SLA', '98.4%'],
                ['Low stock alerts', '7'],
                ['Pending follow-ups', '15'],
              ].map(([label, value]) => (
                <motion.div
                  key={label}
                  className="rounded-2xl border border-slate-200 bg-white p-4"
                  whileHover={{ y: -4, scale: 1.01 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                >
                  <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
                </motion.div>
              ))}
            </div>
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <p className="flex items-center gap-2 font-semibold">
                <ShieldCheck size={16} />
                Role-aware access baked in
              </p>
              <p className="mt-1 text-emerald-800">Admins, sales, warehouse, and accounts teams each get focused workflows by default.</p>
            </div>
          </motion.div>
        </section>

        <section className="mt-14 grid gap-4 md:grid-cols-3">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <motion.article
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 + i * 0.08 }}
                whileHover={{ y: -6, boxShadow: '0px 16px 35px rgba(15, 23, 42, 0.08)' }}
              >
                <div className="mb-4 inline-flex rounded-xl bg-cyan-50 p-2 text-cyan-700">
                  <Icon size={18} />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.text}</p>
              </motion.article>
            );
          })}
        </section>

        <motion.footer
          className="mt-12 mb-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 text-sm text-slate-500"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.45 }}
        >
          <p>Built for teams that ship every day.</p>
          <p className="flex items-center gap-1 text-slate-600">
            <TrendingUp size={15} />
            Faster operations, clearer decisions.
          </p>
        </motion.footer>
      </div>
    </div>
  );
}