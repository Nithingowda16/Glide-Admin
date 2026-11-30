import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { Drawer } from '../components/ui/Drawer';
import { formatCurrency, formatDateTime } from '../lib/utils';
import { Payment } from '../types';
import { CreditCard, ShieldCheck, AlertCircle, Eye, CheckCircle2 } from 'lucide-react';

export const Payments: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [detailPayment, setDetailPayment] = useState<Payment | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['payments', search, statusFilter, page],
    queryFn: () =>
      adminApi.getPayments({
        search,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        page,
        limit: 10,
      }),
  });

  const payments: Payment[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  const columns: Column<Payment>[] = [
    {
      key: 'tripNo',
      header: 'Trip / Transaction Reference',
      sortable: true,
      render: (p) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{p.tripNo || p.tripId}</span>
          <span className="text-xs text-slate-400 block font-mono">{p.id}</span>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Captured Amount',
      sortable: true,
      render: (p) => (
        <span className="font-bold text-slate-900">{formatCurrency(p.amount)}</span>
      ),
    },
    {
      key: 'gateway',
      header: 'Payment Gateway',
      render: (p) => (
        <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
          {p.gateway}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'webhookVerified',
      header: 'Signature Verification',
      render: (p) =>
        p.webhookVerified ? (
          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded">
            <ShieldCheck size={14} className="text-emerald-600" />
            Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs text-red-700 font-medium bg-red-50 px-2 py-0.5 rounded">
            <AlertCircle size={14} className="text-red-500" />
            Unverified
          </span>
        ),
    },
    {
      key: 'createdAt',
      header: 'Timestamp',
      sortable: true,
      render: (p) => (
        <span className="text-xs text-slate-500">{formatDateTime(p.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Details',
      render: (p) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setDetailPayment(p);
          }}
          className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700"
          title="View Receipt"
        >
          <Eye size={16} />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Platform Payments</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Audit gateway payment transactions, signature verifications, and wallet deductions
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by Trip ID, Order ID, Payment ID..."
          className="flex-1 w-full sm:w-auto"
        />
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="select-field w-full sm:w-40"
        >
          <option value="ALL">All Status</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={payments}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onRowClick={(p) => setDetailPayment(p)}
        emptyTitle="No payments recorded"
        emptyMessage="Completed trip settlements will appear here."
      />

      {/* Payment Drawer */}
      <Drawer
        isOpen={!!detailPayment}
        onClose={() => setDetailPayment(null)}
        title="Payment Verification Record"
        width="480px"
      >
        {detailPayment && (
          <div className="p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <span className="text-xs uppercase font-semibold text-slate-400">
                  Payment Reference
                </span>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">
                  {formatCurrency(detailPayment.amount)}
                </h3>
              </div>
              <StatusBadge status={detailPayment.status} />
            </div>

            <div className="bg-slate-50 p-4 rounded-lg border border-border space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Trip Reference:</span>
                <span className="font-mono font-bold text-slate-800">
                  {detailPayment.tripNo || detailPayment.tripId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gateway Provider:</span>
                <span className="font-mono font-semibold text-slate-800">
                  {detailPayment.gateway}
                </span>
              </div>
              {detailPayment.gatewayOrderId && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Gateway Order ID:</span>
                  <span className="font-mono text-xs text-slate-700">
                    {detailPayment.gatewayOrderId}
                  </span>
                </div>
              )}
              {detailPayment.gatewayPaymentId && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Gateway Payment ID:</span>
                  <span className="font-mono text-xs text-slate-700">
                    {detailPayment.gatewayPaymentId}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-border">
                <span className="text-slate-500">Webhook Signature:</span>
                <span
                  className={`font-semibold text-xs ${
                    detailPayment.webhookVerified ? 'text-emerald-600' : 'text-red-500'
                  }`}
                >
                  {detailPayment.webhookVerified ? 'Cryptographically Verified' : 'Unverified'}
                </span>
              </div>
            </div>

            <div className="text-xs text-slate-400 space-y-1">
              <p>Created: {formatDateTime(detailPayment.createdAt)}</p>
              <p>Updated: {formatDateTime(detailPayment.updatedAt)}</p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
