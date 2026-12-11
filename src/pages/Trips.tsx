import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { assignTripDriverInNeon } from '../lib/neonAdminClient';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { Modal } from '../components/ui/Modal';
import { Drawer } from '../components/ui/Drawer';
import { formatCurrency, formatDate, formatDateTime } from '../lib/utils';
import { Trip, TripStatus } from '../types';
import {
  Plus,
  Car,
  Route,
  MapPin,
  Calendar,
  Clock,
  Phone,
  User,
  Eye,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Navigation,
} from 'lucide-react';
import { RouteMap } from '../components/ui/RouteMap';
import { CreateTripModal } from '../components/trips/CreateTripModal';
import { CreateETSTripView } from '../components/trips/CreateETSTripView';
import toast from 'react-hot-toast';

export const Trips: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [serviceFilter, setServiceFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);

  // Modals & Drawers
  const [isRentACabOpen, setIsRentACabOpen] = useState(false);
  const [isCreateETSOpen, setIsCreateETSOpen] = useState(false);
  const [detailTrip, setDetailTrip] = useState<Trip | null>(null);
  const [mapTrip, setMapTrip] = useState<Trip | null>(null);
  const [assignTrip, setAssignTrip] = useState<Trip | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string>('');

  const assignDriverMutation = useMutation({
    mutationFn: ({ tripId, driverId }: { tripId: string; driverId: string }) =>
      assignTripDriverInNeon(tripId, driverId),
    onSuccess: () => {
      toast.success('Driver assigned! Only the selected driver will receive this trip.');
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['liveTrips'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setAssignTrip(null);
      setDetailTrip(null);
      setSelectedDriverId('');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to assign driver');
    },
  });

  const { data: driversData } = useQuery({
    queryKey: ['driversList'],
    queryFn: () => adminApi.getDrivers({ limit: 100 }),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['trips', search, statusFilter, serviceFilter, page],
    queryFn: () =>
      adminApi.getTrips({
        search,
        status: statusFilter !== 'ALL' ? statusFilter : undefined,
        serviceType: serviceFilter !== 'ALL' ? serviceFilter : undefined,
        page,
        limit: 10,
      }),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const trips: Trip[] = data?.data?.data || [];
  const total = data?.data?.total || 0;
  const totalPages = data?.data?.totalPages || 1;

  const columns: Column<Trip>[] = [
    {
      key: 'tripNo',
      header: 'Trip ID / Source',
      sortable: true,
      render: (t) => (
        <div>
          <span className="font-mono font-bold text-slate-900">{t.tripNo}</span>
          <span className="text-[10px] font-semibold uppercase px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 ml-2">
            {t.source}
          </span>
          <span className="text-xs text-slate-400 block mt-0.5">
            {t.companyName || t.companyId}
          </span>
        </div>
      ),
    },
    {
      key: 'serviceType',
      header: 'Service',
      render: (t) => (
        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
          {t.serviceType}
        </span>
      ),
    },
    {
      key: 'passenger',
      header: 'Passenger',
      render: (t) => (
        <div>
          <p className="font-medium text-slate-800 text-sm">{t.passengerName}</p>
          <p className="text-xs text-slate-400 font-mono">{t.passengerPhone}</p>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Route',
      render: (t) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setMapTrip(t);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold transition-colors"
        >
          <Navigation size={12} />
          <span>View Route</span>
        </button>
      ),
    },
    {
      key: 'driver',
      header: 'Driver & Vehicle',
      render: (t) =>
        t.driverName ? (
          <div>
            <p className="font-medium text-slate-800 text-xs">{t.driverName}</p>
            <p className="text-[11px] font-mono text-slate-500">{t.vehicleReg}</p>
          </div>
        ) : (
          <span className="text-xs text-slate-400 italic">Unassigned</span>
        ),
    },
    {
      key: 'tripAmount',
      header: 'Fare Amount',
      sortable: true,
      render: (t) => (
        <div>
          <span className="font-bold text-slate-900">{formatCurrency(t.tripAmount)}</span>
          <span className="text-[10px] text-slate-400 block">
            Comm: {formatCurrency(t.commissionAmount)}
          </span>
        </div>
      ),
    },
    {
      key: 'tripStatus',
      header: 'Status',
      sortable: true,
      render: (t) => <StatusBadge status={t.tripStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (t) => {
        const isDone = ['COMPLETED', 'TRIP_COMPLETED'].includes(String(t.tripStatus || '').toUpperCase());
        return (
          <div className="flex items-center gap-1">
            {!isDone && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedDriverId(t.driverId || '');
                  setAssignTrip(t);
                }}
                className="p-1.5 rounded hover:bg-amber-50 text-amber-600 hover:text-amber-700"
                title="Assign / Change Driver"
              >
                <UserCheck size={16} />
              </button>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setDetailTrip(t);
              }}
              className="p-1.5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-700"
              title="View Full Trip Drawer"
            >
              <Eye size={16} />
            </button>
          </div>
        );
      },
    },
  ];

  if (isCreateETSOpen) {
    return (
      <CreateETSTripView
        onBack={() => setIsCreateETSOpen(false)}
        onTripCreated={() => {
          queryClient.invalidateQueries({ queryKey: ['trips'] });
          setIsCreateETSOpen(false);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Booking Management</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            Manage advance bookings, fleet assignments, schedule changes, and passenger itineraries
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setIsRentACabOpen(true)}
            className="btn-primary"
          >
            <Car size={16} />
            Rent A Cab
          </button>
          <button
            onClick={() => setIsCreateETSOpen(true)}
            className="btn-primary bg-emerald-600 hover:bg-emerald-700 border-emerald-600"
          >
            <Plus size={16} />
            Create ETS Trip
          </button>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search by Trip ID, passenger, driver, pickup..."
          className="flex-1 w-full sm:w-auto"
        />
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={serviceFilter}
            onChange={(e) => {
              setServiceFilter(e.target.value);
              setPage(1);
            }}
            className="select-field w-full sm:w-36"
          >
            <option value="ALL">All Services</option>
            <option value="RAC">RAC</option>
            <option value="EMERGENCY">Emergency</option>
            <option value="OUTSTATION">Outstation</option>
            <option value="PACKAGE">Package</option>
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
            <option value="PENDING">Pending</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="EN_ROUTE">En Route</option>
            <option value="ARRIVED">Arrived</option>
            <option value="STARTED">Started</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={trips}
        loading={isLoading}
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={setPage}
        onRowClick={(t) => setDetailTrip(t)}
        emptyTitle="No trips found"
        emptyMessage="Dispatch new trips or adjust filter selections."
      />

      {/* Rent A Cab Modal */}
      <CreateTripModal
        isOpen={isRentACabOpen}
        onClose={() => setIsRentACabOpen(false)}
      />

      {/* Trip Detail Drawer */}
      <Drawer
        isOpen={!!detailTrip}
        onClose={() => setDetailTrip(null)}
        title="Trip Dossier & Status Timeline"
        width="560px"
      >
        {detailTrip && (
          <div className="p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div>
                <span className="text-xs uppercase font-semibold text-amber-600 tracking-wider">
                  {detailTrip.serviceType} Service
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                  {detailTrip.tripNo}
                </h3>
              </div>
              <StatusBadge status={detailTrip.tripStatus} />
            </div>

            {/* Financial Breakdown Card */}
            <div className="card p-4 bg-slate-50 border border-border space-y-2">
              <h4 className="text-xs font-semibold uppercase text-slate-500">
                Financial Breakdown
              </h4>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Total Fare:</span>
                <span className="font-bold text-slate-900">
                  {formatCurrency(detailTrip.tripAmount)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">
                  Platform Commission ({detailTrip.commissionRate}%):
                </span>
                <span className="font-medium text-amber-600">
                  +{formatCurrency(detailTrip.commissionAmount)}
                </span>
              </div>
              <div className="flex justify-between text-sm pt-2 border-t border-border">
                <span className="text-slate-600">Driver Payable:</span>
                <span className="font-bold text-emerald-600">
                  {formatCurrency(detailTrip.driverPayable)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-400 pt-1">
                <span>Payment Method: {detailTrip.paymentMethod}</span>
                <span>Payout Status: {detailTrip.payoutStatus}</span>
              </div>
            </div>

            {/* Passenger & Schedule */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Passenger & Schedule
              </h4>
              <div className="card p-4 border border-border space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                  <User size={16} className="text-slate-400" />
                  {detailTrip.passengerName}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <Phone size={14} className="text-slate-400" />
                  {detailTrip.passengerPhone}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Calendar size={14} className="text-slate-400" />
                  {detailTrip.scheduledDate} at {detailTrip.scheduledTime}
                </div>
              </div>
            </div>

            {/* Interactive Route Map */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Navigation size={13} className="text-blue-500" />
                Trip Route Map
              </h4>
              <RouteMap
                pickup={detailTrip.pickup}
                drop={detailTrip.drop}
                pickupLat={detailTrip.pickupLat}
                pickupLng={detailTrip.pickupLng}
                dropLat={detailTrip.dropLat}
                dropLng={detailTrip.dropLng}
                driverLat={detailTrip.driverLat}
                driverLng={detailTrip.driverLng}
                driverIsOnline={detailTrip.driverIsOnline}
                serviceType={detailTrip.serviceType}
                notes={detailTrip.notes}
                statusTimeline={detailTrip.statusTimeline}
                height="220px"
              />
            </div>

            {/* Route Map points */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Route Trajectory
              </h4>
              <div className="bg-slate-50 p-4 rounded-lg border border-border space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 mt-1 flex-shrink-0" />
                  <div>
                    <span className="text-xs text-slate-400 uppercase font-semibold">
                      Pickup Point
                    </span>
                    <p className="text-slate-800 font-medium">{detailTrip.pickup}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-3 h-3 rounded-full bg-red-500 mt-1 flex-shrink-0" />
                  <div>
                    <span className="text-xs text-slate-400 uppercase font-semibold">
                      Drop Destination
                    </span>
                    <p className="text-slate-800 font-medium">{detailTrip.drop}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Driver & Partner details */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Assigned Allocation
              </h4>
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-lg border border-border">
                <div>
                  <span className="text-slate-400">Partner:</span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {detailTrip.companyName || 'N/A'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Driver:</span>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {detailTrip.driverName || 'Unassigned'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Vehicle:</span>
                  <p className="font-semibold font-mono text-slate-800 mt-0.5">
                    {detailTrip.vehicleReg || 'Unassigned'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Source:</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{detailTrip.source}</p>
                </div>
              </div>
            </div>

            {detailTrip.notes && (
              <div className="text-xs text-slate-500 bg-amber-50/50 p-3 rounded border border-amber-100">
                <span className="font-semibold text-amber-800 block mb-0.5">
                  Special Notes:
                </span>
                {detailTrip.notes}
              </div>
            )}
          </div>
        )}
      </Drawer>
      {/* View Route Google Maps Modal */}
      <Modal
        isOpen={!!mapTrip}
        onClose={() => setMapTrip(null)}
        title={mapTrip ? `Route Map — ${mapTrip.tripNo}` : 'Route Map'}
        size="lg"
      >
        {mapTrip && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                {mapTrip.scheduledDate} at {mapTrip.scheduledTime}
              </span>
              <a
                href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
                  mapTrip.pickupLat != null && mapTrip.pickupLng != null
                    ? `${mapTrip.pickupLat},${mapTrip.pickupLng}`
                    : mapTrip.pickup
                )}&destination=${encodeURIComponent(
                  mapTrip.dropLat != null && mapTrip.dropLng != null
                    ? `${mapTrip.dropLat},${mapTrip.dropLng}`
                    : mapTrip.drop || mapTrip.pickup
                )}&travelmode=driving`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold"
              >
                <Navigation size={12} />
                <span>Open in Google Maps</span>
              </a>
            </div>
            <RouteMap
              pickup={mapTrip.pickup}
              drop={mapTrip.drop}
              pickupLat={mapTrip.pickupLat}
              pickupLng={mapTrip.pickupLng}
              dropLat={mapTrip.dropLat}
              dropLng={mapTrip.dropLng}
              driverLat={mapTrip.driverLat}
              driverLng={mapTrip.driverLng}
              driverIsOnline={mapTrip.driverIsOnline}
              serviceType={mapTrip.serviceType}
              notes={mapTrip.notes}
              statusTimeline={mapTrip.statusTimeline}
              height="360px"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                <p className="font-bold text-emerald-800">Pickup Location</p>
                <p className="text-slate-800 font-medium">{mapTrip.pickup}</p>
              </div>
              <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1">
                <p className="font-bold text-rose-800">Drop Location</p>
                <p className="text-slate-800 font-medium">{mapTrip.drop || 'As Directed'}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>
      {/* Assign / Change Driver Modal */}
      <Modal
        isOpen={!!assignTrip}
        onClose={() => {
          setAssignTrip(null);
          setSelectedDriverId('');
        }}
        title={assignTrip ? `Assign / Change Driver — ${assignTrip.tripNo}` : 'Assign Driver'}
      >
        {assignTrip && (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Select a driver below. Once assigned, this trip will be dispatched exclusively to the selected driver in their Driver App.
            </p>
            <div>
              <label className="label">Select Driver</label>
              <select
                className="select-field"
                value={selectedDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
              >
                <option value="">-- Choose a Driver --</option>
                {(driversData?.data?.data || []).map((d: any) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.phone || 'No Phone'}) {d.vehicleReg ? `• ${d.vehicleReg}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setAssignTrip(null);
                  setSelectedDriverId('');
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedDriverId || assignDriverMutation.isPending}
                onClick={() =>
                  assignDriverMutation.mutate({
                    tripId: assignTrip.id,
                    driverId: selectedDriverId,
                  })
                }
                className="btn-primary disabled:opacity-50"
              >
                {assignDriverMutation.isPending ? 'Assigning...' : 'Assign Driver'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
