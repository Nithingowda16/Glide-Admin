import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDate, formatDateTime } from '../lib/utils';
import { DriverPayable } from '../types';
import { DollarSign, ArrowUpRight, Zap, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export const Payables: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [triggerTarget, setTriggerTarget] = useState<DriverPayable | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['driverPayables', search, statusFilter, page],
    queryFn: () =>
      adminApi.getPayables({
        search,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        page,
        limit: 10,
      }),
  });

  const payables: DriverPayable[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  const triggerMutation = useMutation({
    mutationFn: (id: string) => adminApi.triggerPayout(id),
    onSuccess: () => {
      toast.success('Payout batch triggered successfully');
      queryClient.invalidateQueries({ queryKey: ['driverPayables'] });
      setTriggerTarget(null);
    },
  });

  const columns: Column<DriverPayable>[] = [
    {
      key: 'driverName',
      header: 'Driver',
      sortable: true,
      render: (p) => (
        <div>
          <span className="font-semibold text-slate-900">{p.driverName || p.driverId}</span>
          <span className="text-xs text-slate-400 block font-mono">ID: {p.driverId}</span>
        </div>
      ),
    },
    {
      key: 'tripNo',
      header: 'Trip Number',
      sortable: true,
      render: (p) => <span className="font-mono font-bold text-slate-800">{p.tripNo || p.tripId}</span>,
    },
    {
      key: 'amount',
      header: 'Payable Amount',
      sortable: true,
      render: (p) => (
        <span className="font-bold text-emerald-600">{formatCurrency(p.amount)}</span>
      ),
    },
    {
      key: 'status',
      header: 'Settlement Status',
      sortable: true,
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created On',
      sortable: true,
      render: (p) => <span className="text-xs text-slate-500">{formatDateTime(p.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div>
          {p.status === 'PENDING' || p.status === 'FAILED' ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setTriggerTarget(p);
              }}
              className="btn-primary py-1 px-2.5 text-xs"
            >
              <Zap size={14} />
              Trigger Payout
            </button>
          ) : (
            <span className="text-xs text-slate-400 italic">Dispatched</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Driver Payables</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Audit accrued driver trip earnings and initiate direct banking disbursement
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
          placeholder="Search by driver name or trip no..."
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
          <option value="PENDING">Pending</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="PROCESSING">Processing</option>
          <option value="PAID">Paid</option>
          <option value="FAILED">Failed</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={payables}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        emptyTitle="No payables pending"
        emptyMessage="Completed trips requiring driver settlement will populate here."
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!triggerTarget}
        onClose={() => setTriggerTarget(null)}
        onConfirm={() => {
          if (triggerTarget) {
            triggerMutation.mutate(triggerTarget.id);
          }
        }}
        title="Trigger Instant Driver Payout"
        message={`Are you sure you want to trigger payment of ${
          triggerTarget ? formatCurrency(triggerTarget.amount) : ''
        } to driver ${triggerTarget?.driverName}?`}
        confirmLabel="Execute Payout"
        variant="info"
        loading={triggerMutation.isPending}
      />
    </div>
  );
};
