import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, NavLink, Outlet, Navigate, useNavigate } from 'react-router-dom';
import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  Users,
  TrendingUp,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { auth } from '../lib/auth';

/* ── nav groups ── all role-guard logic unchanged ── */
const NAV_GROUPS = [
  {
    label: 'Main',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS'] },
    ],
  },
  {
    label: 'CRM',
    items: [
      { to: '/customers', label: 'Customers', icon: Users, roles: ['ADMIN', 'SALES', 'ACCOUNTS'] },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { to: '/products',        label: 'Products',        icon: Package,       roles: ['ADMIN', 'WAREHOUSE'] },
      { to: '/inventory',       label: 'Inventory',       icon: Boxes,         roles: ['ADMIN', 'WAREHOUSE'] },
      { to: '/stock-movements', label: 'Stock Movements', icon: TrendingUp,    roles: ['ADMIN', 'WAREHOUSE'] },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/challans', label: 'Challans', icon: ClipboardList, roles: ['ADMIN', 'SALES', 'ACCOUNTS'] },
    ],
  },
  {
    label: 'Admin',
    items: [
      { to: '/users', label: 'Users', icon: Users, roles: ['ADMIN'] },
    ],
  },
] as const;

const ROLE_COLORS: Record<string, string> = {
  ADMIN:     'bg-violet-100 text-violet-700',
  SALES:     'bg-blue-100 text-blue-700',
  WAREHOUSE: 'bg-amber-100 text-amber-700',
  ACCOUNTS:  'bg-emerald-100 text-emerald-700',
};

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const u = auth.get()!;
  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="border-b border-slate-800 px-5 py-5">
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500">
            <Boxes size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-none text-white">OpsFlow</p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-slate-500">ERP Portal</p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => {
          const visible = group.items.filter((i) =>
            (i.roles as readonly string[]).includes(u.role)
          );
          if (!visible.length) return null;
          return (
            <div key={group.label} className="mb-5">
              <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {visible.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-100 ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon size={15} className={isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'} />
                        <span className="flex-1">{label}</span>
                        {isActive && <ChevronRight size={13} className="opacity-60" />}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      {/* User */}
      <div className="border-t border-slate-800 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
            {u.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-200">{u.name}</p>
            <span className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${ROLE_COLORS[u.role] ?? 'bg-slate-700 text-slate-300'}`}>
              {u.role}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const u = auth.get();
  const nav = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!u) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* ── Desktop sidebar ── */}
      <motion.aside
        className="hidden w-60 flex-shrink-0 bg-slate-950 md:flex md:flex-col"
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      >
        <SidebarContent />
      </motion.aside>

      {/* ── Mobile drawer backdrop ── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="fixed inset-0 z-30 bg-black/50 md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* ── Mobile drawer ── */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.aside
            className="fixed inset-y-0 left-0 z-40 w-64 bg-slate-950 md:hidden"
            initial={{ x: -264 }}
            animate={{ x: 0 }}
            exit={{ x: -264 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── Main content ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm md:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile menu toggle */}
            <button
              className="btn-ghost md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            {/* Breadcrumb-style page title */}
            <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
              <span className="font-medium text-slate-900">OpsFlow</span>
              <ChevronRight size={14} className="text-slate-300" />
              <span className="capitalize">
                {location.pathname.replace('/', '').split('/')[0] || 'dashboard'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="mr-2 hidden text-right sm:block">
              <p className="text-sm font-medium text-slate-900">{u.name}</p>
              <p className="text-xs text-slate-500">{u.role}</p>
            </div>
            <button
              className="btn-secondary btn-sm gap-1.5"
              onClick={() => { auth.clear(); nav('/login'); }}
              aria-label="Sign out"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-7xl p-4 md:p-6 lg:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
