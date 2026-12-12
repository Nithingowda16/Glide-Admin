import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { formatCurrency, formatDate, downloadCSV } from '../lib/utils';
import { BarChart3, Download, Calendar, Filter } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { normalizeRole } from '../lib/roles';
import { InductionReportsView } from '../components/reports/InductionReportsView';
import toast from 'react-hot-toast';

export const Reports: React.FC = () => {
  const { user } = useAuth();
  if (normalizeRole(user?.role) === 'DRIVER_VEHICLE') {
    return <InductionReportsView />;
  }
  return <OperationalReportsView />;
};

const OperationalReportsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'trips' | 'financial' | 'vendors' | 'drivers'>('trips');
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [endDate, setEndDate] = useState(() => {
    const now = new Date();
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
  });

  // Queries
  const { data: tripReportsData, isLoading: tripsLoading } = useQuery({
    queryKey: ['tripReport', startDate, endDate],
    queryFn: () => adminApi.getTripReport({ startDate, endDate }),
    enabled: activeTab === 'trips',
  });

  const { data: financialData, isLoading: finLoading } = useQuery({
    queryKey: ['financialReport', startDate, endDate],
    queryFn: () => adminApi.getFinancialReport({ startDate, endDate }),
    enabled: activeTab === 'financial',
  });

  const { data: vendorData, isLoading: vendorLoading } = useQuery({
    queryKey: ['vendorReport', startDate, endDate],
    queryFn: () => adminApi.getVendorReport({ startDate, endDate }),
    enabled: activeTab === 'vendors',
  });

  const { data: driverData, isLoading: driverLoading } = useQuery({
    queryKey: ['driverReport', startDate, endDate],
    queryFn: () => adminApi.getDriverReport({ startDate, endDate }),
    enabled: activeTab === 'drivers',
  });

  const tripReports = tripReportsData?.data?.data || [];
  const financialReports = financialData?.data?.data || [];
  const vendorReports = vendorData?.data?.data || [];
  const driverReports = driverData?.data?.data || [];

  const handleExport = () => {
    let dataset: Record<string, unknown>[] = [];
    let name = 'report';
    if (activeTab === 'trips') {
      dataset = tripReports;
      name = 'trip-dispatch-report';
    } else if (activeTab === 'financial') {
      dataset = financialReports;
      name = 'financial-revenue-report';
    } else if (activeTab === 'vendors') {
      dataset = vendorReports;
      name = 'vendor-partner-report';
    } else {
      dataset = driverReports;
      name = 'driver-earnings-report';
    }

    if (!dataset.length) {
      toast.error('No records available to export for the selected date range');
      return;
    }

    const ok = downloadCSV(dataset, name);
    if (ok) {
      toast.success('CSV Report exported successfully');
    } else {
      toast.error('Failed to export CSV report');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Operational Reports & Analytics</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Audit consolidated logs across trip volumes, revenue, vendor performance, and driver settlements
          </p>
        </div>
        <button onClick={handleExport} className="btn-secondary">
          <Download size={16} />
          Export CSV Data
        </button>
      </div>

      {/* Date Filter & Tab Controls */}
      <div className="card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 border-b md:border-b-0 pb-3 md:pb-0">
          {(
            [
              { key: 'trips', label: 'Trip Reports' },
              { key: 'financial', label: 'Financial Summary' },
              { key: 'vendors', label: 'Vendor Performance' },
              { key: 'drivers', label: 'Driver Earnings' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-3 py-1.5 rounded-md text-sm font-semibold transition ${
                activeTab === t.key
                  ? 'bg-primary text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar size={14} />
            <span>Range:</span>
          </div>
          <input
            type="date"
            className="input-field py-1 text-xs w-36"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <span className="text-slate-400">to</span>
          <input
            type="date"
            className="input-field py-1 text-xs w-36"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
      </div>

      {/* Dynamic Content based on active tab */}
      {activeTab === 'trips' && (
        <DataTable
          columns={[
            { key: 'period', header: 'Date', sortable: true },
            { key: 'totalTrips', header: 'Total Trips', sortable: true },
            { key: 'racTrips', header: 'RAC Cabs' },
            { key: 'etsTrips', header: 'ETS' },
            { key: 'outstationTrips', header: 'Outstation' },
            { key: 'packageTrips', header: 'Package' },
            {
              key: 'grossFare',
              header: 'Gross Volume',
              sortable: true,
              render: (r: any) => (
                <span className="font-bold text-slate-900">{formatCurrency(r.grossFare)}</span>
              ),
            },
          ]}
          data={tripReports}
          loading={tripsLoading}
        />
      )}

      {activeTab === 'financial' && (
        <DataTable
          columns={[
            { key: 'period', header: 'Period', sortable: true },
            {
              key: 'grossVolume',
              header: 'Gross Volume',
              sortable: true,
              render: (r: any) => (
                <span className="font-bold text-slate-900">{formatCurrency(r.grossVolume)}</span>
              ),
            },
            {
              key: 'commissionEarned',
              header: 'Platform Commission (₹5 + 6%)',
              render: (r: any) => (
                <span className="font-semibold text-amber-600">{formatCurrency(r.commissionEarned)}</span>
              ),
            },
            {
              key: 'driverPayables',
              header: 'Driver Accruals',
              render: (r: any) => (
                <span className="text-slate-700">{formatCurrency(r.driverPayables)}</span>
              ),
            },
            {
              key: 'payoutsSettled',
              header: 'Settled Payouts',
              render: (r: any) => (
                <span className="font-semibold text-emerald-600">{formatCurrency(r.payoutsSettled)}</span>
              ),
            },
            {
              key: 'pendingPayouts',
              header: 'Pending Payouts',
              render: (r: any) => (
                <span className={`font-semibold ${r.pendingPayouts > 0 ? 'text-red-500' : 'text-slate-400'}`}>
                  {formatCurrency(r.pendingPayouts)}
                </span>
              ),
            },
          ]}
          data={financialReports}
          loading={finLoading}
        />
      )}

      {activeTab === 'vendors' && (
        <DataTable
          columns={[
            {
              key: 'vendorName',
              header: 'Vendor Name',
              sortable: true,
              render: (v: any) => (
                <div>
                  <span className="font-semibold text-slate-900">{v.vendorName}</span>
                  <span className="font-mono text-xs text-slate-400 block">{v.vendorCode}</span>
                </div>
              ),
            },
            { key: 'totalTrips', header: 'Trips Dispatched', sortable: true },
            {
              key: 'totalVolume',
              header: 'Gross Booking GMV',
              sortable: true,
              render: (v: any) => (
                <span className="font-bold text-slate-900">{formatCurrency(v.totalVolume)}</span>
              ),
            },
            {
              key: 'commissionContributed',
              header: 'Commission Paid',
              render: (v: any) => (
                <span className="font-semibold text-amber-600">{formatCurrency(v.commissionContributed)}</span>
              ),
            },
            {
              key: 'walletBalance',
              header: 'Escrow Reserve',
              render: (v: any) => (
                <span className="font-bold text-emerald-600">{formatCurrency(v.walletBalance)}</span>
              ),
            },
          ]}
          data={vendorReports}
          loading={vendorLoading}
        />
      )}

      {activeTab === 'drivers' && (
        <DataTable
          columns={[
            {
              key: 'driverName',
              header: 'Driver & Company',
              sortable: true,
              render: (d: any) => (
                <div>
                  <span className="font-semibold text-slate-900">{d.driverName}</span>
                  <span className="text-xs text-slate-400 block">{d.company}</span>
                </div>
              ),
            },
            { key: 'tripsDone', header: 'Completed', sortable: true },
            {
              key: 'totalEarned',
              header: 'Gross Earnings',
              sortable: true,
              render: (d: any) => (
                <span className="font-bold text-slate-900">{formatCurrency(d.totalEarned)}</span>
              ),
            },
            {
              key: 'paidOut',
              header: 'Disbursed to Bank',
              render: (d: any) => (
                <span className="font-semibold text-emerald-600">{formatCurrency(d.paidOut)}</span>
              ),
            },
            {
              key: 'payable',
              header: 'Pending Accrual',
              render: (d: any) => (
                <span className={`font-semibold ${d.payable > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                  {formatCurrency(d.payable)}
                </span>
              ),
            },
          ]}
          data={driverReports}
          loading={driverLoading}
        />
      )}
    </div>
  );
};
