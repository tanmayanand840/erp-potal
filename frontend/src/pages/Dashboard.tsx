import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { request } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export function Dashboard() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => request<any>('/dashboard') });
  if (q.isLoading) return <p>Loading dashboard…</p>;
  if (q.isError) return <p>Unable to load dashboard.</p>;
  const d = q.data;

  return (
    <>
      <motion.h1
        className="mb-6 text-2xl font-bold"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24 }}
      >
        Operations dashboard
      </motion.h1>
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ['Total customers', d.totalCustomers],
          ['Total products', d.totalProducts],
          ['Low stock products', d.lowStockProducts.length],
          ['Today’s challans', d.todayChallans],
        ].map(([l, v], idx) => (
          <motion.div
            className="card"
            key={String(l)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.05 }}
            whileHover={{ y: -4, boxShadow: '0px 16px 28px rgba(15, 23, 42, 0.08)' }}
          >
            <p className="text-sm text-slate-500">{l}</p>
            <p className="mt-2 text-3xl font-bold">{v}</p>
          </motion.div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <motion.section
          className="card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.12 }}
        >
          <h2 className="mb-3 font-semibold">Recent challans</h2>
          {d.recentChallans.length ? (
            <table className="table">
              <tbody>
                {d.recentChallans.map((c: any) => (
                  <tr key={c.id}>
                    <td>{c.challanNumber}</td>
                    <td>{c.customer.businessName}</td>
                    <td>
                      <Status value={c.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-slate-500">No challans yet.</p>
          )}
        </motion.section>
        <motion.section
          className="card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, delay: 0.16 }}
        >
          <h2 className="mb-3 font-semibold">Low stock</h2>
          {d.lowStockProducts.map((p: any) => (
            <p className="border-b py-2 text-sm" key={p.id}>
              {p.name}{' '}
              <span className="float-right font-semibold text-amber-700">
                {p.currentStock} / min {p.minimumStock}
              </span>
            </p>
          )) || <p>All stock healthy.</p>}
          <h2 className="mb-3 mt-6 font-semibold">Upcoming follow-ups</h2>
          {d.upcomingFollowUps.map((f: any) => (
            <p className="py-1 text-sm" key={f.id}>
              {f.customer.businessName}: {f.note}
            </p>
          ))}
        </motion.section>
      </div>
    </>
  );
}

export function Status({ value }: { value: string }) {
  return <StatusBadge value={value} />;
}
