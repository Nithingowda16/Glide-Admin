import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Upload, Eye, FileText, AlertTriangle } from 'lucide-react';
import { adminApi } from '../lib/api';
import { Modal } from '../components/ui/Modal';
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
  const searchParams = new URLSearchParams(location.search);
  const queryId = searchParams.get('id') || '';
  const stateDriver = (
    location.state as {
      driver?: {
        id: string;
        name?: string;
        phone?: string;
        licenseNo?: string;
        badgeNumber?: string;
        aadharNumber?: string;
        panNumber?: string;
        dob?: string;
        address?: string;
        joiningDate?: string;
        imeiNumber?: string;
        documents?: Record<string, DocState>;
        company?: { id: string };
        companyId?: string;
      };
    } | null
  )?.driver;
  const activeDriverId = queryId || stateDriver?.id || '';
  const isEdit = Boolean(activeDriverId);
  const editDriver = stateDriver;

  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string } | null>(null);

  const [form, setForm] = useState({
    name: editDriver?.name || '',
    phone: editDriver?.phone || '',
    licenseNo: editDriver?.licenseNo || '',
    badgeNumber: editDriver?.badgeNumber || '',
    aadharNumber: editDriver?.aadharNumber || '',
    panNumber: editDriver?.panNumber || '',
    dob: editDriver?.dob || '',
    address: editDriver?.address || '',
    joiningDate: editDriver?.joiningDate || '',
    imeiNumber: editDriver?.imeiNumber || '',
    companyId: editDriver?.company?.id || editDriver?.companyId || '',
  });

  const [docs, setDocs] = useState<Record<string, DocState>>(
    editDriver?.documents || {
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

  const { data: freshDriverRes } = useQuery({
    queryKey: ['driver-detail', activeDriverId],
    queryFn: () => adminApi.getDriver(activeDriverId),
    enabled: Boolean(activeDriverId),
  });

  React.useEffect(() => {
    const d = freshDriverRes?.data;
    if (!d) return;
    setForm((prev) => ({
      ...prev,
      name: d.name || prev.name,
      phone: d.phone || prev.phone,
      licenseNo: d.licenseNo || prev.licenseNo,
      badgeNumber: d.badgeNumber || prev.badgeNumber,
      aadharNumber: d.aadharNumber || prev.aadharNumber,
      panNumber: d.panNumber || prev.panNumber,
      dob: d.dob || prev.dob,
      address: d.address || prev.address,
      joiningDate: d.joiningDate || prev.joiningDate,
      imeiNumber: d.imeiNumber || prev.imeiNumber,
      companyId: d.companyId || prev.companyId,
    }));
    if (d.documents) {
      setDocs((prev) => ({ ...prev, ...d.documents }));
    }
  }, [freshDriverRes]);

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
      isEdit && activeDriverId
        ? adminApi.updateDriver(activeDriverId, payload)
        : adminApi.createDriver(payload),
    onSuccess: () => {
      toast.success(isEdit ? 'Driver updated successfully' : 'Driver registered successfully');
      queryClient.invalidateQueries({ queryKey: ['drivers'] });
      if (activeDriverId) {
        queryClient.invalidateQueries({ queryKey: ['driver-detail', activeDriverId] });
      }
      navigate('/drivers');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data
          ?.message ||
        (err as { message?: string })?.message ||
        (isEdit ? 'Failed to update driver' : 'Failed to register driver');
      toast.error(msg);
    },
  });

  const handleFileChange = (key: string, file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File must be smaller than 5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const updatedDocs = {
        ...docs,
        [key]: { ...docs[key], fileName: file.name, fileUrl: dataUrl },
      };
      setDocs(updatedDocs);
      if (isEdit && activeDriverId) {
        try {
          await adminApi.updateDriver(activeDriverId, { documents: updatedDocs });
          queryClient.invalidateQueries({ queryKey: ['drivers'] });
          queryClient.invalidateQueries({ queryKey: ['driver-detail', activeDriverId] });
          toast.success(`${key} document saved to database`);
        } catch {
          toast.error(`Failed to save ${key} document to database`);
        }
      }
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
    saveMutation.mutate({
      name: form.name.trim(),
      phone: form.phone.trim(),
      licenseNo: form.licenseNo.trim(),
      badgeNumber: form.badgeNumber.trim(),
      aadharNumber: form.aadharNumber.trim(),
      panNumber: form.panNumber.trim().toUpperCase(),
      dob: form.dob,
      address: form.address.trim(),
      joiningDate: form.joiningDate,
      imeiNumber: form.imeiNumber.trim(),
      documents: docs,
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
            <div className="md:col-span-3">
              <label className="label">Address</label>
              <input
                type="text"
                placeholder="Full residential address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="input-field"
              />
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
                      <button
                        type="button"
                        onClick={() => setPreviewDoc({ label, url: doc.fileUrl })}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                      >
                        <Eye size={14} />
                        View uploaded document
                      </button>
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
    </div>
  );
};
