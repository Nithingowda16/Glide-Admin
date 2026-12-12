import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { Modal } from '../components/ui/Modal';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDate } from '../lib/utils';
import { Company } from '../types';
import { Plus, Building2, Phone, Mail, MapPin, Check, Ban, Eye, Edit, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

export const Companies: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  // Modals & Drawers
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editCompany, setEditCompany] = useState<Company | null>(null);
  const [detailCompany, setDetailCompany] = useState<Company | null>(null);
  const [toggleTarget, setToggleTarget] = useState<Company | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    email: '',
    phone: '',
    address: '',
    portalPassword: '',
    vendorRegCertUrl: '',
    msmeCertUrl: '',
    gstCertUrl: '',
    agreementUrl: '',
  });
  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string } | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['companies', search, statusFilter, page],
    queryFn: () =>
      adminApi.getCompanies({
        search,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        page,
        limit: 10,
      }),
  });

  const companies: Company[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => adminApi.createCompany(data),
    onSuccess: () => {
      toast.success('Company added successfully');
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      setIsAddOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Company> }) =>
      adminApi.updateCompany(id, data),
    onSuccess: () => {
      toast.success('Company updated successfully');
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      setEditCompany(null);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.toggleCompany(id, isActive),
    onSuccess: () => {
      toast.success('Company status updated');
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      setToggleTarget(null);
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      email: '',
      phone: '',
      address: '',
      portalPassword: '',
      vendorRegCertUrl: '',
      msmeCertUrl: '',
      gstCertUrl: '',
      agreementUrl: '',
    });
  };

  const handleOpenEdit = (comp: Company) => {
    setEditCompany(comp);
    setFormData({
      name: comp.name,
      code: comp.code,
      email: comp.email || '',
      phone: comp.phone || '',
      address: comp.address || '',
      portalPassword: '',
      vendorRegCertUrl: comp.vendorRegCertUrl || '',
      msmeCertUrl: comp.msmeCertUrl || '',
      gstCertUrl: comp.gstCertUrl || '',
      agreementUrl: comp.agreementUrl || '',
    });
  };

  const handleDocUpload = (
    key: 'vendorRegCertUrl' | 'msmeCertUrl' | 'gstCertUrl' | 'agreementUrl',
    file?: File | null
  ) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File must be smaller than 5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, [key]: reader.result as string }));
        toast.success('Document uploaded');
      }
    };
    reader.readAsDataURL(file);
  };

  const columns: Column<Company>[] = [
    {
      key: 'name',
      header: 'Company Name',
      sortable: true,
      render: (comp) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 font-bold text-xs">
            {comp.code?.slice(0, 2) || 'CO'}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{comp.name}</p>
            <p className="text-xs text-slate-400 font-mono">{comp.code}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'contact',
      header: 'Contact Info',
      render: (comp) => (
        <div className="space-y-0.5">
          <p className="text-xs text-slate-700 flex items-center gap-1.5">
            <Mail size={12} className="text-slate-400" />
            {comp.email || '-'}
          </p>
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Phone size={12} className="text-slate-400" />
            {comp.phone || '-'}
          </p>
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      sortable: true,
      render: (comp) => <StatusBadge status={comp.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'driversCount',
      header: 'Drivers',
      sortable: true,
      render: (comp) => <span className="font-medium text-slate-800">{comp.driversCount ?? 0}</span>,
    },
    {
      key: 'tripsCount',
      header: 'Trips',
      sortable: true,
      render: (comp) => <span className="font-medium text-slate-800">{comp.tripsCount ?? 0}</span>,
    },
    {
      key: 'walletBalance',
      header: 'Wallet Balance',
      sortable: true,
      render: (comp) => (
        <span
          className={`font-semibold ${
            (comp.walletBalance ?? 0) < 5000 ? 'text-red-600' : 'text-emerald-600'
          }`}
        >
          {formatCurrency(comp.walletBalance ?? 0)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (comp) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setDetailCompany(comp)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700"
            title="View Details"
          >
            <Eye size={16} />
          </button>
          <button
            onClick={() => handleOpenEdit(comp)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-amber-600"
            title="Edit Company"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={() => setToggleTarget(comp)}
            className={`p-1.5 rounded hover:bg-slate-100 ${
              comp.isActive ? 'text-red-500 hover:text-red-600' : 'text-emerald-500 hover:text-emerald-600'
            }`}
            title={comp.isActive ? 'Deactivate' : 'Activate'}
          >
            {comp.isActive ? <Ban size={16} /> : <Check size={16} />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Companies & Vendors</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Manage transport partners, onboarding, and enterprise credentials
          </p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setIsAddOpen(true);
          }}
          className="btn-primary"
        >
          <Plus size={16} />
          Add Vendor
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by company name, code, email..."
          className="flex-1 w-full sm:w-auto"
        />
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="select-field w-full sm:w-40"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      {/* Companies Table */}
      <DataTable
        columns={columns}
        data={companies}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onRowClick={(comp) => setDetailCompany(comp)}
        emptyTitle="No companies found"
        emptyMessage="Try adjusting your search criteria or register a new transport partner."
      />

      {/* Add / Edit Company Modal */}
      <Modal
        isOpen={isAddOpen || !!editCompany}
        onClose={() => {
          setIsAddOpen(false);
          setEditCompany(null);
          resetForm();
        }}
        title={editCompany ? 'Edit Vendor' : 'Register New Vendor'}
        size="xl"
        footer={
          <>
            <button
              onClick={() => {
                setIsAddOpen(false);
                setEditCompany(null);
                resetForm();
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (editCompany) {
                  updateMutation.mutate({ id: editCompany.id, data: formData });
                } else {
                  createMutation.mutate(formData);
                }
              }}
              disabled={createMutation.isPending || updateMutation.isPending}
              className="btn-primary"
            >
              {editCompany ? 'Save Changes' : 'Register Vendor'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Company Legal Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Atharva Travels Pvt Ltd"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Company Short Code *</label>
            <input
              type="text"
              className="input-field uppercase font-mono"
              placeholder="e.g. ATHARVA"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Email Address *</label>
              <input
                type="email"
                className="input-field"
                placeholder="ops@atharvatravels.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Phone Number *</label>
              <input
                type="tel"
                className="input-field"
                placeholder="+91 98765 43210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="label">
              Vendor Portal Login Password {editCompany ? '(leave blank to keep current)' : ''}
            </label>
            <input
              type="password"
              className="input-field"
              placeholder={editCompany ? 'Enter new password to reset' : 'Set login password for Vendor Portal'}
              value={formData.portalPassword}
              onChange={(e) => setFormData({ ...formData, portalPassword: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Operational HQ / Address</label>
            <textarea
              className="input-field resize-none h-20"
              placeholder="Complete facility or office address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <label className="label mb-2">On Board Documents</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'vendorRegCertUrl' as const, label: 'Vendor Registration Certificate' },
                { key: 'msmeCertUrl' as const, label: 'MSME' },
                { key: 'gstCertUrl' as const, label: 'GST Certificate' },
                { key: 'agreementUrl' as const, label: 'Agreement' },
              ].map((doc) => {
                const uploadedUrl = formData[doc.key];
                return (
                  <div
                    key={doc.key}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{doc.label}</p>
                      <p className="text-[11px] text-slate-500">
                        {uploadedUrl ? 'Uploaded' : 'Not uploaded'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors">
                        <Upload size={13} />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*,.pdf"
                          className="hidden"
                          onChange={(e) => {
                            handleDocUpload(doc.key, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={!uploadedUrl}
                        onClick={() => uploadedUrl && setPreviewDoc({ label: doc.label, url: uploadedUrl })}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                      >
                        <Eye size={13} />
                        <span>View</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      {/* Document Preview Modal */}
      <Modal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.label || 'Document Preview'}
        size="lg"
        footer={
          <button onClick={() => setPreviewDoc(null)} className="btn-secondary">
            Close
          </button>
        }
      >
        {previewDoc && (
          <div className="space-y-3">
            {previewDoc.url.startsWith('data:application/pdf') ? (
              <iframe
                src={previewDoc.url}
                title={previewDoc.label}
                className="w-full h-[65vh] rounded-xl border border-slate-200"
              />
            ) : (
              <div className="flex justify-center bg-slate-50 rounded-xl border border-slate-200 p-3">
                <img
                  src={previewDoc.url}
                  alt={previewDoc.label}
                  className="max-h-[65vh] object-contain rounded-lg"
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Company Detail Drawer */}
      <Drawer
        isOpen={!!detailCompany}
        onClose={() => setDetailCompany(null)}
        title="Company Information"
        width="540px"
      >
        {detailCompany && (
          <div className="p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-5">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{detailCompany.name}</h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5">
                  Code: <span className="text-amber-600 font-bold">{detailCompany.code}</span>
                </p>
              </div>
              <StatusBadge status={detailCompany.isActive ? 'ACTIVE' : 'INACTIVE'} />
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-3 gap-3">
              <div className="card p-3 text-center bg-slate-50">
                <span className="text-xs text-slate-500 uppercase font-semibold">Drivers</span>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {detailCompany.driversCount ?? 0}
                </p>
              </div>
              <div className="card p-3 text-center bg-slate-50">
                <span className="text-xs text-slate-500 uppercase font-semibold">Trips</span>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {detailCompany.tripsCount ?? 0}
                </p>
              </div>
              <div className="card p-3 text-center bg-slate-50">
                <span className="text-xs text-slate-500 uppercase font-semibold">Wallet</span>
                <p className="text-lg font-bold text-emerald-600 mt-1">
                  {formatCurrency(detailCompany.walletBalance ?? 0)}
                </p>
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Partner Contact & Location
              </h4>
              <div className="space-y-2 bg-slate-50 p-4 rounded-lg border border-border">
                <div className="flex items-center gap-3 text-sm">
                  <Mail size={16} className="text-slate-400" />
                  <span className="text-slate-700">{detailCompany.email || 'N/A'}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Phone size={16} className="text-slate-400" />
                  <span className="text-slate-700">{detailCompany.phone || 'N/A'}</span>
                </div>
                <div className="flex items-start gap-3 text-sm">
                  <MapPin size={16} className="text-slate-400 mt-0.5" />
                  <span className="text-slate-700">{detailCompany.address || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Meta */}
            <div className="space-y-2 text-xs text-slate-400 border-t border-border pt-4">
              <p>Registered: {formatDate(detailCompany.createdAt)}</p>
              <p>Last Activity: {formatDate(detailCompany.updatedAt)}</p>
            </div>
          </div>
        )}
      </Drawer>

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={() => {
          if (toggleTarget) {
            toggleMutation.mutate({
              id: toggleTarget.id,
              isActive: !toggleTarget.isActive,
            });
          }
        }}
        title={toggleTarget?.isActive ? 'Deactivate Company' : 'Activate Company'}
        message={`Are you sure you want to ${
          toggleTarget?.isActive ? 'deactivate' : 'activate'
        } "${toggleTarget?.name}"? ${
          toggleTarget?.isActive
            ? 'Associated drivers and booking permissions will be temporarily paused.'
            : 'All associated fleet operators will regain access.'
        }`}
        variant={toggleTarget?.isActive ? 'danger' : 'info'}
        loading={toggleMutation.isPending}
      />
    </div>
  );
};
