import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Upload, Eye, FileText, AlertTriangle } from 'lucide-react';
import { adminApi } from '../lib/api';
import toast from 'react-hot-toast';

interface DocState {
  fileName: string;
  fileUrl: string;
  expiry: string;
}

const DRIVER_DOC_TYPES = [
  { key: 'DL', label: 'DL', hasExpiry: true },
  { key: 'Aadhar', label: 'Aadhar', hasExpiry: false },
  { key: 'PAN Card', label: 'PAN Card', hasExpiry: false },
  { key: 'Address Proof', label: 'Address Proof', hasExpiry: false },
  { key: 'Medical Certificate', label: 'Medical Certificate', hasExpiry: true },
  { key: 'Police Verification', label: 'Police Verification', hasExpiry: true },
  { key: 'Background Verification', label: 'Background Verification', hasExpiry: true },
  { key: 'Driver Photo', label: 'Driver Photo', hasExpiry: false },
] as const;

export const RegisterDriver: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const editDriver = (
    location.state as {
      driver?: {
        id: string;
        name?: string;
        phone?: string;
        licenseNo?: string;
        company?: { id: string };
        companyId?: string;
      };
    } | null
  )?.driver;
  const isEdit = Boolean(editDriver?.id);

  const storageKey = editDriver?.phone
    ? `driver_docs_${editDriver.phone.trim()}`
    : editDriver?.id
      ? `driver_docs_${editDriver.id}`
      : '';

  const savedData = useMemo(() => {
    if (!storageKey) return null;
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [storageKey]);

  const [form, setForm] = useState({
    name: editDriver?.name || '',
    phone: editDriver?.phone || '',
    licenseNo: editDriver?.licenseNo || '',
    badgeNumber: savedData?.form?.badgeNumber || '',
    aadharNumber: savedData?.form?.aadharNumber || '',
    panNumber: savedData?.form?.panNumber || '',
    dob: savedData?.form?.dob || '',
    address: savedData?.form?.address || '',
    joiningDate: savedData?.form?.joiningDate || '',
    imeiNumber: savedData?.form?.imeiNumber || '',
    companyId: editDriver?.company?.id || editDriver?.companyId || '',
  });

  const [docs, setDocs] = useState<Record<string, DocState>>(
    savedData?.docs || {
      DL: { fileName: '', fileUrl: '', expiry: '' },
      Aadhar: { fileName: '', fileUrl: '', expiry: '' },
      'PAN Card': { fileName: '', fileUrl: '', expiry: '' },
      'Address Proof': { fileName: '', fileUrl: '', expiry: '' },
      'Medical Certificate': { fileName: '', fileUrl: '', expiry: '' },
      'Police Verification': { fileName: '', fileUrl: '', expiry: '' },
      'Background Verification': { fileName: '', fileUrl: '', expiry: '' },
      'Driver Photo': { fileName: '', fileUrl: '', expiry: '' },
    }
  );

  const expiringDocs = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const alerts: { docName: string; daysLeft: number; expiry: string }[] = [];
    DRIVER_DOC_TYPES.forEach(({ key, hasExpiry }) => {
      if (!hasExpiry) return;
      const expiry = docs[key]?.expiry;
      if (!expiry) return;
      const expDate = new Date(expiry);
      expDate.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 30) {
        alerts.push({ docName: key, daysLeft: diffDays, expiry });
      }
    });
    return alerts;
  }, [docs]);

  const { data: companiesData } = useQuery({
    queryKey: ['companies'],
    queryFn: () => adminApi.getCompanies({ limit: 100 }),
  });
  const companies = companiesData?.data?.data || [];

  const saveMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      isEdit && editDriver
        ? adminApi.updateDriver(editDriver.id, payload)
        : adminApi.createDriver(payload),
    onSuccess: () => {
      toast.success(isEdit ? 'Driver updated successfully' : 'Driver registered successfully');
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      navigate('/drivers');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        (isEdit ? 'Failed to update driver' : 'Failed to register driver');
      toast.error(msg);
    },
  });

  const handleFileChange = (key: string, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setDocs((prev) => ({
        ...prev,
        [key]: { ...prev[key], fileName: file.name, fileUrl: dataUrl },
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Please enter Driver Name');
      return;
    }
    if (expiringDocs.length > 0) {
      const driverLabel = form.name.trim() || 'Driver';
      expiringDocs.forEach((item) => {
        toast.error(
          `${driverLabel}: ${item.docName} ${
            item.daysLeft < 0 ? 'has expired' : `expires in ${item.daysLeft} day(s)`
          } (${item.expiry})`
        );
      });
    }
    try {
      const key = form.phone.trim()
        ? `driver_docs_${form.phone.trim()}`
        : editDriver?.id
          ? `driver_docs_${editDriver.id}`
          : '';
      if (key) {
        localStorage.setItem(
          key,
          JSON.stringify({
            form: {
              badgeNumber: form.badgeNumber,
              aadharNumber: form.aadharNumber,
              panNumber: form.panNumber,
              dob: form.dob,
              address: form.address,
              joiningDate: form.joiningDate,
              imeiNumber: form.imeiNumber,
            },
            docs,
          })
        );
      }
    } catch {
      toast.error('Document size too large to store locally');
    }
    saveMutation.mutate({
      name: form.name.trim(),
      phone: form.phone.trim(),
      licenseNo: form.licenseNo.trim(),
      companyId: form.companyId || companies[0]?.id || undefined,
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/drivers')}
          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Driver' : 'Add Driver'}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isEdit
              ? 'Update driver profile, KYC, and compliance document details'
              : 'Complete driver profile, KYC, and compliance document registration'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Driver Details */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Driver Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Driver Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Rajesh Kumar"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Phone Number *</label>
              <input
                type="tel"
                required
                placeholder="e.g. +91 9876543210"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">DL Number *</label>
              <input
                type="text"
                required
                placeholder="e.g. KA0120200012345"
                value={form.licenseNo}
                onChange={(e) => setForm({ ...form, licenseNo: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Badge Number</label>
              <input
                type="text"
                placeholder="e.g. BDG-1042"
                value={form.badgeNumber}
                onChange={(e) => setForm({ ...form, badgeNumber: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Aadhar Number</label>
              <input
                type="text"
                placeholder="e.g. 1234 5678 9012"
                value={form.aadharNumber}
                onChange={(e) => setForm({ ...form, aadharNumber: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">PAN Number</label>
              <input
                type="text"
                placeholder="e.g. ABCDE1234F"
                value={form.panNumber}
                onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Date of Birth</label>
              <input
                type="date"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Joining Date</label>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">IMEI Number</label>
              <input
                type="text"
                placeholder="e.g. 356938035643809"
                value={form.imeiNumber}
                onChange={(e) => setForm({ ...form, imeiNumber: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Address</label>
              <input
                type="text"
                placeholder="Full residential address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Owner Partner / Company *</label>
              <select
                required
                value={form.companyId}
                onChange={(e) => setForm({ ...form, companyId: e.target.value })}
                className="input-field"
              >
                <option value="">Select Company...</option>
                {companies.map((c: { id: string; name: string; code?: string }) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.code ? `(${c.code})` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Documents Upload & Expiry */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-blue-600" />
            <h2 className="text-base font-bold text-slate-900">Documents Upload & Expiry</h2>
          </div>

          {expiringDocs.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 space-y-1.5">
              <div className="flex items-center gap-2 text-amber-800 font-semibold text-sm">
                <AlertTriangle size={16} />
                <span>Document Expiry Notification</span>
              </div>
              <ul className="text-xs text-amber-900 space-y-1 pl-6 list-disc">
                {expiringDocs.map((item) => (
                  <li key={item.docName}>
                    <span className="font-semibold">
                      {form.name.trim() || 'Driver'}
                    </span>{' '}
                    — <span className="font-semibold">{item.docName}</span>{' '}
                    {item.daysLeft < 0
                      ? `expired (${item.expiry})`
                      : item.daysLeft === 0
                        ? `expires today (${item.expiry})`
                        : `expiring in ${item.daysLeft} day(s) (${item.expiry})`}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {DRIVER_DOC_TYPES.map(({ key, label, hasExpiry }) => {
              const doc = docs[key];
              return (
                <div
                  key={key}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800">{label}</span>
                    {doc.fileUrl && (
                      <a
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        <Eye size={14} />
                        View uploaded document
                      </a>
                    )}
                  </div>

                  <label className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-dashed border-slate-300 bg-white cursor-pointer hover:bg-slate-50 text-xs font-medium text-slate-600">
                    <Upload size={14} className="text-blue-600" />
                    <span className="truncate">
                      {doc.fileName ? doc.fileName : `Upload ${label}`}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleFileChange(key, e.target.files?.[0])}
                    />
                  </label>

                  {hasExpiry && (
                    <div>
                      <label className="text-xs font-semibold text-slate-500 block mb-1">
                        Expiry Date of {label}
                      </label>
                      <input
                        type="date"
                        value={doc.expiry}
                        onChange={(e) =>
                          setDocs((prev) => ({
                            ...prev,
                            [key]: { ...prev[key], expiry: e.target.value },
                          }))
                        }
                        className="input-field"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate('/drivers')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="btn-primary"
          >
            {saveMutation.isPending
              ? isEdit
                ? 'Updating...'
                : 'Registering...'
              : isEdit
                ? 'Update Driver'
                : 'Add Driver'}
          </button>
        </div>
      </form>
    </div>
  );
};
