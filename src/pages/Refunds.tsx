import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { Refund } from '../types';
import { DataTable } from '../components/ui/DataTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDate } from '../lib/utils';
import { Undo2, CheckCircle2, Clock, AlertTriangle, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

export const Refunds: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedRefund, setSelectedRefund] = useState<Refund | null>(null);

  const { data: refunds, isLoading } = useQuery({
    queryKey: ['admin-refunds'],
    queryFn: async () => {
      const res = await adminApi.getRefunds();
      return (res.data?.data as Refund[]) || [];
    },
  });

  const processMutation = useMutation({
    mutationFn: (id: string) => adminApi.processRefund(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-refunds'] });
      toast.success('Refund processed successfully via gateway');
      setSelectedRefund(null);
    },
    onError: () => {
      toast.error('Failed to trigger refund');
    },
  });

  const columns = [
    {
      key: 'tripNo',
      header: 'Trip #',
      render: (row: Refund) => (
        <span className="font-mono font-semibold text-amber-400">{row.tripNo || 'TRP-N/A'}</span>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row: Refund) => (
        <div>
          <p className="font-medium text-slate-100">{row.customerName || 'Customer'}</p>
          <p className="text-xs text-slate-400">{row.customerPhone}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row: Refund) => (
        <span className="font-bold text-white text-base">
          {formatCurrency(Number(row.amount))}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row: Refund) => {
        let style = 'bg-amber-500/10 text-amber-400 border-amber-500/20';
        let icon = <Clock className="w-3 h-3" />;

        if (row.status === 'REFUNDED') {
          style = 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
          icon = <CheckCircle2 className="w-3 h-3" />;
        } else if (row.status === 'REFUND_FAILED') {
          style = 'bg-red-500/10 text-red-400 border-red-500/20';
          icon = <AlertTriangle className="w-3 h-3" />;
        }

        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${style}`}
          >
            {icon}
            {row.status}
          </span>
        );
      },
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (row: Refund) => (
        <span className="text-slate-300 text-xs line-clamp-1">{row.reason || 'Cancellation'}</span>
      ),
    },
    {
      key: 'gatewayRef',
      header: 'Gateway Reference',
      render: (row: Refund) => (
        <span className="font-mono text-xs text-slate-400">
          {row.gatewayRefundId || 'Pending Gateway Sync'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Requested At',
      render: (row: Refund) => (
        <span className="text-xs text-slate-400">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row: Refund) => (
        <div>
          {row.status !== 'REFUNDED' ? (
            <button
              onClick={() => setSelectedRefund(row)}
              className="px-3 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <RefreshCw className="w-3 h-3" />
              Process Refund
            </button>
          ) : (
            <span className="text-xs text-emerald-400 font-medium">Completed</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Undo2 className="w-7 h-7 text-amber-500" />
            Customer Refunds & Reconciliations
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Audit cancelled booking refunds and process payment gateway disbursements.
          </p>
        </div>
      </div>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={refunds || []}
        loading={isLoading}
        emptyMessage="No refund requests currently require attention."
      />

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!selectedRefund}
        onClose={() => setSelectedRefund(null)}
        onConfirm={() => {
          if (selectedRefund) {
            processMutation.mutate(selectedRefund.id);
          }
        }}
        title="Disburse Gateway Refund"
        message={`Are you sure you want to disburse ${formatCurrency(
          Number(selectedRefund?.amount || 0)
        )} to ${selectedRefund?.customerName || 'customer'}?`}
        confirmLabel="Confirm & Disburse"
        variant="warning"
      />
    </div>
  );
};

export default Refunds;
