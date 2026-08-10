import { AnimatePresence, motion } from 'framer-motion';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { auth } from '../lib/auth';
import { AppLayout } from '../layouts/AppLayout';
import { Login } from '../pages/Login';
import { Landing } from '../pages/Landing';
import { Dashboard } from '../pages/Dashboard';
import { Customers } from '../pages/Customers';
import { Products } from '../pages/Products';
import { Inventory, Movements } from '../pages/Inventory';
import { Challans, CreateChallan } from '../pages/Challans';
import { ChallanDetail, CustomerDetail, Users } from '../pages/Details';

function ProtectedLayout() {
  return auth.get() ? <AppLayout /> : <Navigate to="/login" replace />;
}

function RouteFrame({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export function AppRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route
          path="/"
          element={
            <RouteFrame>
              <Landing />
            </RouteFrame>
          }
        />
        <Route
          path="/login"
          element={
            <RouteFrame>
              <Login />
            </RouteFrame>
          }
        />
        <Route element={<ProtectedLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/customers" element={<Customers />} />
          <Route path="/customers/:id" element={<CustomerDetail />} />
          <Route path="/products" element={<Products />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/stock-movements" element={<Movements />} />
          <Route path="/challans" element={<Challans />} />
          <Route path="/challans/create" element={<CreateChallan />} />
          <Route path="/challans/:id" element={<ChallanDetail />} />
          <Route path="/users" element={<Users />} />
        </Route>
        <Route path="*" element={<Navigate to={auth.get() ? '/dashboard' : '/'} replace />} />
      </Routes>
    </AnimatePresence>
  );
}
