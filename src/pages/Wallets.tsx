import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { SearchBar } from '../components/ui/SearchBar';
import { Modal } from '../components/ui/Modal';
import { Drawer } from '../components/ui/Drawer';
import { formatCurrency, formatDateTime } from '../lib/utils';
import { Wallet, WalletTransaction } from '../types';
import { Wallet as WalletIcon, ArrowUpRight, ArrowDownLeft, Sliders, History } from 'lucide-react';
import toast from 'react-hot-toast';

export const Wallets: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Adjustment Modal
  const [adjustTarget, setAdjustTarget] = useState<Wallet | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number>(0);
  const [adjustType, setAdjustType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjustReason, setAdjustReason] = useState('');

  // Transaction Drawer
  const [historyWallet, setHistoryWallet] = useState<Wallet | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['wallets', search, page],
    queryFn: () =>
      adminApi.getWallets({
        search,
        page,
        limit: 10,
      }),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ['walletTransactions', historyWallet?.id],
    queryFn: () => adminApi.getWalletTransactions(historyWallet!.id),
    enabled: !!historyWallet,
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const wallets: Wallet[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  const adjustMutation = useMutation({
    mutationFn: ({
      id,
      amount,
      type,
      reason,
    }: {
      id: string;
      amount: number;
      type: 'CREDIT' | 'DEBIT';
      reason: string;
    }) => adminApi.adjustWallet(id, { amount, type, reason }),
    onSuccess: () => {
      toast.success('Wallet adjusted with audit trail created');
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['walletTransactions'] });
      setAdjustTarget(null);
      setAdjustAmount(0);
      setAdjustReason('');
    },
  });

  const columns: Column<Wallet>[] = [
    {
      key: 'entityName',
      header: 'Partner / Entity',
      sortable: true,
      render: (w) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
            <WalletIcon size={16} />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{w.entityName || w.entityId}</p>
            <span className="text-[10px] font-mono uppercase bg-slate-100 text-slate-500 px-1 rounded">
              {w.entityType}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'balance',
      header: 'Liquid Balance',
      sortable: true,
      render: (w) => (
        <span
          className={`text-base font-bold ${
            w.balance < 5000 ? 'text-red-600' : 'text-emerald-600'
          }`}
        >
          {formatCurrency(w.balance)}
        </span>
      ),
    },
    {
      key: 'lastTransactionAt',
      header: 'Last Transaction',
      render: (w) => (
        <span className="text-xs text-slate-500">
          {w.lastTransactionAt ? formatDateTime(w.lastTransactionAt) : 'No transactions'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (w) => (
        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setHistoryWallet(w)}
            className="btn-secondary py-1 px-2.5 text-xs"
            title="Transaction Statement"
          >
            <History size={14} />
            Statement
          </button>
          <button
            onClick={() => setAdjustTarget(w)}
            className="btn-primary py-1 px-2.5 text-xs"
            title="Admin Manual Adjustment"
          >
            <Sliders size={14} />
            Adjust
          </button>
        </div>
      ),
    },
  ];

  const transactions: WalletTransaction[] = txData?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Vendor Pre-funded Wallets</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Monitor escrow balances, audit manual credits/debits, and transaction histories
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search partner wallets..."
          className="w-full sm:w-96"
        />
      </div>

      <DataTable
        columns={columns}
        data={wallets}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onRowClick={(w) => setHistoryWallet(w)}
        emptyTitle="No wallets found"
        emptyMessage="Partner wallets are created automatically on registration."
      />

      {/* Manual Wallet Adjustment Modal */}
      <Modal
        isOpen={!!adjustTarget}
        onClose={() => setAdjustTarget(null)}
        title="Admin Manual Wallet Adjustment"
        size="md"
        footer={
          <>
            <button onClick={() => setAdjustTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button
              onClick={() => {
                if (adjustTarget && adjustAmount > 0 && adjustReason.trim()) {
                  adjustMutation.mutate({
                    id: adjustTarget.id,
                    amount: adjustAmount,
                    type: adjustType,
                    reason: adjustReason,
                  });
                } else {
                  toast.error('Please specify valid amount and audit reason');
                }
              }}
              disabled={adjustMutation.isPending}
              className="btn-primary"
            >
              Post Adjustment
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm">
            <span className="text-slate-500">Adjusting Wallet for:</span>
            <p className="font-bold text-slate-800">{adjustTarget?.entityName}</p>
            <p className="text-xs text-slate-500 mt-1">
              Current Liquid Balance:{' '}
              <span className="font-semibold text-emerald-600">
                {formatCurrency(adjustTarget?.balance || 0)}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Adjustment Type *</label>
              <select
                className="select-field"
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value as 'CREDIT' | 'DEBIT')}
              >
                <option value="CREDIT">CREDIT (+ Add Funds)</option>
                <option value="DEBIT">DEBIT (- Deduct Funds)</option>
              </select>
            </div>
            <div>
              <label className="label">Amount (₹) *</label>
              <input
                type="number"
                min={1}
                className="input-field"
                placeholder="e.g. 5000"
                value={adjustAmount || ''}
                onChange={(e) => setAdjustAmount(parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          <div>
            <label className="label">Mandatory Audit Justification / Reason *</label>
            <textarea
              className="input-field resize-none h-20"
              placeholder="State clear operational reason for audit logs (e.g. Offline bank transfer reconciliation)"
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
            />
          </div>
        </div>
      </Modal>

      {/* Transaction Statement Drawer */}
      <Drawer
        isOpen={!!historyWallet}
        onClose={() => setHistoryWallet(null)}
        title="Escrow Account Statement"
        width="540px"
      >
        {historyWallet && (
          <div className="p-6 space-y-6">
            <div className="border-b border-border pb-4">
              <span className="text-xs text-slate-400 uppercase font-semibold">Account Owner</span>
              <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                {historyWallet.entityName}
              </h3>
              <p className="text-sm font-semibold text-emerald-600 mt-1">
                Balance: {formatCurrency(historyWallet.balance)}
              </p>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Transaction Ledger
              </h4>
              <div className="space-y-3">
                {transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="p-3.5 bg-slate-50 border border-border rounded-lg text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`font-bold flex items-center gap-1 ${
                          tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-500'
                        }`}
                      >
                        {tx.type === 'CREDIT' ? (
                          <ArrowDownLeft size={14} />
                        ) : (
                          <ArrowUpRight size={14} />
                        )}
                        {tx.type === 'CREDIT' ? '+' : '-'} {formatCurrency(tx.amount)}
                      </span>
                      <span className="text-slate-400">{formatDateTime(tx.createdAt)}</span>
                    </div>
                    <p className="text-slate-700 font-medium">{tx.description}</p>
                    <div className="flex justify-between text-slate-400 pt-1 border-t border-slate-200">
                      <span>Ref: {tx.reference}</span>
                      <span>
                        Balance: {formatCurrency(tx.previousBalance)} →{' '}
                        {formatCurrency(tx.newBalance)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
