import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { Modal } from '../components/ui/Modal';
import { formatCurrency, formatDate } from '../lib/utils';
import { Commission } from '../types';
import { Percent, TrendingUp, History, CheckCircle2, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

export const CommissionPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [newRate, setNewRate] = useState<number>(10);
  const [changeReason, setChangeReason] = useState('');

  const { data: rateData, isLoading: rateLoading } = useQuery({
    queryKey: ['currentCommissionRate'],
    queryFn: () => adminApi.getCurrentRate(),
  });

  const { data: historyData } = useQuery({
    queryKey: ['commissionHistory'],
    queryFn: () => adminApi.getRateHistory(),
  });

  const { data: commissionsData, isLoading } = useQuery({
    queryKey: ['commissionsList'],
    queryFn: () => adminApi.getCommissions(),
  });

  const currentRate = rateData?.data?.rate ?? 10;

  const updateMutation = useMutation({
    mutationFn: (data: { rate: number; reason: string }) => adminApi.updateRate(data),
    onSuccess: () => {
      toast.success('Platform commission rate updated with audit record');
      queryClient.invalidateQueries({ queryKey: ['currentCommissionRate'] });
      queryClient.invalidateQueries({ queryKey: ['commissionHistory'] });
      setIsEditOpen(false);
      setChangeReason('');
    },
  });

  const commissions: Commission[] = commissionsData?.data?.data || [];
  const rateHistory = historyData?.data?.data || [];

  const columns: Column<Commission>[] = [
    {
      key: 'tripNo',
      header: 'Trip Number',
      sortable: true,
      render: (c) => <span className="font-mono font-bold text-slate-800">{c.tripNo || c.tripId}</span>,
    },
    {
      key: 'companyName',
      header: 'Vendor Partner',
      render: (c) => <span className="font-medium text-slate-700">{c.companyName || '-'}</span>,
    },
    {
      key: 'driverBasePrice',
      header: 'Driver Base',
      sortable: true,
      render: (c) => (
        <span className="font-medium text-slate-700">{formatCurrency(c.driverBasePrice ?? 0)}</span>
      ),
    },
    {
      key: 'platformFee',
      header: 'Platform Fee',
      render: (c) => (
        <span className="text-xs px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-semibold">
          +{formatCurrency(c.platformFee ?? 0)}
        </span>
      ),
    },
    {
      key: 'convenienceFee',
      header: 'Convenience (6%)',
      render: (c) => (
        <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
          +{formatCurrency(c.convenienceFee ?? 0)}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Total Commission',
      sortable: true,
      render: (c) => (
        <span className="font-bold text-emerald-600">{formatCurrency(c.amount)}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Date',
      sortable: true,
      render: (c) => <span className="text-xs text-slate-500">{formatDate(c.createdAt)}</span>,
    },
  ];

  const totalCommissionEarned = commissions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Platform Commission Management</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Configure global marketplace take rate and track revenue retention across vendor trips
          </p>
        </div>
      </div>

      {/* Current Commission Rate Banner */}
      <div className="card p-6 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
            <Percent size={32} />
          </div>
          <div>
            <span className="text-xs uppercase font-semibold text-amber-400 tracking-wider">
              Platform + Convenience Commission Model (Total Earned: {formatCurrency(totalCommissionEarned)})
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold">₹5 + 6%</span>
              <span className="text-xs text-slate-300">
                (e.g. Driver Base ₹1,000 + ₹5 Platform + ₹60 Convenience = ₹65 Commission)
              </span>
            </div>
          </div>
        </div>

        <div>
          <button
            onClick={() => {
              setNewRate(currentRate);
              setIsEditOpen(true);
            }}
            className="btn-primary bg-amber-500 hover:bg-amber-600 font-semibold"
          >
            Update Commission Rate
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Commission Table */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="section-title">Commission Earned per Trip</h2>
          <DataTable
            columns={columns}
            data={commissions}
            loading={isLoading}
            emptyTitle="No commissions recorded"
            emptyMessage="Commissions will be retained automatically on completed trip settlements."
          />
        </div>

        {/* Rate Change History */}
        <div className="space-y-4">
          <h2 className="section-title">Rate Audit History</h2>
          <div className="card p-4 space-y-3">
            {rateHistory.map((h: any) => (
              <div key={h.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800 text-sm">{h.rate}% Rate</span>
                  <span className="text-slate-400">{h.date}</span>
                </div>
                <p className="text-slate-600">{h.reason}</p>
                <p className="text-[11px] text-slate-400 font-mono">By: {h.changedBy}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Edit Rate Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Update Platform Commission Rate"
        size="md"
        footer={
          <>
            <button onClick={() => setIsEditOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button
              onClick={() => {
                if (changeReason.trim()) {
                  updateMutation.mutate({ rate: newRate, reason: changeReason });
                } else {
                  toast.error('Please specify an audit reason for the rate modification');
                }
              }}
              disabled={updateMutation.isPending}
              className="btn-primary"
            >
              Confirm New Rate
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
            <ShieldAlert size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <span>
              Updating the commission rate immediately affects all future trip dispatches. Existing
              booked trips retain their original snapshot rate.
            </span>
          </div>

          <div>
            <label className="label">New Commission Rate (%) *</label>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              className="input-field"
              value={newRate}
              onChange={(e) => setNewRate(parseFloat(e.target.value) || 0)}
            />
          </div>

          <div>
            <label className="label">Mandatory Audit Justification *</label>
            <textarea
              className="input-field resize-none h-20"
              placeholder="e.g. Q4 margin policy revision approved by leadership"
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
