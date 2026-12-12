import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { KPICard } from '../components/ui/KPICard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatCurrency, formatDate, formatNumber } from '../lib/utils';
import {
  Route,
  IndianRupee,
  Building2,
  Users,
  Percent,
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Clock,
  CheckCircle,
  UserCheck,
  Undo2,
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { DashboardStats, Trip, Payment } from '../types';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getRoleConfig, normalizeRole } from '../lib/roles';

const COLORS = ['#0f172a', '#f59e0b', '#10b981', '#3b82f6', '#ef4444', '#8b5cf6'];

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const canViewFinance = getRoleConfig(user?.role).canApproveFinance;
  const isInductionAdmin = normalizeRole(user?.role) === 'DRIVER_VEHICLE';
  const { data: vehicleKpisData, isLoading: isLoadingVehicleKpis } = useQuery({
    queryKey: ['inductionVehicleKpis'],
    queryFn: () => adminApi.getVehicleKpis(),
    enabled: isInductionAdmin,
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });
  const vehicleKpis = vehicleKpisData || {
    activeVehicles: 0,
    inactiveVehicles: 0,
    liveVehicles: 0,
  };

  const { data, isLoading } = useQuery<{ data: DashboardStats }>({
    queryKey: ['adminDashboard'],
    queryFn: () => adminApi.getDashboard(),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const { data: customerMetricsData, isLoading: isLoadingCustomerMetrics } = useQuery({
    queryKey: ['adminCustomerMetrics'],
    queryFn: async () => {
      const res = await adminApi.getCustomerMetrics();
      return res.data?.data;
    },
    refetchInterval: 10000,
    refetchIntervalInBackground: true,
  });

  const custMetrics = customerMetricsData || {
    totalCustomers: 0,
    activeCustomers: 0,
    totalCustomerBookings: 0,
    customerRevenue: 0,
    totalRefunds: 0,
    totalRefundAmount: 0,
  };

  const stats: DashboardStats = data?.data || {
    totalTrips: 0,
    totalRevenue: 0,
    activeVendors: 0,
    activeDrivers: 0,
    commissionEarned: 0,
    driverPayable: 0,
    driverPaid: 0,
    pendingPayouts: 0,
    recentTrips: [],
    recentPayments: [],
    lowBalanceWallets: [],
    tripVolumeChart: [],
    revenueByServiceChart: [],
    payoutStatusChart: [],
    vendorWalletChart: [],
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Command Center</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Real-time platform operations and financial insights
          </p>
        </div>
        {!isInductionAdmin && (
          <div className="flex items-center gap-3 flex-wrap">
            <Link to="/livetrips" className="btn-primary">
              <Route size={16} />
              View Live Trips
            </Link>
            <Link to="/bookings" className="btn-primary">
              <Clock size={16} />
              Upcoming Trips
            </Link>
            <Link to="/trips?status=PENDING" className="btn-primary">
              <Route size={16} />
              Reservations
            </Link>
          </div>
        )}
      </div>

      {/* KPI Cards Row */}
      {isInductionAdmin ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <KPICard
            title="Active Vehicles"
            value={formatNumber(vehicleKpis.activeVehicles)}
            change="Online / active fleet"
            changeType="positive"
            icon={<CheckCircle size={20} />}
            accentColor="#10b981"
            loading={isLoadingVehicleKpis}
          />
          <KPICard
            title="Inactive Vehicles"
            value={formatNumber(vehicleKpis.inactiveVehicles)}
            change="Offline / inactive fleet"
            changeType="neutral"
            icon={<AlertTriangle size={20} />}
            accentColor="#ef4444"
            loading={isLoadingVehicleKpis}
          />
          <KPICard
            title="Live Vehicles"
            value={formatNumber(vehicleKpis.liveVehicles)}
            change="Currently on active trips"
            changeType="positive"
            icon={<Route size={20} />}
            accentColor="#3b82f6"
            loading={isLoadingVehicleKpis}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total Trips"
            value={formatNumber(stats.totalTrips)}
            change="Recorded trips"
            changeType="neutral"
            icon={<Route size={20} />}
            accentColor="#0f172a"
            loading={isLoading}
          />
          <KPICard
            title="Total Platform Revenue"
            value={formatCurrency(stats.totalRevenue)}
            change="Total trip volume"
            changeType="positive"
            icon={<IndianRupee size={20} />}
            accentColor="#f59e0b"
            loading={isLoading}
          />
          <KPICard
            title="Active Vendors"
            value={formatNumber(stats.activeVendors)}
            change="Verified partners"
            changeType="positive"
            icon={<Building2 size={20} />}
            accentColor="#10b981"
            loading={isLoading}
          />
          <KPICard
            title="Active Vehicles"
            value={formatNumber(stats.activeDrivers)}
            change="On-duty vehicles"
            changeType="neutral"
            icon={<Users size={20} />}
            accentColor="#3b82f6"
            loading={isLoading}
          />
        </div>
      )}

      {!isInductionAdmin && (
      <>
      {/* Vendor Mobility Operations Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Registered Vendors"
          value={formatNumber(stats.activeVendors)}
          change={`${stats.activeVendors} currently active`}
          changeType="positive"
          icon={<UserCheck size={20} />}
          accentColor="#0ea5e9"
          loading={isLoading}
        />
        <KPICard
          title="Vendor Ride Bookings"
          value={formatNumber(stats.totalTrips)}
          change="Prepaid vendor rides"
          changeType="positive"
          icon={<Route size={20} />}
          accentColor="#8b5cf6"
          loading={isLoading}
        />
        <KPICard
          title="Vendor Direct Revenue"
          value={formatCurrency(stats.totalRevenue)}
          change="Razorpay verified collections"
          changeType="positive"
          icon={<IndianRupee size={20} />}
          accentColor="#10b981"
          loading={isLoading}
        />
        <KPICard
          title="Vendor Refunds"
          value={formatCurrency(custMetrics.totalRefundAmount)}
          change={`${custMetrics.totalRefunds} refunds audited`}
          changeType="neutral"
          icon={<Undo2 size={20} />}
          accentColor="#ef4444"
          loading={isLoadingCustomerMetrics}
        />
      </div>

      {/* Financial Summary Row (Finance & Super Admin only) */}
      {canViewFinance && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-4 flex items-center gap-3 bg-gradient-to-br from-amber-50 to-white border-amber-200">
          <div className="p-2.5 rounded-lg bg-amber-500 text-white">
            <Percent size={18} />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase">
              Commission Earned
            </span>
            <p className="text-xl font-bold text-slate-900">
              {formatCurrency(stats.commissionEarned)}
            </p>
          </div>
        </div>

        <div className="card p-4 flex items-center gap-3 bg-gradient-to-br from-emerald-50 to-white border-emerald-200">
          <div className="p-2.5 rounded-lg bg-emerald-500 text-white">
            <CheckCircle size={18} />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase">
              Driver Paid
            </span>
            <p className="text-xl font-bold text-slate-900">
              {formatCurrency(stats.driverPayable || stats.driverPaid || 0)}
            </p>
          </div>
        </div>
      </div>
      )}

      {/* Low Wallet Balance Alert Bar if any */}
      {canViewFinance && stats.lowBalanceWallets && stats.lowBalanceWallets.length > 0 && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-lg shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertTriangle className="text-amber-600 flex-shrink-0" size={20} />
              <div>
                <h4 className="text-sm font-semibold text-amber-900">
                  Low Wallet Balance Notice
                </h4>
                <p className="text-xs text-amber-700">
                  {stats.lowBalanceWallets.length} vendors have a balance under threshold.
                </p>
              </div>
            </div>
            <Link
              to="/wallets"
              className="text-xs font-medium text-amber-900 bg-amber-200 hover:bg-amber-300 px-3 py-1.5 rounded transition"
            >
              Manage Wallets
            </Link>
          </div>
        </div>
      )}

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trip Volume Chart */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="section-title">Trip Volume (Last 30 Days)</h3>
              <p className="text-xs text-slate-400">Daily completed trips trend</p>
            </div>
            <TrendingUp size={18} className="text-amber-500" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.tripVolumeChart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="count"
                  name="Trips"
                  stroke="#f59e0b"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#f59e0b' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue by Service Type */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="section-title">Revenue by Service Type</h3>
              <p className="text-xs text-slate-400">Total volume breakdown (INR)</p>
            </div>
            <IndianRupee size={18} className="text-emerald-500" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.revenueByServiceChart}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="service" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `₹${val / 1000}k`}
                />
                <Tooltip
                  formatter={(val: number) => [formatCurrency(val), 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="amount" fill="#0f172a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payout Status Distribution & Vendor Wallet Balances (Finance & Super Admin only) */}
        {canViewFinance && (
          <>
          <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="section-title">Payout Status Breakdown</h3>
              <p className="text-xs text-slate-400">Distribution across payout statuses</p>
            </div>
          </div>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.payoutStatusChart}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="count"
                  nameKey="status"
                >
                  {(stats.payoutStatusChart || []).map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => <span className="text-xs text-slate-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vendor Wallet Balances */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="section-title">Top Vendor Wallet Balances</h3>
              <p className="text-xs text-slate-400">Liquid balance reserve</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={stats.vendorWalletChart}
                margin={{ left: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  stroke="#94a3b8"
                  fontSize={12}
                  tickFormatter={(val) => `₹${val / 1000}k`}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="#94a3b8"
                  fontSize={11}
                  width={90}
                />
                <Tooltip
                  formatter={(val: number) => [formatCurrency(val), 'Balance']}
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="balance" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
          </>
        )}
      </div>

      {/* Recent Trips & Recent Payments Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Trips */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="section-title">Recent Trips</h3>
              <p className="text-xs text-slate-400">Latest active and booked dispatches</p>
            </div>
            <Link
              to="/trips"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1"
            >
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-xs text-slate-400 uppercase font-semibold">
                  <th className="py-2.5">Trip No</th>
                  <th className="py-2.5">Service</th>
                  <th className="py-2.5">Amount</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {(stats.recentTrips || []).length > 0 ? (
                  (stats.recentTrips || []).map((trip: any) => (
                    <tr key={trip.id} className="hover:bg-slate-50">
                      <td className="py-2.5 font-medium text-slate-800">{trip.tripNo || trip.id}</td>
                      <td className="py-2.5">
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {trip.serviceType}
                        </span>
                      </td>
                      <td className="py-2.5 font-semibold text-slate-800">
                        {formatCurrency(trip.tripAmount)}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge status={trip.tripStatus} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-400">
                      No recent trips recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Payments (Finance & Super Admin only) */}
        {canViewFinance && (
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="section-title">Recent Payments</h3>
              <p className="text-xs text-slate-400">Incoming wallet settlements & gateway capture</p>
            </div>
            <Link
              to="/payments"
              className="text-xs font-semibold text-amber-600 hover:text-amber-700 flex items-center gap-1"
            >
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border text-xs text-slate-400 uppercase font-semibold">
                  <th className="py-2.5">Trip / Ref</th>
                  <th className="py-2.5">Gateway</th>
                  <th className="py-2.5">Amount</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-sm">
                {(stats.recentPayments || []).length > 0 ? (
                  (stats.recentPayments || []).map((pay: any) => (
                    <tr key={pay.id} className="hover:bg-slate-50">
                      <td className="py-2.5 font-medium text-slate-800">{pay.tripNo || pay.id}</td>
                      <td className="py-2.5 text-xs text-slate-500 font-mono">{pay.gateway}</td>
                      <td className="py-2.5 font-semibold text-slate-800">
                        {formatCurrency(pay.amount)}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge status={pay.status} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-400">
                      No payments captured yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        )}
      </div>
      </>
      )}
    </div>
  );
};
