import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users, Package, AlertTriangle, ClipboardList,
  ArrowRight, Calendar, TrendingDown,
} from 'lucide-react';
import { request } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';
import { CardSkeleton, TableSkeleton, Skeleton } from '../components/Skeleton';

/* re-export for other pages that import from here */
export { StatusBadge as Status };

const KPI_ICONS = [Users, Package, AlertTriangle, ClipboardList];
const KPI_COLORS = [
  'bg-blue-50 text-blue-600',
  'bg-violet-50 text-violet-600',
  'bg-red-50 text-red-600',
  'bg-emerald-50 text-emerald-600',
];

function fmt(d: string | Date) {
  return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function StockBar({ current, min }: { current: number; min: number }) {
  const pct = min > 0 ? Math.min(100, Math.round((current / (min * 3)) * 100)) : 100;
  const low = current <= min;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all ${low ? 'bg-red-400' : 'bg-emerald-400'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`text-xs font-medium tabular-nums ${low ? 'text-red-600' : 'text-slate-600'}`}>
        {current}
      </span>
    </div>
  );
}

export function Dashboard() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => request<any>('/dashboard') });

  if (q.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-48" />
        <CardSkeleton count={4} />
        <div className="grid gap-5 lg:grid-cols-2">
          <TableSkeleton rows={4} cols={3} />
          <TableSkeleton rows={4} cols={3} />
        </div>
      </div>
    );
  }

  if (q.isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertTriangle size={32} className="mb-3 text-slate-300" />
        <p className="text-sm font-medium text-slate-600">Unable to load dashboard</p>
        <button className="btn mt-4" onClick={() => q.refetch()}>Try again</button>
      </div>
    );
  }

  const d = q.data;
  const kpis = [
    { label: 'Total Customers',  value: d.totalCustomers,         sub: 'All accounts' },
    { label: 'Total Products',   value: d.totalProducts,          sub: 'In catalogue' },
    { label: 'Low Stock',        value: d.lowStockProducts.length, sub: 'Need attention' },
    { label: "Today's Challans", value: d.todayChallans,           sub: 'Sales orders' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, value, sub }, idx) => {
          const Icon = KPI_ICONS[idx];
          return (
            <motion.div
              key={label}
              className="card flex items-start justify-between"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.05 }}
            >
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
                <p className="mt-1 text-xs text-slate-400">{sub}</p>
              </div>
              <div className={`rounded-lg p-2 ${KPI_COLORS[idx]}`}>
                <Icon size={18} />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Lower grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Recent Challans */}
        <motion.div
          className="card-flush overflow-hidden"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, delay: 0.12 }}
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-800">Recent Challans</h2>
            <Link to="/challans" className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {d.recentChallans.length ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Challan</th>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {d.recentChallans.map((c: any) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/challans/${c.id}`} className="font-mono text-xs font-semibold text-indigo-600 hover:underline">
                        {c.challanNumber}
                      </Link>
                    </td>
                    <td className="max-w-[140px] truncate text-slate-700">{c.customer.businessName}</td>
                    <td><StatusBadge value={c.status} /></td>
                    <td className="text-xs text-slate-400">{fmt(c.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center py-10 text-center">
              <ClipboardList size={24} className="mb-2 text-slate-200" />
              <p className="text-sm text-slate-400">No challans yet</p>
            </div>
          )}
        </motion.div>

        {/* Right column: Low Stock + Follow-ups */}
        <div className="space-y-5">
          {/* Low stock */}
          <motion.div
            className="card-flush overflow-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.16 }}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <TrendingDown size={15} className="text-red-400" />
                Low Stock Alerts
              </h2>
              <Link to="/inventory" className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700">
                Inventory <ArrowRight size={12} />
              </Link>
            </div>
            {d.lowStockProducts.length ? (
              <div className="divide-y divide-slate-50">
                {d.lowStockProducts.map((p: any) => (
                  <div key={p.id} className="flex items-center justify-between px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">{p.name}</p>
                      <p className="text-xs text-slate-400">{p.sku} · {p.warehouse}</p>
                    </div>
                    <StockBar current={p.currentStock} min={p.minimumStock} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-6 text-center text-sm text-slate-400">All stock levels healthy</div>
            )}
          </motion.div>

          {/* Upcoming follow-ups */}
          <motion.div
            className="card-flush overflow-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: 0.2 }}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <Calendar size={15} className="text-blue-400" />
                Upcoming Follow-ups
              </h2>
              <Link to="/customers" className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700">
                Customers <ArrowRight size={12} />
              </Link>
            </div>
            {d.upcomingFollowUps.length ? (
              <div className="divide-y divide-slate-50">
                {d.upcomingFollowUps.map((f: any) => (
                  <div key={f.id} className="px-5 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/customers/${f.customerId}`} className="text-sm font-medium text-slate-800 hover:text-indigo-600">
                        {f.customer.businessName}
                      </Link>
                      <span className="flex-shrink-0 text-xs text-slate-400">{fmt(f.followUpDate)}</span>
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{f.note}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-6 text-center text-sm text-slate-400">No upcoming follow-ups</div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
