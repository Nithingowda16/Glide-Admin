import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Vehicle } from '../types';
import { Plus, Car, UserCheck, Edit, Check, Ban, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { canAccessRoute } from '../lib/roles';
import toast from 'react-hot-toast';

export const Vehicles: React.FC = () => {
  const { user } = useAuth();
  const canRegisterVehicle = canAccessRoute(user?.role, '/vehicles/register');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [assignTarget, setAssignTarget] = useState<Vehicle | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [toggleTarget, setToggleTarget] = useState<Vehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteVehicle(id),
    onSuccess: () => {
      toast.success('Vehicle deleted');
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setDeleteTarget(null);
    },
    onError: () => {
      toast.error('Failed to delete vehicle');
    },
  });

  const [formData, setFormData] = useState({
    registrationNo: '',
    type: 'Sedan',
    model: '',
    capacity: 4,
    companyId: '',
  });

  const { data: companiesData } = useQuery({
    queryKey: ['companiesList'],
    queryFn: () => adminApi.getCompanies({ limit: 100 }),
  });

  const { data: driversData } = useQuery({
    queryKey: ['driversList'],
    queryFn: () => adminApi.getDrivers({ limit: 100 }),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['vehicles', search, page],
    queryFn: () =>
      adminApi.getVehicles({
        search,
        page,
        limit: 10,
      }),
  });

  const vehicles: Vehicle[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  const createMutation = useMutation({
    mutationFn: (data: typeof formData) => adminApi.createVehicle(data),
    onSuccess: () => {
      toast.success('Vehicle registered successfully');
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setIsAddOpen(false);
      resetForm();
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Vehicle> }) =>
      adminApi.updateVehicle(id, data),
    onSuccess: () => {
      toast.success('Vehicle updated');
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setEditVehicle(null);
    },
  });

  const assignDriverMutation = useMutation({
    mutationFn: ({ id, driverId }: { id: string; driverId: string }) =>
      adminApi.assignDriver(id, driverId),
    onSuccess: () => {
      toast.success('Driver assigned to vehicle');
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setAssignTarget(null);
      setSelectedDriverId('');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      adminApi.toggleVehicle(id, isActive),
    onSuccess: () => {
      toast.success('Vehicle status updated');
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      setToggleTarget(null);
    },
  });

  const resetForm = () => {
    setFormData({
      registrationNo: '',
      type: 'Sedan',
      model: '',
      capacity: 4,
      companyId: '',
    });
  };

  const handleOpenEdit = (v: Vehicle) => {
    setEditVehicle(v);
    setFormData({
      registrationNo: v.registrationNo,
      type: v.type,
      model: v.model,
      capacity: v.capacity,
      companyId: v.companyId,
    });
  };

  const columns: Column<Vehicle>[] = [
    {
      key: 'registrationNo',
      header: 'Reg Number',
      sortable: true,
      render: (v) => (
        <div className="flex items-center gap-2.5">
          <Car size={16} className="text-slate-400" />
          <span className="font-mono font-bold text-slate-900">{v.registrationNo}</span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Vehicle Type & Model',
      render: (v) => (
        <div>
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
            {v.type}
          </span>
          <span className="text-xs text-slate-500 block mt-0.5">{v.model}</span>
        </div>
      ),
    },
    {
      key: 'capacity',
      header: 'Seats',
      render: (v) => <span className="font-medium text-slate-700">{v.capacity} Seater</span>,
    },
    {
      key: 'driver',
      header: 'Assigned Driver',
      render: (v) =>
        v.driver ? (
          <span className="text-xs font-semibold text-slate-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
            {v.driver.name}
          </span>
        ) : (
          <span className="text-xs text-slate-400 italic">Unassigned</span>
        ),
    },
    {
      key: 'isActive',
      header: 'Status',
      sortable: true,
      render: (v) => <StatusBadge status={v.isActive ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (v) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => {
              setAssignTarget(v);
              setSelectedDriverId(v.driver?.id || '');
            }}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-blue-600"
            title="Assign Driver"
          >
            <UserCheck size={16} />
          </button>
          {canRegisterVehicle && (
            <button
              onClick={() => navigate(`/vehicles/register?id=${v.id}`, { state: { vehicle: v } })}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-amber-600"
              title="Edit Vehicle"
            >
              <Edit size={16} />
            </button>
          )}
          <button
            onClick={() => setToggleTarget(v)}
            className={`p-1.5 rounded hover:bg-slate-100 ${
              v.isActive ? 'text-red-500 hover:text-red-600' : 'text-emerald-500 hover:text-emerald-600'
            }`}
            title={v.isActive ? 'Deactivate' : 'Activate'}
          >
            {v.isActive ? <Ban size={16} /> : <Check size={16} />}
          </button>
          <button
            onClick={() => setDeleteTarget(v)}
            className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-red-600"
            title="Delete Vehicle"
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
          <h1 className="page-title">Fleet Vehicles</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Registered fleet inventory, seating capacities, and driver allocations
          </p>
        </div>
        {canRegisterVehicle && (
          <button
            onClick={() => navigate('/vehicles/register')}
            className="btn-primary"
          >
            <Plus size={16} />
            Register Vehicle
          </button>
        )}
      </div>

      <div className="flex items-center gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by license plate or model..."
          className="w-full sm:w-96"
        />
      </div>

      <DataTable
        columns={columns}
        data={vehicles}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        emptyTitle="No vehicles found"
        emptyMessage="Add new transport vehicles to the fleet to enable driver assignments."
      />

      {/* Add / Edit Vehicle Modal */}
      <Modal
        isOpen={isAddOpen || !!editVehicle}
        onClose={() => {
          setIsAddOpen(false);
          setEditVehicle(null);
          resetForm();
        }}
        title={editVehicle ? 'Edit Vehicle Info' : 'Register Vehicle to Fleet'}
        size="md"
        footer={
          <>
            <button
              onClick={() => {
                setIsAddOpen(false);
                setEditVehicle(null);
                resetForm();
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (editVehicle) {
                  updateMutation.mutate({ id: editVehicle.id, data: formData });
                } else {
                  createMutation.mutate(formData);
                }
              }}
              disabled={createMutation.isPending || updateMutation.isPending}
              className="btn-primary"
            >
              {editVehicle ? 'Update Vehicle' : 'Register Vehicle'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Registration / Plate No *</label>
            <input
              type="text"
              className="input-field uppercase font-mono"
              placeholder="e.g. DL-01-AB-1234"
              value={formData.registrationNo}
              onChange={(e) =>
                setFormData({ ...formData, registrationNo: e.target.value.toUpperCase() })
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Vehicle Class *</label>
              <select
                className="select-field"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="Sedan">Sedan</option>
                <option value="SUV">SUV</option>
                <option value="Hatchback">Hatchback</option>
                <option value="Van">Van</option>
                <option value="Bus">Bus</option>
              </select>
            </div>
            <div>
              <label className="label">Seating Capacity *</label>
              <input
                type="number"
                min={1}
                max={60}
                className="input-field"
                value={formData.capacity}
                onChange={(e) =>
                  setFormData({ ...formData, capacity: parseInt(e.target.value) || 4 })
                }
              />
            </div>
          </div>
          <div>
            <label className="label">Make & Model *</label>
            <input
              type="text"
              className="input-field"
              placeholder="e.g. Maruti Suzuki Dzire ZXi"
              value={formData.model}
              onChange={(e) => setFormData({ ...formData, model: e.target.value })}
            />
          </div>
          <div>
            <label className="label">Owner Partner / Company *</label>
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

      {/* Assign Driver Modal */}
      <Modal
        isOpen={!!assignTarget}
        onClose={() => setAssignTarget(null)}
        title="Assign Driver to Vehicle"
        size="sm"
        footer={
          <>
            <button onClick={() => setAssignTarget(null)} className="btn-secondary">
              Cancel
            </button>
            <button
              onClick={() => {
                if (assignTarget) {
                  assignDriverMutation.mutate({
                    id: assignTarget.id,
                    driverId: selectedDriverId,
                  });
                }
              }}
              disabled={assignDriverMutation.isPending}
              className="btn-primary"
            >
              Link
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Assigning a driver to{' '}
            <span className="font-mono font-bold text-slate-800">
              {assignTarget?.registrationNo}
            </span>
          </p>
          <div>
            <label className="label">Select Active Driver</label>
            <select
              className="select-field"
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
            >
              <option value="">Unassign / No Driver</option>
              {driversData?.data?.data?.map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.phone})
                </option>
              ))}
            </select>
          </div>
        </div>
      </Modal>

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
        title={toggleTarget?.isActive ? 'Decommission Vehicle' : 'Activate Vehicle'}
        message={`Are you sure you want to ${
          toggleTarget?.isActive ? 'deactivate' : 'activate'
        } vehicle ${toggleTarget?.registrationNo}?`}
        variant={toggleTarget?.isActive ? 'danger' : 'info'}
        loading={toggleMutation.isPending}
      />
      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Vehicle"
        message={`Permanently delete vehicle ${deleteTarget?.registrationNo}? This cannot be undone.`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleteMutation.isPending}
      />
    </div>
  );
};
