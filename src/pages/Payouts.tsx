import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDateTime } from '../lib/utils';
import { Payout } from '../types';
import { ArrowUpCircle, RotateCcw, CheckCircle, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

export const Payouts: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [retryTarget, setRetryTarget] = useState<Payout | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['payouts', search, statusFilter, page],
    queryFn: () =>
      adminApi.getPayouts({
        search,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        page,
        limit: 10,
      }),
  });

  const payouts: Payout[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  const retryMutation = useMutation({
    mutationFn: (id: string) => adminApi.retryPayout(id),
    onSuccess: () => {
      toast.success('Payout retry triggered to banking gateway');
      queryClient.invalidateQueries({ queryKey: ['payouts'] });
      setRetryTarget(null);
    },
  });

  const columns: Column<Payout>[] = [
    {
      key: 'driverName',
      header: 'Driver',
      sortable: true,
      render: (p) => (
        <div>
          <span className="font-semibold text-slate-900">{p.driverName || p.driverId}</span>
          <span className="text-xs text-slate-400 block font-mono">{p.id}</span>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Disbursement Amount',
      sortable: true,
      render: (p) => (
        <span className="font-bold text-slate-900">{formatCurrency(p.amount)}</span>
      ),
    },
    {
      key: 'gatewayRef',
      header: 'Banking Gateway Reference',
      render: (p) => (
        <span className="font-mono text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
          {p.gatewayRef || 'Pending assignment'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Disbursement Status',
      sortable: true,
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'processedAt',
      header: 'Processed Timestamp',
      sortable: true,
      render: (p) => (
        <span className="text-xs text-slate-500">
          {p.processedAt ? formatDateTime(p.processedAt) : 'In Queue'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div>
          {p.status === 'FAILED' ? (
            <button
              onClick={() => setRetryTarget(p)}
              className="btn-danger py-1 px-2.5 text-xs"
            >
              <RotateCcw size={14} />
              Retry Payout
            </button>
          ) : (
            <span className="text-xs text-slate-400">-</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Banking Payouts</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Real-time ACH/IMPS banking disbursements and automated retry queue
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
          placeholder="Search by driver or gateway reference..."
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
          <option value="PROCESSING">Processing</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={payouts}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        emptyTitle="No payouts processed"
        emptyMessage="Initiated driver payables will reflect in banking queue."
      />

      {/* Retry Modal */}
      <ConfirmDialog
        isOpen={!!retryTarget}
        onClose={() => setRetryTarget(null)}
        onConfirm={() => {
          if (retryTarget) retryMutation.mutate(retryTarget.id);
        }}
        title="Retry Failed Bank Payout"
        message={`Retry banking disbursement of ${
          retryTarget ? formatCurrency(retryTarget.amount) : ''
        } to ${retryTarget?.driverName}?`}
        confirmLabel="Retry Disbursement"
        variant="warning"
        loading={retryMutation.isPending}
      />
    </div>
  );
};
