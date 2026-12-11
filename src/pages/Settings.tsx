import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { AdminRole, AdminStaffUser } from '../types';
import { ALL_ADMIN_ROLES, ROLE_CONFIG } from '../lib/roles';
import { Save, ShieldAlert, Sliders, UserPlus, Shield, Database, BellRing, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';

export const Settings: React.FC = () => {
  const queryClient = useQueryClient();

  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: '',
    adminRole: 'SUPPORT' as AdminRole,
  });

  const [settingsState, setSettingsState] = useState({
    commissionRate: '10',
    payoutSchedule: 'DAILY',
    minWalletThreshold: '5000',
    cancellationPenalty: '150',
    platformName: 'Glide B2B Transport',
    supportEmail: 'ops@atharvatravels.com',
  });

  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [pendingChange, setPendingChange] = useState<{ key: string; value: string } | null>(null);
  const [editingFields, setEditingFields] = useState<Record<string, boolean>>({});

  const { data: staffList = [], isLoading: loadingStaff } = useQuery<AdminStaffUser[]>({
    queryKey: ['adminStaff'],
    queryFn: () => adminApi.getAdminStaff(),
  });

  const createStaffMutation = useMutation({
    mutationFn: () => adminApi.createAdminStaff(staffForm),
    onSuccess: () => {
      toast.success('Team member added with role access');
      setStaffForm({ name: '', email: '', password: '', adminRole: 'SUPPORT' });
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to add team member (email may already exist)');
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ id, adminRole }: { id: string; adminRole: AdminRole }) =>
      adminApi.updateAdminStaffRole(id, adminRole),
    onSuccess: () => {
      toast.success('Role updated');
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
  });

  const toggleStaffMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.toggleAdminStaff(id, isActive),
    onSuccess: () => {
      toast.success('Account status updated');
      queryClient.invalidateQueries({ queryKey: ['adminStaff'] });
    },
  });

  const { data } = useQuery({
    queryKey: ['platformSettings'],
    queryFn: () => adminApi.getSettings(),
  });

  useEffect(() => {
    const rows = data?.data?.data;
    if (!Array.isArray(rows) || rows.length === 0) return;
    setSettingsState((prev) => {
      const next = { ...prev };
      rows.forEach((row: any) => {
        if (row?.key && row.key in next && row.value != null) {
          (next as any)[row.key] = String(row.value);
        }
      });
      return next;
    });
  }, [data]);

  const updateMutation = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      adminApi.updateSetting(key, { value }),
    onSuccess: (_res, variables) => {
      toast.success('Platform setting saved to Neon DB');
      setEditingFields((prev) => ({ ...prev, [variables.key]: false }));
      queryClient.invalidateQueries({ queryKey: ['platformSettings'] });
      setIsConfirmOpen(false);
      setPendingChange(null);
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to save setting to Neon DB');
    },
  });

  const handleSave = (key: string, value: string) => {
    setPendingChange({ key, value });
    setIsConfirmOpen(true);
  };

  const renderFieldAction = (key: keyof typeof settingsState) => {
    const isEditing = !!editingFields[key];
    if (!isEditing) {
      return (
        <button
          type="button"
          onClick={() => setEditingFields((prev) => ({ ...prev, [key]: true }))}
          className="btn-secondary bg-slate-100 text-slate-700 hover:bg-slate-200 shrink-0"
        >
          <Pencil size={14} />
          Change
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => handleSave(key, settingsState[key])}
        className="btn-secondary shrink-0"
      >
        <Save size={14} />
        Save
      </button>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Platform Configuration</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Global operational constraints, automated payout triggers, and escrow rules
          </p>
        </div>
      </div>

      <div className="p-4 bg-amber-50 border-l-4 border-amber-500 rounded-r-lg text-xs text-amber-800 flex items-start gap-2.5">
        <ShieldAlert size={18} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <span>
          Modifying global platform parameters requires confirmation. All revisions are logged with
          actor credentials to the immutable platform audit ledger.
        </span>
      </div>

      <div className="space-y-6">
        {/* 6-Role Team Access Management */}
        <div className="card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-2.5">
              <Shield size={18} className="text-amber-500" />
              <div>
                <h3 className="section-title">Team & 6-Role Access Control</h3>
                <p className="text-xs text-slate-500">
                  Manage staff logins across Super Admin, Operations, Finance, Vendor, Support & Driver & Vehicle Management
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!staffForm.name || !staffForm.email || !staffForm.password) {
                toast.error('Please fill name, email, and password');
                return;
              }
              createStaffMutation.mutate();
            }}
            className="grid grid-cols-1 md:grid-cols-5 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200"
          >
            <input
              type="text"
              placeholder="Staff Name"
              value={staffForm.name}
              onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
              className="input-field bg-white"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={staffForm.email}
              onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
              className="input-field bg-white"
            />
            <input
              type="password"
              placeholder="Password"
              value={staffForm.password}
              onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
              className="input-field bg-white"
            />
            <select
              value={staffForm.adminRole}
              onChange={(e) => setStaffForm({ ...staffForm, adminRole: e.target.value as AdminRole })}
              className="input-field bg-white"
            >
              {ALL_ADMIN_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_CONFIG[r].label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={createStaffMutation.isPending}
              className="btn-primary justify-center"
            >
              <UserPlus size={15} />
              <span>Add Staff</span>
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                  <th className="py-2 pr-4">Member</th>
                  <th className="py-2 pr-4">Role Access</th>
                  <th className="py-2 pr-4">Modules</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingStaff ? (
                  <tr>
                    <td colSpan={4} className="py-4 text-center text-slate-400">
                      Loading team members...
                    </td>
                  </tr>
                ) : (
                  staffList.map((member) => (
                    <tr key={member.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900">{member.name}</p>
                        <p className="text-xs text-slate-500">{member.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={member.adminRole}
                          onChange={(e) =>
                            updateRoleMutation.mutate({
                              id: member.id,
                              adminRole: e.target.value as AdminRole,
                            })
                          }
                          className="input-field py-1 text-xs w-40"
                        >
                          {ALL_ADMIN_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_CONFIG[r].label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 max-w-xs">
                        {ROLE_CONFIG[member.adminRole]?.description}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            toggleStaffMutation.mutate({
                              id: member.id,
                              isActive: !member.isActive,
                            })
                          }
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            member.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {member.isActive ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Marketplace Financials */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <Sliders size={18} className="text-amber-500" />
            <h3 className="section-title">Marketplace Financial Rules</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Default Commission Take Rate (%)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  disabled={!editingFields.commissionRate}
                  className={`input-field ${!editingFields.commissionRate ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
                  value={settingsState.commissionRate}
                  onChange={(e) =>
                    setSettingsState({ ...settingsState, commissionRate: e.target.value })
                  }
                />
                {renderFieldAction('commissionRate')}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Applies globally across RAC, Emergency, and Outstation dispatches.
              </p>
            </div>

            <div>
              <label className="label">Minimum Vendor Wallet Balance (₹)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  disabled={!editingFields.minWalletThreshold}
                  className={`input-field ${!editingFields.minWalletThreshold ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
                  value={settingsState.minWalletThreshold}
                  onChange={(e) =>
                    setSettingsState({ ...settingsState, minWalletThreshold: e.target.value })
                  }
                />
                {renderFieldAction('minWalletThreshold')}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Vendors receive automatic low balance alerts below this value.
              </p>
            </div>
          </div>
        </div>

        {/* Banking and Payouts */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <Database size={18} className="text-blue-500" />
            <h3 className="section-title">Automated Banking Disbursement Schedule</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Driver Payout Frequency</label>
              <div className="flex gap-2">
                <select
                  disabled={!editingFields.payoutSchedule}
                  className={`select-field ${!editingFields.payoutSchedule ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
                  value={settingsState.payoutSchedule}
                  onChange={(e) =>
                    setSettingsState({ ...settingsState, payoutSchedule: e.target.value })
                  }
                >
                  <option value="IMMEDIATE">Instant on Trip Completion</option>
                  <option value="DAILY">Daily End-of-Day Batch (23:00 IST)</option>
                  <option value="WEEKLY">Weekly (Monday 06:00 IST)</option>
                </select>
                {renderFieldAction('payoutSchedule')}
              </div>
            </div>

            <div>
              <label className="label">Cancellation Fee Penalty (₹)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  disabled={!editingFields.cancellationPenalty}
                  className={`input-field ${!editingFields.cancellationPenalty ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
                  value={settingsState.cancellationPenalty}
                  onChange={(e) =>
                    setSettingsState({ ...settingsState, cancellationPenalty: e.target.value })
                  }
                />
                {renderFieldAction('cancellationPenalty')}
              </div>
            </div>
          </div>
        </div>

        {/* Platform Identity */}
        <div className="card p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <BellRing size={18} className="text-emerald-500" />
            <h3 className="section-title">Identity & Support Routing</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Platform Brand Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  disabled={!editingFields.platformName}
                  className={`input-field ${!editingFields.platformName ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
                  value={settingsState.platformName}
                  onChange={(e) =>
                    setSettingsState({ ...settingsState, platformName: e.target.value })
                  }
                />
                {renderFieldAction('platformName')}
              </div>
            </div>

            <div>
              <label className="label">Escalation Support Email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  disabled={!editingFields.supportEmail}
                  className={`input-field ${!editingFields.supportEmail ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''}`}
                  value={settingsState.supportEmail}
                  onChange={(e) =>
                    setSettingsState({ ...settingsState, supportEmail: e.target.value })
                  }
                />
                {renderFieldAction('supportEmail')}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={() => {
          if (pendingChange) {
            updateMutation.mutate(pendingChange);
          }
        }}
        title="Confirm Platform Setting Modification"
        message={`Are you sure you want to update "${pendingChange?.key}" to "${pendingChange?.value}"? This action will immediately affect live platform transactions.`}
        confirmLabel="Confirm Modification"
        variant="warning"
        loading={updateMutation.isPending}
      />
    </div>
  );
};
