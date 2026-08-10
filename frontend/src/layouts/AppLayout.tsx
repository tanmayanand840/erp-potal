import { AnimatePresence, motion } from 'framer-motion';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Boxes, ClipboardList, LayoutDashboard, LogOut, Package, Users } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { auth } from '../lib/auth';
const items = [
  ['/dashboard', 'Dashboard', LayoutDashboard, ['ADMIN', 'SALES', 'WAREHOUSE', 'ACCOUNTS']],
  ['/customers', 'Customers', Users, ['ADMIN', 'SALES', 'ACCOUNTS']],
  ['/products', 'Products', Package, ['ADMIN', 'WAREHOUSE']],
  ['/inventory', 'Inventory', Boxes, ['ADMIN', 'WAREHOUSE']],
  ['/stock-movements', 'Stock movements', ClipboardList, ['ADMIN', 'WAREHOUSE']],
  ['/challans', 'Challans', ClipboardList, ['ADMIN', 'SALES', 'ACCOUNTS']],
  ['/users', 'Users', Users, ['ADMIN']],
] as const;
export function AppLayout() {
  const u = auth.get()!;
  const nav = useNavigate();
  const location = useLocation();

  return (
    <div className="min-h-screen md:flex">
      <motion.aside
        className="bg-slate-950 p-4 text-slate-200 md:w-64"
        initial={{ x: -18, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <Link to="/dashboard" className="mb-8 block text-xl font-bold text-white">
          OpsFlow ERP
        </Link>
        <nav className="space-y-1">
          {items
            .filter((i) => (i[3] as readonly string[]).includes(u.role))
            .map(([to, label, Icon]) => (
              <motion.div key={to} whileHover={{ x: 4 }} transition={{ duration: 0.16 }}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-md px-3 py-2 ${isActive ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800'}`
                  }
                >
                  <Icon size={18} />
                  {label}
                </NavLink>
              </motion.div>
            ))}
        </nav>
      </motion.aside>
      <main className="flex-1">
        <header className="flex items-center justify-between border-b bg-white px-6 py-4">
          <div>
            <p className="font-semibold">{u.name}</p>
            <p className="text-xs text-slate-500">{u.role}</p>
          </div>
          <button
            className="btn-secondary"
            onClick={() => {
              auth.clear();
              nav('/login');
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </header>
        <div className="p-4 md:p-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
