import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { Modal } from '../components/ui/Modal';
import { Drawer } from '../components/ui/Drawer';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { formatCurrency, formatDate } from '../lib/utils';
import { Driver } from '../types';
import { Users, Phone, Award, Car, Check, Ban, Eye, Edit, Trash2, FileText, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { canAccessRoute } from '../lib/roles';
import toast from 'react-hot-toast';

export const Drivers: React.FC = () => {
  const { user } = useAuth();
  const canRegisterDriver = canAccessRoute(user?.role, '/drivers/register');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [companyFilter, setCompanyFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editDriver, setEditDriver] = useState<Driver | null>(null);
  const [detailDriver, setDetailDriver] = useState<any | null>(null);
  const [logsOpen, setLogsOpen] = useState(false);
  const [logsFilterDriverId, setLogsFilterDriverId] = useState<string | undefined>(undefined);
  const [logsSearch, setLogsSearch] = useState('');
  const [toggleTarget, setToggleTarget] = useState<Driver | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Driver | null>(null);

  const { data: logsData, isLoading: logsLoading } = useQuery({
    queryKey: ['driverLogs', logsOpen, logsFilterDriverId],
    queryFn: () => adminApi.getDriverLogs(logsFilterDriverId),
    enabled: logsOpen,
  });
  const driverLogs: any[] = logsData?.data || [];

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    licenseNo: '',
    companyId: '',
  });

  const { data: companiesData } = useQuery({
    queryKey: ['companiesList'],
    queryFn: () => adminApi.getCompanies({ limit: 100 }),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['drivers', search, statusFilter, companyFilter, page],
    queryFn: () =>
      adminApi.getDrivers({
        search,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        companyId: companyFilter !== 'ALL' ? companyFilter : undefined,
        page,
        limit: 10,
      }),
  });

  const allDrivers: Driver[] = data?.data?.data || [];
  const filteredDrivers = allDrivers.filter((d) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      d.name?.toLowerCase().includes(q) ||
      d.phone?.toLowerCase().includes(q) ||
      d.licenseNo?.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && d.isActive) ||
      (statusFilter === 'INACTIVE' && !d.isActive);
    const matchesCompany =
      companyFilter === 'ALL' || d.companyId === companyFilter;
    return matchesSearch && matchesStatus && matchesCompany;
  });
  const total = filteredDrivers.length;
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const drivers = filteredDrivers.slice((page - 1) * pageSize, page * pageSize);

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => adminApi.createDriver(data),
    onSuccess: () => {
      toast.success('Driver registered successfully');
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      setIsAddOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Driver> }) =>
      adminApi.updateDriver(id, data),
    onSuccess: () => {
      toast.success('Driver record updated');
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      setEditDriver(null);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.toggleDriver(id, isActive),
    onSuccess: () => {
      toast.success('Driver status updated');
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      setToggleTarget(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteDriver(id),
    onSuccess: () => {
      toast.success('Driver deleted');
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      setDeleteTarget(null);
    },
    onError: (err: unknown) => {
      const msg = (err as { message?: string })?.message || 'Failed to delete driver';
      toast.error(msg);
    },
  });

  const resetForm = () => {
    setFormData({ name: '', phone: '', licenseNo: '', companyId: '' });
  };

  const handleOpenEdit = (driver: Driver) => {
    setEditDriver(driver);
    setFormData({
      name: driver.name,
      phone: driver.phone,
      licenseNo: driver.licenseNo,
      companyId: driver.companyId,
    });
  };

  const columns: Column<Driver>[] = [
    {
      key: 'name',
      header: 'Driver Name',
      sortable: true,
      render: (driver) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-900 text-amber-400 font-bold text-xs flex items-center justify-center">
            {driver.name.slice(0, 1)}
          </div>
          <div>
            <p className="font-semibold text-slate-900">{driver.name}</p>
            <p className="text-xs text-slate-400 font-mono">{driver.phone}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'licenseNo',
      header: 'License No',
      render: (driver) => (
        <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700">
          {driver.licenseNo}
        </span>
      ),
    },
    {
      key: 'vehicle',
      header: 'Active Vehicle',
      render: (driver) =>
        driver.vehicle ? (
          <div className="text-xs">
            <span className="font-mono font-semibold text-slate-800">
              {driver.vehicle.registrationNo}
            </span>
            <span className="text-slate-400 block">{driver.vehicle.model}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400 italic">Unassigned</span>
        ),
    },
    {
      key: 'isActive',
      header: 'Status',
      sortable: true,
      render: (driver) => <StatusBadge status={driver.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'tripsCompleted',
      header: 'Trips',
      sortable: true,
      render: (driver) => (
        <span className="font-medium text-slate-800">{driver.tripsCompleted ?? 0}</span>
      ),
    },
    {
      key: 'earnings',
      header: 'Total Earnings',
      sortable: true,
      render: (driver) => (
        <span className="font-semibold text-emerald-600">
          {formatCurrency(driver.earnings ?? 0)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (driver) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => setDetailDriver(driver)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700"
            title="View Details"
          >
            <Eye size={16} />
          </button>
          {canRegisterDriver && (
            <button
              onClick={() => navigate(`/drivers/register?id=${driver.id}`, { state: { driver } })}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-amber-600"
              title="Edit Driver"
            >
              <Edit size={16} />
            </button>
          )}
          <button
            onClick={() => setToggleTarget(driver)}
            className={`p-1.5 rounded hover:bg-slate-100 ${
              driver.isActive ? 'text-red-500 hover:text-red-600' : 'text-emerald-500 hover:text-emerald-600'
            }`}
            title={driver.isActive ? 'Deactivate' : 'Activate'}
          >
            {driver.isActive ? <Ban size={16} /> : <Check size={16} />}
          </button>
          <button
            onClick={() => setDeleteTarget(driver)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-red-600"
            title="Delete Driver"
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Drivers Registry</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Verified platform drivers, licenses, assignments, and lifetime payouts
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setLogsFilterDriverId(undefined);
              setLogsOpen(true);
            }}
            className="btn-secondary flex items-center gap-1.5"
          >
            <FileText size={16} />
            Driver Logs
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by name, phone, license..."
          className="flex-1 w-full sm:w-auto"
        />
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={companyFilter}
            onChange={(e) => {
              setCompanyFilter(e.target.value);
              setPage(1);
            }}
            className="select-field w-full sm:w-44"
          >
            <option value="ALL">All Companies</option>
            {companiesData?.data?.data?.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="select-field w-full sm:w-36"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={drivers}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onRowClick={(d) => setDetailDriver(d)}
        emptyTitle="No drivers found"
        emptyMessage="Try adjusting filters or onboarding a new driver."
      />

      {/* Add / Edit Driver Modal */}
      <Modal
        isOpen={isAddOpen || !!editDriver}
        onClose={() => {
          setIsAddOpen(false);
          setEditDriver(null);
          resetForm();
        }}
        title={editDriver ? 'Edit Driver Information' : 'Onboard Driver'}
        size="md"
        footer={
          <>
            <button
              onClick={() => {
                setIsAddOpen(false);
                setEditDriver(null);
                resetForm();
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (editDriver) {
                  updateMutation.mutate({ id: editDriver.id, data: formData });
                } else {
                  createMutation.mutate(formData);
                }
              }}
              disabled={createMutation.isPending || updateMutation.isPending}
              className="btn-primary"
            >
              {editDriver ? 'Update Driver' : 'Complete Onboarding'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Full Name *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Ramesh Chandra"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Contact Phone *</label>
            <input
              type="tel"
              className="input-field"
              placeholder="+91 98765 00000"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Driver Driving License Number *</label>
            <input
              type="text"
              className="input-field uppercase font-mono"
              placeholder="e.g. DL-042021008821"
              value={formData.licenseNo}
              onChange={(e) => setFormData({ ...formData, licenseNo: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Assigned Transport Partner / Company *</label>
            <select
              className="select-field"
              value={formData.companyId}
              onChange={(e) => setFormData({ ...formData, companyId: e.target.value })}
            >
              <option value="">Select Company...</option>
              {companiesData?.data?.data?.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

      {/* Driver Detail Drawer */}
      <Drawer
        isOpen={!!detailDriver}
        onClose={() => setDetailDriver(null)}
        title="Driver Profile & History"
        width="540px"
      >
        {detailDriver && (
          <div className="p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-5">
              <div className="flex items-center gap-3">
                {detailDriver.documents?.['Driver Photo']?.fileUrl ? (
                  <img
                    src={detailDriver.documents['Driver Photo'].fileUrl}
                    alt={detailDriver.name}
                    className="w-12 h-12 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-slate-900 text-amber-400 font-bold text-lg flex items-center justify-center">
                    {detailDriver.name.slice(0, 1)}
                  </div>
                )}
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{detailDriver.name}</h3>
                  <p className="text-xs text-slate-500 font-mono">{detailDriver.phone}</p>
                </div>
              </div>
              <StatusBadge status={detailDriver.isActive ? 'ACTIVE' : 'INACTIVE'} />
            </div>

            {/* Performance Stats */}
            <div className="grid grid-cols-2 gap-3">
              <div className="card p-3 bg-slate-50">
                <span className="text-xs text-slate-500 uppercase font-semibold">Completed Trips</span>
                <p className="text-xl font-bold text-slate-900 mt-1">
                  {detailDriver.tripsCompleted ?? 0}
                </p>
              </div>
              <div className="card p-3 bg-slate-50">
                <span className="text-xs text-slate-500 uppercase font-semibold">Lifetime Earnings</span>
                <p className="text-xl font-bold text-emerald-600 mt-1">
                  {formatCurrency(detailDriver.earnings ?? 0)}
                </p>
              </div>
            </div>

            {/* License & Vehicle Assignment */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Vehicle & Credentials
              </h4>
              <div className="bg-slate-50 p-4 rounded-lg border border-border space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">License Number:</span>
                  <span className="font-mono font-medium text-slate-800">{detailDriver.licenseNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Transport Partner:</span>
                  <span className="font-medium text-slate-800">
                    {detailDriver.companyName || detailDriver.companyId}
                  </span>
                </div>
                {detailDriver.vehicle && (
                  <>
                    <div className="flex justify-between pt-2 border-t border-border">
                      <span className="text-slate-500">Assigned Car:</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {detailDriver.vehicle.registrationNo}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Model:</span>
                      <span className="text-slate-800">{detailDriver.vehicle.model}</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Personal & KYC Details */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Personal & KYC Details
              </h4>
              <div className="bg-slate-50 p-4 rounded-lg border border-border space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Badge Number:</span>
                  <span className="font-mono font-medium text-slate-800">
                    {detailDriver.badgeNumber || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Aadhar Number:</span>
                  <span className="font-mono font-medium text-slate-800">
                    {detailDriver.aadharNumber || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PAN Number:</span>
                  <span className="font-mono font-medium text-slate-800">
                    {detailDriver.panNumber || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date of Birth:</span>
                  <span className="font-medium text-slate-800">{detailDriver.dob || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Gender:</span>
                  <span className="font-medium text-slate-800">{detailDriver.gender || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Blood Group:</span>
                  <span className="font-medium text-slate-800">
                    {detailDriver.bloodGroup || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Joining Date:</span>
                  <span className="font-medium text-slate-800">
                    {detailDriver.joiningDate || '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Emergency Contact:</span>
                  <span className="font-mono font-medium text-slate-800">
                    {detailDriver.emergencyContact || '-'}
                  </span>
                </div>
                <div className="flex justify-between gap-4 pt-1 border-t border-slate-200/70">
                  <span className="text-slate-500 shrink-0">Address:</span>
                  <span className="font-medium text-slate-800 text-right">
                    {detailDriver.address || '-'}
                  </span>
                </div>
              </div>
            </div>

            {/* First-Time Verification & Vehicle Photos */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-600" />
                  Verification & Photos
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setLogsFilterDriverId(detailDriver.id);
                    setLogsOpen(true);
                  }}
                  className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <FileText size={13} />
                  View Driver Logs
                </button>
              </div>
              {detailDriver.facePhotoUrl ||
              detailDriver.carNumberPlateUrl ||
              detailDriver.carRightSideUrl ||
              detailDriver.carLeftSideUrl ? (
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { label: 'Driver Selfie', url: detailDriver.facePhotoUrl },
                    { label: 'Number Plate', url: detailDriver.carNumberPlateUrl },
                    { label: 'Car Right Side', url: detailDriver.carRightSideUrl },
                    { label: 'Car Left Side', url: detailDriver.carLeftSideUrl },
                  ].map((item) =>
                    item.url ? (
                      <a
                        key={item.label}
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block bg-slate-50 rounded-lg border border-border p-2 space-y-1 hover:border-blue-400 transition-colors"
                      >
                        <p className="text-[11px] font-semibold text-slate-600">
                          {item.label}
                        </p>
                        <img
                          src={item.url}
                          alt={item.label}
                          className="w-full h-24 object-cover rounded"
                        />
                      </a>
                    ) : null
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic bg-slate-50 p-3 rounded-lg border border-border">
                  No first-time verification photos uploaded yet.
                </p>
              )}
              {detailDriver.lastFaceVerifiedAt && (
                <p className="text-xs text-emerald-700 font-medium">
                  Last Face Verified: {formatDate(detailDriver.lastFaceVerifiedAt)}
                </p>
              )}
            </div>

            {/* Compliance Documents from Neon DB */}
            {detailDriver.documents && Object.values(detailDriver.documents).some((d: any) => d?.fileUrl) && (
              <div className="space-y-2 border-t border-border pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Compliance Documents
                </h4>
                <div className="space-y-2">
                  {Object.entries(detailDriver.documents)
                    .filter(([, doc]: [string, any]) => doc?.fileUrl)
                    .map(([docName, doc]: [string, any]) => (
                      <div
                        key={docName}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 truncate">{docName}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {doc.fileName || 'Uploaded'}
                            {doc.expiry ? ` • Exp: ${doc.expiry}` : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc({ label: docName, url: doc.fileUrl })}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 shrink-0"
                        >
                          <Eye size={12} />
                          View
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs text-slate-400 border-t border-border pt-4">
              <p>Onboarded: {formatDate(detailDriver.createdAt)}</p>
              <p>Last Sync: {formatDate(detailDriver.updatedAt)}</p>
            </div>
          </div>
        )}
      </Drawer>

      <Modal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.label || 'Document Preview'}
        size="xl"
        footer={
          <button type="button" onClick={() => setPreviewDoc(null)} className="btn-secondary">
            Close
          </button>
        }
      >
        {previewDoc && (
          previewDoc.url.startsWith('data:application/pdf') ? (
            <iframe
              src={previewDoc.url}
              title={previewDoc.label}
              className="w-full h-[70vh] rounded-xl border border-slate-200"
            />
          ) : (
            <div className="flex justify-center bg-slate-50 rounded-xl border border-slate-200 p-3">
              <img
                src={previewDoc.url}
                alt={previewDoc.label}
                className="max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          )
        )}
      </Modal>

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
        title={toggleTarget?.isActive ? 'Deactivate Driver' : 'Activate Driver'}
        message={`Are you sure you want to ${
          toggleTarget?.isActive ? 'deactivate' : 'activate'
        } ${toggleTarget?.name}?`}
        variant={toggleTarget?.isActive ? 'danger' : 'info'}
        loading={toggleMutation.isPending}
      />

      <Modal
        isOpen={logsOpen}
        onClose={() => setLogsOpen(false)}
        title={logsFilterDriverId ? 'Driver Activity & Verification Logs' : 'All Driver Logs'}
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <SearchBar
              value={logsSearch}
              onChange={setLogsSearch}
              placeholder="Search by driver name, phone, or vehicle no..."
              className="flex-1"
            />
            {logsFilterDriverId && (
              <button
                type="button"
                onClick={() => setLogsFilterDriverId(undefined)}
                className="btn-secondary text-xs"
              >
                Show All Drivers
              </button>
            )}
          </div>

          {logsLoading ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading driver logs...</p>
          ) : (
            <div className="max-h-[65vh] overflow-y-auto space-y-3 pr-1">
              {driverLogs
                .filter((log) => {
                  const q = logsSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    String(log.driverName || '').toLowerCase().includes(q) ||
                    String(log.driverPhone || '').toLowerCase().includes(q) ||
                    String(log.vehicleRegNo || '').toLowerCase().includes(q) ||
                    String(log.eventType || '').toLowerCase().includes(q)
                  );
                })
                .map((log) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-xl border border-border bg-slate-50/70 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">
                          {log.driverName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Phone: <span className="font-mono text-slate-700">{log.driverPhone || 'N/A'}</span>
                          {' • '}
                          Vehicle: <span className="font-mono font-semibold text-slate-800">{log.vehicleRegNo || 'Unassigned'}</span>
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-100 text-blue-800">
                          {String(log.eventType || '').replace(/_/g, ' ')}
                        </span>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {log.createdAt ? formatDate(log.createdAt) : ''}
                        </p>
                      </div>
                    </div>

                    {log.details && (
                      <p className="text-xs text-slate-600">{log.details}</p>
                    )}

                    {(log.facePhotoUrl ||
                      log.carNumberPlateUrl ||
                      log.carRightSideUrl ||
                      log.carLeftSideUrl) && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        {[
                          { label: 'Driver Selfie', url: log.facePhotoUrl },
                          { label: 'Number Plate', url: log.carNumberPlateUrl },
                          { label: 'Right Side', url: log.carRightSideUrl },
                          { label: 'Left Side', url: log.carLeftSideUrl },
                        ].map((img) =>
                          img.url ? (
                            <a
                              key={img.label}
                              href={img.url}
                              target="_blank"
                              rel="noreferrer"
                              className="block bg-white rounded-lg border border-border p-1.5 hover:border-blue-400"
                            >
                              <p className="text-[10px] font-semibold text-slate-600 mb-1">
                                {img.label}
                              </p>
                              <img
                                src={img.url}
                                alt={img.label}
                                className="w-full h-20 object-cover rounded"
                              />
                            </a>
                          ) : null
                        )}
                      </div>
                    )}
                  </div>
                ))}
              {driverLogs.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-8">
                  No driver logs recorded yet. Logs appear automatically when drivers log in or complete verification.
                </p>
              )}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteMutation.mutate(deleteTarget.id);
          }
        }}
        title="Delete Driver"
        message={`Are you sure you want to permanently delete ${deleteTarget?.name}?`}
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  );
};
