import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { Customer } from '../types';
import { DataTable } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { SearchBar } from '../components/ui/SearchBar';
import { formatDate, formatCurrency } from '../lib/utils';
import { Users, Phone, Mail, Star, ShieldCheck, ShieldAlert, Calendar, Eye, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

export const Customers: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [customerToToggle, setCustomerToToggle] = useState<Customer | null>(null);

  // Queries
  const { data, isLoading } = useQuery({
    queryKey: ['admin-customers', search, page],
    queryFn: async () => {
      const res = await adminApi.getCustomers({ search, page, limit: 15 });
      return (res.data?.data || []) as Customer[];
    },
  });

  const { data: customerDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['admin-customer-detail', selectedCustomer?.id],
    queryFn: async () => {
      if (!selectedCustomer?.id) return null;
      const res = await adminApi.getCustomer(selectedCustomer.id);
      return res.data?.data as Customer;
    },
    enabled: !!selectedCustomer?.id && isDrawerOpen,
  });

  // Toggle status mutation
  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.updateCustomerStatus(id, isActive),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-customer-detail'] });
      toast.success(`Customer ${variables.isActive ? 'activated' : 'deactivated'} successfully`);
      setCustomerToToggle(null);
    },
    onError: () => {
      toast.error('Failed to update customer status');
    },
  });

  const columns = [
    {
      key: 'name',
      header: 'Customer',
      render: (row: Customer) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-500 font-bold flex items-center justify-center text-sm border border-amber-500/20">
            {row.name?.substring(0, 2).toUpperCase() || 'CU'}
          </div>
          <div>
            <p className="font-semibold text-slate-100">{row.name}</p>
            <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
              <Mail className="w-3 h-3" /> {row.email}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row: Customer) => (
        <div className="flex items-center gap-1 text-slate-300 text-sm">
          <Phone className="w-3.5 h-3.5 text-slate-400" />
          <span>{row.phone}</span>
        </div>
      ),
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (row: Customer) => (
        <div className="flex items-center gap-1 text-amber-400 text-sm font-medium">
          <Star className="w-3.5 h-3.5 fill-amber-400" />
          <span>{row.rating || '5.0'}</span>
        </div>
      ),
    },
    {
      key: 'totalRides',
      header: 'Total Bookings',
      render: (row: Customer) => (
        <span className="font-medium text-slate-200">{row.totalRides || 0} rides</span>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      render: (row: Customer) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
            row.isActive
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              : 'bg-red-500/10 text-red-400 border border-red-500/20'
          }`}
        >
          {row.isActive ? <ShieldCheck className="w-3 h-3" /> : <ShieldAlert className="w-3 h-3" />}
          {row.isActive ? 'Active' : 'Suspended'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Joined',
      render: (row: Customer) => (
        <span className="text-slate-400 text-xs">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row: Customer) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setSelectedCustomer(row);
              setIsDrawerOpen(true);
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
            title="Inspect Details"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={() => setCustomerToToggle(row)}
            className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-colors ${
              row.isActive
                ? 'bg-red-500/10 hover:bg-red-500/20 text-red-400'
                : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400'
            }`}
          >
            {row.isActive ? 'Suspend' : 'Activate'}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-amber-500" />
            Customer Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Search, inspect activity, verify bookings, and manage customer accounts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <SearchBar
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Search by name, email, or phone..."
          />
        </div>
      </div>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={data || []}
        loading={isLoading}
        emptyMessage="No customer accounts found matching your query."
      />

      {/* Detail Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={customerDetail?.name || 'Customer Account Details'}
      >
        {isLoadingDetail ? (
          <div className="p-8 text-center text-slate-400">Loading full account telemetry...</div>
        ) : customerDetail ? (
          <div className="p-6 space-y-6">
            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Total Bookings
                </span>
                <p className="text-2xl font-bold text-slate-900 mt-1">
                  {customerDetail.totalRides || customerDetail.trips?.length || 0}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Account Status
                </span>
                <p className="mt-1">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      customerDetail.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-red-50 text-red-700 border border-red-200'
                    }`}
                  >
                    {customerDetail.isActive ? 'Active' : 'Suspended'}
                  </span>
                </p>
              </div>
            </div>

            {/* Contact Details */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Contact Information
              </h3>
              <div className="text-sm space-y-1.5">
                <p className="text-slate-700">
                  <span className="text-slate-500">Phone:</span> {customerDetail.phone}
                </p>
                <p className="text-slate-700">
                  <span className="text-slate-500">Email:</span> {customerDetail.email}
                </p>
                <p className="text-slate-700">
                  <span className="text-slate-500">Customer ID:</span>{' '}
                  <span className="font-mono text-xs">{customerDetail.id}</span>
                </p>
              </div>
            </div>

            {/* Bookings History */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Recent Bookings ({customerDetail.trips?.length || 0})
              </h3>
              {customerDetail.trips && customerDetail.trips.length > 0 ? (
                <div className="space-y-2">
                  {customerDetail.trips.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900 text-sm">{t.tripNo}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                            {t.serviceType}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                          {t.pickup} → {t.drop}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-amber-400 text-sm">
                          {formatCurrency(Number(t.tripAmount))}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{t.tripStatus}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No bookings recorded yet.</p>
              )}
            </div>

            {/* Refunds History */}
            {customerDetail.refunds && customerDetail.refunds.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Refunds ({customerDetail.refunds.length})
                </h3>
                <div className="space-y-2">
                  {customerDetail.refunds.map((rf) => (
                    <div
                      key={rf.id}
                      className="p-3 rounded-lg bg-red-500/5 border border-red-500/20 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">
                          Amount: {formatCurrency(Number(rf.amount))}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{rf.reason}</p>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-red-500/20 text-red-300 font-semibold">
                        {rf.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Drawer>

      {/* Confirmation Modal */}
      <ConfirmDialog
        isOpen={!!customerToToggle}
        onClose={() => setCustomerToToggle(null)}
        onConfirm={() => {
          if (customerToToggle) {
            toggleMutation.mutate({
              id: customerToToggle.id,
              isActive: !customerToToggle.isActive,
            });
          }
        }}
        title={customerToToggle?.isActive ? 'Suspend Customer Account' : 'Activate Customer Account'}
        message={
          customerToToggle?.isActive
            ? `Are you sure you want to suspend ${customerToToggle?.name}? They will be unable to log in or book rides.`
            : `Are you sure you want to activate ${customerToToggle?.name}?`
        }
        confirmLabel={customerToToggle?.isActive ? 'Suspend Account' : 'Activate'}
        variant={customerToToggle?.isActive ? 'danger' : 'info'}
      />
    </div>
  );
};

export default Customers;
