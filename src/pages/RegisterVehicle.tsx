import React, { useState } from 'react';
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

const DOC_TYPES = ['RC', 'Insurance', 'Permit', 'PUC', 'Fitness', 'Tax'] as const;

export const RegisterVehicle: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const searchParams = new URLSearchParams(location.search);
  const queryId = searchParams.get('id') || '';
  const stateVehicle = (location.state as { vehicle?: {
    id: string;
    registrationNo?: string;
    type?: string;
    brand?: string;
    color?: string;
    fuelType?: string;
    registeredDate?: string;
    engineNumber?: string;
    chassisNumber?: string;
    documents?: Record<string, DocState>;
    capacity?: number;
    model?: string;
    company?: { id: string };
    companyId?: string;
    driver?: { name?: string; phone?: string };
  } } | null)?.vehicle;
  const activeVehicleId = queryId || stateVehicle?.id || '';
  const isEdit = Boolean(activeVehicleId);
  const editVehicle = stateVehicle;
  const [previewDoc, setPreviewDoc] = useState<{ label: string; url: string } | null>(null);

  const { data: freshVehicleRes } = useQuery({
    queryKey: ['vehicle-detail', activeVehicleId],
    queryFn: () => adminApi.getVehicle(activeVehicleId),
    enabled: Boolean(activeVehicleId),
  });

  React.useEffect(() => {
    const v = freshVehicleRes?.data;
    if (!v) return;
    setForm((prev) => ({
      ...prev,
      registrationNo: v.registrationNo || prev.registrationNo,
      registeredDate: v.registeredDate || prev.registeredDate,
      engineNumber: v.engineNumber || prev.engineNumber,
      chassisNumber: v.chassisNumber || prev.chassisNumber,
      brand: v.brand || prev.brand,
      model: v.model || prev.model,
      color: v.color || prev.color,
      fuelType: v.fuelType || prev.fuelType,
      type: v.type || prev.type,
      seatingCapacity: v.capacity ? String(v.capacity) : prev.seatingCapacity,
      companyId: v.companyId || prev.companyId,
    }));
    if (v.documents) {
      setDocs((prev) => ({ ...prev, ...v.documents }));
    }
  }, [freshVehicleRes]);

  const [form, setForm] = useState({
    registrationNo: editVehicle?.registrationNo || '',
    registeredDate: editVehicle?.registeredDate || '',
    engineNumber: editVehicle?.engineNumber || '',
    chassisNumber: editVehicle?.chassisNumber || '',
    brand: editVehicle?.brand || '',
    model: editVehicle?.model || '',
    color: editVehicle?.color || '',
    fuelType: editVehicle?.fuelType || '',
    type: editVehicle?.type || 'Sedan',
    seatingCapacity: editVehicle?.capacity ? String(editVehicle.capacity) : '4',
    driverName: editVehicle?.driver?.name || '',
    driverPhone: editVehicle?.driver?.phone || '',
    companyId: editVehicle?.company?.id || editVehicle?.companyId || '',
    taxInput: '',
  });

  const [docs, setDocs] = useState<Record<string, DocState>>(
    editVehicle?.documents || {
      RC: { fileName: '', fileUrl: '', expiry: '' },
      Insurance: { fileName: '', fileUrl: '', expiry: '' },
      Permit: { fileName: '', fileUrl: '', expiry: '' },
      PUC: { fileName: '', fileUrl: '', expiry: '' },
      Fitness: { fileName: '', fileUrl: '', expiry: '' },
      Tax: { fileName: '', fileUrl: '', expiry: '' },
    }
  );

  const expiringDocs = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const alerts: { docName: string; daysLeft: number; expiry: string }[] = [];
    DOC_TYPES.forEach((docKey) => {
      if (docKey === 'RC') return;
      const expiry = docs[docKey]?.expiry;
      if (!expiry) return;
      const expDate = new Date(expiry);
      expDate.setHours(0, 0, 0, 0);
      const diffDays = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays <= 30) {
        alerts.push({ docName: docKey, daysLeft: diffDays, expiry });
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
      isEdit && activeVehicleId
        ? adminApi.updateVehicle(activeVehicleId, payload)
        : adminApi.createVehicle(payload),
    onSuccess: () => {
      toast.success(isEdit ? 'Vehicle updated successfully' : 'Vehicle registered successfully');
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      if (activeVehicleId) {
        queryClient.invalidateQueries({ queryKey: ['vehicle-detail', activeVehicleId] });
      }
      navigate('/vehicles');
    },
    onError: () => {
      toast.error(isEdit ? 'Failed to update vehicle' : 'Failed to register vehicle');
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
      if (isEdit && activeVehicleId) {
        try {
          await adminApi.updateVehicle(activeVehicleId, { documents: updatedDocs });
          queryClient.invalidateQueries({ queryKey: ['vehicles'] });
          queryClient.invalidateQueries({ queryKey: ['vehicle-detail', activeVehicleId] });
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
    if (!form.registrationNo.trim()) {
      toast.error('Please enter Registered Vehicle Number');
      return;
    }
    if (expiringDocs.length > 0) {
      const driverLabel = form.driverName.trim() || 'Unassigned Driver';
      expiringDocs.forEach((item) => {
        toast.error(
          `${driverLabel}: ${item.docName} ${
            item.daysLeft < 0 ? 'has expired' : `expires in ${item.daysLeft} day(s)`
          } (${item.expiry})`
        );
      });
    }
    saveMutation.mutate({
      registrationNo: form.registrationNo.trim().toUpperCase(),
      type: form.type,
      brand: form.brand.trim(),
      model: form.model.trim() || `${form.type}`,
      color: form.color.trim(),
      fuelType: form.fuelType,
      registeredDate: form.registeredDate,
      engineNumber: form.engineNumber.trim().toUpperCase(),
      chassisNumber: form.chassisNumber.trim().toUpperCase(),
      documents: docs,
      capacity: parseInt(form.seatingCapacity, 10) || 4,
      companyId: form.companyId || companies[0]?.id || undefined,
    });
  };

  return (
    <div className="space-y-6 w-full">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/vehicles')}
          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="page-title">{isEdit ? 'Edit Vehicle' : 'Register Vehicle'}</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {isEdit
              ? 'Update vehicle, driver, and compliance document details'
              : 'Complete vehicle, driver, and compliance document registration'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Vehicle Information */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Vehicle Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Registered Vehicle Number *</label>
              <input
                type="text"
                required
                placeholder="e.g. KA 01 AB 1234"
                value={form.registrationNo}
                onChange={(e) => setForm({ ...form, registrationNo: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Registered Date</label>
              <input
                type="date"
                value={form.registeredDate}
                onChange={(e) => setForm({ ...form, registeredDate: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Engine Number</label>
              <input
                type="text"
                placeholder="Enter engine number"
                value={form.engineNumber}
                onChange={(e) => setForm({ ...form, engineNumber: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Chassis Number</label>
              <input
                type="text"
                placeholder="Enter chassis number"
                value={form.chassisNumber}
                onChange={(e) => setForm({ ...form, chassisNumber: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Brand</label>
              <input
                type="text"
                placeholder="e.g. Toyota, Maruti Suzuki"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Model</label>
              <input
                type="text"
                placeholder="e.g. Etios, Dzire, Ertiga"
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Vehicle Color</label>
              <input
                type="text"
                placeholder="e.g. White, Silver"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="label">Fuel Type</label>
              <select
                value={form.fuelType}
                onChange={(e) => setForm({ ...form, fuelType: e.target.value })}
                className="input-field"
              >
                <option value="">Select</option>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
                <option value="Electric (EV)">Electric (EV)</option>
                <option value="CNG/Petrol">CNG/Petrol</option>
              </select>
            </div>
            <div>
              <label className="label">Vehicle Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="input-field"
              >
                <option value="Sedan">Sedan</option>
                <option value="Prime Sedan">Prime Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Prime SUV">Prime SUV</option>
                <option value="Premier">Premier</option>
              </select>
            </div>
            <div>
              <label className="label">Seating Capacity</label>
              <input
                type="number"
                min={1}
                value={form.seatingCapacity}
                onChange={(e) => setForm({ ...form, seatingCapacity: e.target.value })}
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
                      {form.driverName.trim() || 'Unassigned Driver'}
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
            {DOC_TYPES.map((docKey) => {
              const doc = docs[docKey];
              return (
                <div
                  key={docKey}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-800">{docKey}</span>
                    {doc.fileUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewDoc({ label: docKey, url: doc.fileUrl })}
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
                      {doc.fileName ? doc.fileName : `Upload ${docKey} Document`}
                    </span>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => handleFileChange(docKey, e.target.files?.[0])}
                    />
                  </label>

                  {docKey !== 'RC' && (
                    <div>
                      <label className="text-xs font-semibold text-slate-500 block mb-1">
                        Expiry Date of {docKey}
                      </label>
                      <input
                        type="date"
                        value={doc.expiry}
                        onChange={(e) =>
                          setDocs((prev) => ({
                            ...prev,
                            [docKey]: { ...prev[docKey], expiry: e.target.value },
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
            onClick={() => navigate('/vehicles')}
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
                ? 'Update Vehicle'
                : 'Register Vehicle'}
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
