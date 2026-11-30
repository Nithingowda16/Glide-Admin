import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { SearchBar } from '../components/ui/SearchBar';
import { Drawer } from '../components/ui/Drawer';
import { formatDateTime } from '../lib/utils';
import { AuditLog } from '../types';
import { Shield, Eye, Clock, UserCheck, Terminal } from 'lucide-react';

export const AuditLogs: React.FC = () => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [detailLog, setDetailLog] = useState<AuditLog | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['auditLogs', search, actionFilter, entityFilter, page],
    queryFn: () =>
      adminApi.getAuditLogs({
        search,
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
        entityType: entityFilter !== 'ALL' ? entityFilter : undefined,
        page,
        limit: 10,
      }),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const logs: AuditLog[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  const columns: Column<AuditLog>[] = [
    {
      key: 'actor',
      header: 'Actor & Role',
      render: (l) => (
        <div>
          <span className="font-semibold text-slate-900 text-xs">{l.actorEmail || l.actorId}</span>
          <span className="text-[10px] uppercase font-bold text-amber-600 block">
            {l.actorRole}
          </span>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Platform Action',
      sortable: true,
      render: (l) => (
        <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
          {l.action}
        </span>
      ),
    },
    {
      key: 'entity',
      header: 'Target Entity',
      render: (l) => (
        <div>
          <span className="text-xs font-semibold text-slate-700">{l.entityType}</span>
          <span className="text-[11px] text-slate-400 font-mono block">{l.entityId}</span>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Audit Justification',
      render: (l) => (
        <span className="text-xs text-slate-600 line-clamp-1 max-w-xs">{l.reason || '-'}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Recorded At',
      sortable: true,
      render: (l) => <span className="text-xs text-slate-500">{formatDateTime(l.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Diff',
      render: (l) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setDetailLog(l);
          }}
          className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700"
          title="Inspect Value Diff"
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
          <h1 className="page-title">Immutable Audit Logs</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Tamper-evident system activity trail documenting administrative mutations and overrides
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
          placeholder="Search by actor, entity ID, reason..."
          className="flex-1 w-full sm:w-auto"
        />
        <select
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setPage(1);
          }}
          className="select-field w-full sm:w-44"
        >
          <option value="ALL">All Actions</option>
          <option value="UPDATE_COMMISSION_RATE">Commission Update</option>
          <option value="MANUAL_WALLET_ADJUSTMENT">Wallet Adjustment</option>
          <option value="CANCEL_TRIP">Trip Cancel</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={logs}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onRowClick={(l) => setDetailLog(l)}
        emptyTitle="No audit logs"
        emptyMessage="Platform configuration changes will be immutably recorded here."
      />

      {/* Audit Detail Drawer with JSON Before/After */}
      <Drawer
        isOpen={!!detailLog}
        onClose={() => setDetailLog(null)}
        title="Audit Mutation Inspection"
        width="560px"
      >
        {detailLog && (
          <div className="p-6 space-y-6">
            <div className="border-b border-border pb-4">
              <span className="text-xs uppercase font-semibold text-slate-400">
                Action Executed
              </span>
              <h3 className="text-xl font-bold font-mono text-slate-900 mt-0.5">
                {detailLog.action}
              </h3>
              <div className="flex items-center gap-3 text-xs text-slate-500 mt-2">
                <span>By: {detailLog.actorEmail} ({detailLog.actorRole})</span>
                <span>•</span>
                <span>IP: {detailLog.ipAddress || 'Internal'}</span>
              </div>
            </div>

            {detailLog.reason && (
              <div className="bg-amber-50 p-3.5 rounded-lg border border-amber-200 text-xs">
                <span className="font-bold text-amber-900 block mb-1">Audit Justification:</span>
                <p className="text-amber-800">{detailLog.reason}</p>
              </div>
            )}

            {/* Before and After Diffs */}
            <div className="space-y-4">
              <div>
                <span className="text-xs uppercase font-semibold text-red-500 tracking-wider">
                  Previous Snapshot State
                </span>
                <pre className="mt-1 p-3 bg-slate-900 text-red-400 rounded-lg text-xs font-mono overflow-x-auto">
                  {JSON.stringify(detailLog.previousValue, null, 2)}
                </pre>
              </div>

              <div>
                <span className="text-xs uppercase font-semibold text-emerald-500 tracking-wider">
                  New Mutated State
                </span>
                <pre className="mt-1 p-3 bg-slate-900 text-emerald-400 rounded-lg text-xs font-mono overflow-x-auto">
                  {JSON.stringify(detailLog.newValue, null, 2)}
                </pre>
              </div>
            </div>

            <div className="text-xs text-slate-400 border-t border-border pt-4">
              Timestamp: {formatDateTime(detailLog.createdAt)}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
};
