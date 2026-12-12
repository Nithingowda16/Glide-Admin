import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoadingSpinner } from './components/ui/LoadingSpinner';
import { canAccessRoute } from './lib/roles';

// Pages
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Customers } from './pages/Customers';
import { Refunds } from './pages/Refunds';
import { Companies } from './pages/Companies';
import { Drivers } from './pages/Drivers';
import { Vehicles } from './pages/Vehicles';
import { RegisterVehicle } from './pages/RegisterVehicle';
import { RegisterDriver } from './pages/RegisterDriver';
import { Trips } from './pages/Trips';
import { LiveTrips } from './pages/LiveTrips';
import { Payments } from './pages/Payments';
import { Wallets } from './pages/Wallets';
import { CommissionPage } from './pages/Commission';
import { Payables } from './pages/Payables';
import { Payouts } from './pages/Payouts';
import { Reports } from './pages/Reports';
import { Notifications } from './pages/Notifications';
import { AuditLogs } from './pages/AuditLogs';
import { Support } from './pages/Support';
import { Settings } from './pages/Settings';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-white">
        <LoadingSpinner size={32} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

const RoleRoute: React.FC<{ path: string; children: React.ReactNode }> = ({
  path,
  children,
}) => {
  const { user } = useAuth();
  if (!canAccessRoute(user?.role, path)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            {/* Primary 10 App Nav Modules */}
            <Route index element={<Dashboard />} />
            <Route path="vendors" element={<RoleRoute path="/vendors"><Companies /></RoleRoute>} />
            <Route path="companies" element={<RoleRoute path="/vendors"><Companies /></RoleRoute>} />
            <Route path="drivers" element={<RoleRoute path="/drivers"><Drivers /></RoleRoute>} />
            <Route path="bookings" element={<RoleRoute path="/bookings"><Trips /></RoleRoute>} />
            <Route path="trips" element={<RoleRoute path="/bookings"><Trips /></RoleRoute>} />
            <Route path="livetrips" element={<RoleRoute path="/livetrips"><LiveTrips /></RoleRoute>} />
            <Route path="live-trips" element={<RoleRoute path="/livetrips"><LiveTrips /></RoleRoute>} />
            <Route path="wallets" element={<RoleRoute path="/wallets"><Wallets /></RoleRoute>} />
            <Route path="reports" element={<RoleRoute path="/reports"><Reports /></RoleRoute>} />
            <Route path="support" element={<RoleRoute path="/support"><Support /></RoleRoute>} />
            <Route path="audit" element={<RoleRoute path="/audit"><AuditLogs /></RoleRoute>} />
            <Route path="settings" element={<RoleRoute path="/settings"><Settings /></RoleRoute>} />

            {/* Sub-modules & linked administrative screens */}
            <Route path="customers" element={<RoleRoute path="/customers"><Customers /></RoleRoute>} />
            <Route path="vehicles" element={<RoleRoute path="/vehicles"><Vehicles /></RoleRoute>} />
            <Route path="vehicles/register" element={<RoleRoute path="/vehicles/register"><RegisterVehicle /></RoleRoute>} />
            <Route path="drivers/register" element={<RoleRoute path="/drivers/register"><RegisterDriver /></RoleRoute>} />
            <Route path="driver-induction" element={<RoleRoute path="/driver-induction"><RegisterDriver /></RoleRoute>} />
            <Route path="vehicle-induction" element={<RoleRoute path="/vehicle-induction"><RegisterVehicle /></RoleRoute>} />
            <Route path="payments" element={<RoleRoute path="/payments"><Payments /></RoleRoute>} />
            <Route path="refunds" element={<RoleRoute path="/refunds"><Refunds /></RoleRoute>} />
            <Route path="commission" element={<RoleRoute path="/commission"><CommissionPage /></RoleRoute>} />
            <Route path="payables" element={<RoleRoute path="/payables"><Payables /></RoleRoute>} />
            <Route path="payouts" element={<RoleRoute path="/payouts"><Payouts /></RoleRoute>} />
            <Route path="notifications" element={<RoleRoute path="/notifications"><Notifications /></RoleRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
