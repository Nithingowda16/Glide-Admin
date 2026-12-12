import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../lib/api';
import { DataTable, Column } from '../ui/DataTable';
import { StatusBadge } from '../ui/StatusBadge';
import { downloadCSV } from '../../lib/utils';
import { Download, AlertTriangle, CheckCircle2, Clock, FileWarning } from 'lucide-react';
import toast from 'react-hot-toast';

const DRIVER_DOCS = [
  'DL',
  'Aadhar',
  'PAN Card',
  'Address Proof',
  'Medical Certificate',
  'Police Verification',
  'Background Verification',
  'Driver Photo',
];

const VEHICLE_DOCS = ['RC', 'Insurance', 'Permit', 'PUC', 'Fitness', 'Tax'];

type DocStatus = 'EXPIRED' | 'EXPIRING_SOON' | 'VALID' | 'MISSING';

interface ExpiryRow {
  id: string;
  entityType: 'Driver' | 'Vehicle';
  entityName: string;
  documentName: string;
  fileName: string;
  expiryDate: string;
  daysLeft: number | null;
  status: DocStatus;
}

export const InductionReportsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'expiry' | 'drivers' | 'vehicles'>('expiry');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DocStatus>('ALL');
  const [entityFilter, setEntityFilter] = useState<'ALL' | 'Driver' | 'Vehicle'>('ALL');
  const [search, setSearch] = useState('');

  const { data: driversRes, isLoading: driversLoading } = useQuery({
    queryKey: ['inductionReportDrivers'],
    queryFn: () => adminApi.getDrivers({ limit: 500 }),
    refetchInterval: 10000,
  });

  const { data: vehiclesRes, isLoading: vehiclesLoading } = useQuery({
    queryKey: ['inductionReportVehicles'],
    queryFn: () => adminApi.getVehicles({ limit: 500 }),
    refetchInterval: 10000,
  });

  const drivers: any[] = driversRes?.data?.data || [];
  const vehicles: any[] = vehiclesRes?.data?.data || [];

  const driverRows = useMemo(() => {
    return drivers.map((d) => {
      const docs = d.documents || {};
      const uploadedList = DRIVER_DOCS.filter((k) => docs[k]?.fileUrl);
      const missingList = DRIVER_DOCS.filter((k) => !docs[k]?.fileUrl);
      return {
        id: d.id,
        name: d.name || '-',
        phone: d.phone || '-',
        licenseNo: d.licenseNo || '-',
        badgeNumber: d.badgeNumber || '-',
        companyName: d.companyName || '-',
        joiningDate: d.joiningDate || '-',
        isActive: Boolean(d.isActive),
        docsUploaded: `${uploadedList.length}/${DRIVER_DOCS.length}`,
        missingDocs: missingList.length > 0 ? missingList.join(', ') : 'Complete',
      };
    });
  }, [drivers]);

  const vehicleRows = useMemo(() => {
    return vehicles.map((v) => {
      const docs = v.documents || {};
      const uploadedList = VEHICLE_DOCS.filter((k) => docs[k]?.fileUrl);
      const missingList = VEHICLE_DOCS.filter((k) => !docs[k]?.fileUrl);
      return {
        id: v.id,
        registrationNo: v.registrationNo || '-',
        type: v.type || '-',
        brand: v.brand || '-',
        model: v.model || '-',
        fuelType: v.fuelType || '-',
        capacity: v.capacity || 4,
        registeredDate: v.registeredDate || '-',
        driverName: v.driver?.name || 'Unassigned',
        isActive: Boolean(v.isActive),
        docsUploaded: `${uploadedList.length}/${VEHICLE_DOCS.length}`,
        missingDocs: missingList.length > 0 ? missingList.join(', ') : 'Complete',
      };
    });
  }, [vehicles]);

  const expiryRows: ExpiryRow[] = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const list: ExpiryRow[] = [];

    const classify = (fileUrl?: string, expiry?: string): { status: DocStatus; daysLeft: number | null } => {
      if (!fileUrl && !expiry) return { status: 'MISSING', daysLeft: null };
      if (!expiry) return { status: 'VALID', daysLeft: null };
      const expDate = new Date(expiry);
      if (Number.isNaN(expDate.getTime())) return { status: 'VALID', daysLeft: null };
      expDate.setHours(0, 0, 0, 0);
      const diff = Math.ceil((expDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      if (diff < 0) return { status: 'EXPIRED', daysLeft: diff };
      if (diff <= 30) return { status: 'EXPIRING_SOON', daysLeft: diff };
      return { status: 'VALID', daysLeft: diff };
    };

    drivers.forEach((d) => {
      const docs = d.documents || {};
      DRIVER_DOCS.forEach((docName) => {
        const doc = docs[docName] || {};
        const { status, daysLeft } = classify(doc.fileUrl, doc.expiry);
        list.push({
          id: `drv-${d.id}-${docName}`,
          entityType: 'Driver',
          entityName: `${d.name || 'Driver'} (${d.phone || '-'})`,
          documentName: docName,
          fileName: doc.fileName || (doc.fileUrl ? 'Uploaded' : 'Not Uploaded'),
          expiryDate: doc.expiry || '-',
          daysLeft,
          status,
        });
      });
    });

    vehicles.forEach((v) => {
      const docs = v.documents || {};
      VEHICLE_DOCS.forEach((docName) => {
        const doc = docs[docName] || {};
        const { status, daysLeft } = classify(doc.fileUrl, doc.expiry);
        list.push({
          id: `veh-${v.id}-${docName}`,
          entityType: 'Vehicle',
          entityName: `${v.registrationNo || 'Vehicle'} (${v.model || v.type || '-'})`,
          documentName: docName,
          fileName: doc.fileName || (doc.fileUrl ? 'Uploaded' : 'Not Uploaded'),
          expiryDate: doc.expiry || '-',
          daysLeft,
          status,
        });
      });
    });

    const rank: Record<DocStatus, number> = {
      EXPIRED: 0,
      EXPIRING_SOON: 1,
      MISSING: 2,
      VALID: 3,
    };
    return list.sort((a, b) => rank[a.status] - rank[b.status]);
  }, [drivers, vehicles]);

  const counts = useMemo(() => {
    return {
      expired: expiryRows.filter((r) => r.status === 'EXPIRED').length,
      expiringSoon: expiryRows.filter((r) => r.status === 'EXPIRING_SOON').length,
      missing: expiryRows.filter((r) => r.status === 'MISSING').length,
      valid: expiryRows.filter((r) => r.status === 'VALID').length,
    };
  }, [expiryRows]);

  const filteredExpiryRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expiryRows.filter((r) => {
      const matchStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchEntity = entityFilter === 'ALL' || r.entityType === entityFilter;
      const matchSearch =
        !q ||
        r.entityName.toLowerCase().includes(q) ||
        r.documentName.toLowerCase().includes(q) ||
        r.fileName.toLowerCase().includes(q);
      return matchStatus && matchEntity && matchSearch;
    });
  }, [expiryRows, statusFilter, entityFilter, search]);

  const filteredDriverRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return driverRows.filter(
      (r) =>
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.licenseNo.toLowerCase().includes(q)
    );
  }, [driverRows, search]);

  const filteredVehicleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicleRows.filter(
      (r) =>
        !q ||
        r.registrationNo.toLowerCase().includes(q) ||
        r.brand.toLowerCase().includes(q) ||
        r.model.toLowerCase().includes(q)
    );
  }, [vehicleRows, search]);

  const handleExport = () => {
    let dataset: Record<string, unknown>[] = [];
    let fileName = 'induction-report';
    if (activeTab === 'expiry') {
      dataset = filteredExpiryRows.map((r) => ({
        Type: r.entityType,
        Entity: r.entityName,
        Document: r.documentName,
        File: r.fileName,
        ExpiryDate: r.expiryDate,
        DaysLeft: r.daysLeft ?? '',
        Status: r.status,
      }));
      fileName = 'document-expiry-alerts-report';
    } else if (activeTab === 'drivers') {
      dataset = filteredDriverRows.map((r) => ({
        Name: r.name,
        Phone: r.phone,
        DLNumber: r.licenseNo,
        BadgeNumber: r.badgeNumber,
        Vendor: r.companyName,
        JoiningDate: r.joiningDate,
        Status: r.isActive ? 'ACTIVE' : 'INACTIVE',
        DocsUploaded: r.docsUploaded,
        MissingDocs: r.missingDocs,
      }));
      fileName = 'driver-induction-report';
    } else {
      dataset = filteredVehicleRows.map((r) => ({
        RegNo: r.registrationNo,
        Type: r.type,
        Brand: r.brand,
        Model: r.model,
        FuelType: r.fuelType,
        Seats: r.capacity,
        RegisteredDate: r.registeredDate,
        AssignedDriver: r.driverName,
        Status: r.isActive ? 'ACTIVE' : 'INACTIVE',
        DocsUploaded: r.docsUploaded,
        MissingDocs: r.missingDocs,
      }));
      fileName = 'vehicle-induction-report';
    }

    if (!dataset.length) {
      toast.error('No records available to export');
      return;
    }
    downloadCSV(dataset, fileName);
    toast.success('CSV Report exported successfully');
  };

  const expiryColumns: Column<ExpiryRow>[] = [
    {
      key: 'entityType',
      header: 'Type',
      render: (r) => (
        <span
          className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
            r.entityType === 'Driver'
              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
              : 'bg-sky-50 text-sky-700 border border-sky-200'
          }`}
        >
          {r.entityType}
        </span>
      ),
    },
    { key: 'entityName', header: 'Name / Reg No', sortable: true },
    { key: 'documentName', header: 'Document', sortable: true },
    { key: 'fileName', header: 'File' },
    { key: 'expiryDate', header: 'Expiry Date', sortable: true },
    {
      key: 'daysLeft',
      header: 'Days Left',
      render: (r) => {
        if (r.daysLeft === null) return <span className="text-slate-400">-</span>;
        if (r.daysLeft < 0) {
          return <span className="font-bold text-red-600">{Math.abs(r.daysLeft)}d overdue</span>;
        }
        return (
          <span className={r.daysLeft <= 30 ? 'font-bold text-amber-600' : 'text-slate-700'}>
            {r.daysLeft}d
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => {
        const map: Record<DocStatus, { label: string; cls: string }> = {
          EXPIRED: { label: 'Expired', cls: 'bg-red-50 text-red-700 border-red-200' },
          EXPIRING_SOON: { label: 'Expiring Soon', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
          MISSING: { label: 'Missing', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
          VALID: { label: 'Valid', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        };
        const st = map[r.status];
        return (
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${st.cls}`}>
            {st.label}
          </span>
        );
      },
    },
  ];

  const driverColumns: Column<any>[] = [
    { key: 'name', header: 'Driver Name', sortable: true },
    { key: 'phone', header: 'Phone' },
    { key: 'licenseNo', header: 'DL Number' },
    { key: 'badgeNumber', header: 'Badge No' },
    { key: 'companyName', header: 'Vendor' },
    { key: 'joiningDate', header: 'Joining Date' },
    { key: 'docsUploaded', header: 'Docs Uploaded' },
    {
      key: 'isActive',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  const vehicleColumns: Column<any>[] = [
    { key: 'registrationNo', header: 'Reg No', sortable: true },
    { key: 'type', header: 'Vehicle Type' },
    { key: 'brand', header: 'Brand' },
    { key: 'model', header: 'Model' },
    { key: 'fuelType', header: 'Fuel' },
    { key: 'capacity', header: 'Seats' },
    { key: 'driverName', header: 'Assigned Driver' },
    { key: 'docsUploaded', header: 'Docs Uploaded' },
    {
      key: 'isActive',
      header: 'Status',
      render: (r) => <StatusBadge status={r.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Induction & Document Expiry Reports</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Track Driver & Vehicle induction status and expiring/missing compliance documents from Neon DB
          </p>
        </div>
        <button onClick={handleExport} className="btn-secondary">
          <Download size={16} />
          Export CSV Data
        </button>
      </div>

      {/* Summary Alert Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={() => {
            setActiveTab('expiry');
            setStatusFilter('EXPIRED');
          }}
          className="card p-4 text-left hover:border-red-300 transition flex items-center gap-3"
        >
          <AlertTriangle size={20} className="text-red-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Expired</p>
            <p className="text-xl font-bold text-red-600">{counts.expired}</p>
          </div>
        </button>
        <button
          onClick={() => {
            setActiveTab('expiry');
            setStatusFilter('EXPIRING_SOON');
          }}
          className="card p-4 text-left hover:border-amber-300 transition flex items-center gap-3"
        >
          <Clock size={20} className="text-amber-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Expiring (≤30d)</p>
            <p className="text-xl font-bold text-amber-600">{counts.expiringSoon}</p>
          </div>
        </button>
        <button
          onClick={() => {
            setActiveTab('expiry');
            setStatusFilter('MISSING');
          }}
          className="card p-4 text-left hover:border-slate-300 transition flex items-center gap-3"
        >
          <FileWarning size={20} className="text-slate-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Missing Docs</p>
            <p className="text-xl font-bold text-slate-700">{counts.missing}</p>
          </div>
        </button>
        <button
          onClick={() => {
            setActiveTab('expiry');
            setStatusFilter('VALID');
          }}
          className="card p-4 text-left hover:border-emerald-300 transition flex items-center gap-3"
        >
          <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
          <div>
            <p className="text-xs text-slate-500 font-semibold uppercase">Valid</p>
            <p className="text-xl font-bold text-emerald-600">{counts.valid}</p>
          </div>
        </button>
      </div>

      {/* Tabs & Filters */}
      <div className="card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap">
          {(
            [
              { key: 'expiry', label: 'Document Expiry Alerts (All Docs)' },
              { key: 'drivers', label: 'Driver Induction' },
              { key: 'vehicles', label: 'Vehicle Induction' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              className={`px-3 py-1.5 rounded-md text-sm font-semibold transition ${
                activeTab === t.key
                  ? 'bg-primary text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            placeholder="Search name, reg no, document..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field py-1.5 text-xs w-56"
          />
          {activeTab === 'expiry' && (
            <>
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value as any)}
                className="select-field py-1.5 text-xs w-32"
              >
                <option value="ALL">All Types</option>
                <option value="Driver">Driver</option>
                <option value="Vehicle">Vehicle</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="select-field py-1.5 text-xs w-36"
              >
                <option value="ALL">All Status</option>
                <option value="EXPIRED">Expired</option>
                <option value="EXPIRING_SOON">Expiring Soon</option>
                <option value="MISSING">Missing</option>
                <option value="VALID">Valid</option>
              </select>
            </>
          )}
        </div>
      </div>

      {activeTab === 'expiry' ? (
        <DataTable
          columns={expiryColumns}
          data={filteredExpiryRows}
          loading={driversLoading || vehiclesLoading}
          emptyTitle="No document alerts found"
          emptyMessage="Upload Driver and Vehicle documents to track expiries."
        />
      ) : activeTab === 'drivers' ? (
        <DataTable
          columns={driverColumns}
          data={filteredDriverRows}
          loading={driversLoading}
          emptyTitle="No drivers inducted yet"
          emptyMessage="Induct drivers from Driver Induction to see them here."
        />
      ) : (
        <DataTable
          columns={vehicleColumns}
          data={filteredVehicleRows}
          loading={vehiclesLoading}
          emptyTitle="No vehicles inducted yet"
          emptyMessage="Induct vehicles from Vehicle Induction to see them here."
        />
      )}
    </div>
  );
};
