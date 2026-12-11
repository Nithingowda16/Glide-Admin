import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../lib/api';
import { getOnlineDriversFromNeon, assignTripDriverInNeon } from '../lib/neonAdminClient';
import { DataTable, Column } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchBar } from '../components/ui/SearchBar';
import { Drawer } from '../components/ui/Drawer';
import { formatCurrency } from '../lib/utils';
import { Trip } from '../types';
import {
  Radio,
  MapPin,
  Clock,
  Phone,
  User,
  Eye,
  Car,
  Navigation,
  RefreshCw,
  Activity,
} from 'lucide-react';
import { RouteMap } from '../components/ui/RouteMap';
import toast from 'react-hot-toast';

export const LiveTrips: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [reassignDriverId, setReassignDriverId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['liveTrips', search],
    queryFn: () => adminApi.getTrips({ search, limit: 100 }),
    refetchInterval: 5000,
    refetchIntervalInBackground: true,
  });

  const { data: onlineDrivers = [] } = useQuery({
    queryKey: ['liveOnlineDrivers'],
    queryFn: () => getOnlineDriversFromNeon(),
    refetchInterval: 5000,
  });

  const { data: allDriversRes } = useQuery({
    queryKey: ['liveAllDrivers'],
    queryFn: () => adminApi.getDrivers({ limit: 100 }),
  });
  const allDriversList: any[] = allDriversRes?.data?.data || [];

  const allTrips: Trip[] = data?.data?.data || [];

  // Filter only active / live / ongoing trips - including trips just pushed by vendor
  const liveTrips = allTrips.filter(
    (t) =>
      t.tripStatus === 'ACCEPTED' ||
      t.tripStatus === 'EN_ROUTE' ||
      t.tripStatus === 'ARRIVED' ||
      t.tripStatus === 'STARTED' ||
      t.tripStatus === 'SEARCHING_DRIVER' ||
      t.tripStatus === 'PENDING'
  );

  const displayTrips = liveTrips;

  const columns: Column<Trip>[] = [
    {
      key: 'tripNo',
      header: 'Trip ID',
      render: (t) => (
        <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200">
          {t.tripNo || t.id.slice(0, 8)}
        </span>
      ),
    },
    {
      key: 'passengerName',
      header: 'Passenger',
      render: (t) => (
        <div>
          <p className="font-semibold text-slate-900 text-sm">{t.passengerName || 'Walk-in Guest'}</p>
          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
            <Phone size={12} className="text-slate-400" />
            {t.passengerPhone || '—'}
          </p>
        </div>
      ),
    },
    {
      key: 'route',
      header: 'Route & Destinations',
      render: (t) => (
        <div className="max-w-xs space-y-1">
          <div className="flex items-center gap-1.5 text-xs text-slate-700 truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
            <span className="truncate">{t.pickup || 'Pickup location'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-700 truncate">
            <span className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
            <span className="truncate">{t.drop || 'Drop destination'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'driver',
      header: 'Driver & Vehicle',
      render: (t) => (
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-900">
            <User size={13} className="text-blue-500" />
            <span>{t.driverName || 'Assigned Driver'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
            <Car size={13} className="text-slate-400" />
            <span>{t.vehicleReg || 'Fleet Cab'}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Live Status',
      render: (t) => (
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <StatusBadge status={t.tripStatus || 'IN_PROGRESS'} />
        </div>
      ),
    },
    {
      key: 'tripAmount',
      header: 'Fare',
      render: (t) => (
        <span className="font-semibold text-slate-900 text-sm">
          {formatCurrency(Number(t.tripAmount) || 0)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (t) => (
        <button
          onClick={() => setSelectedTrip(t)}
          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 hover:text-blue-700 transition-colors flex items-center gap-1 text-xs font-semibold"
          title="Inspect Live Trip"
        >
          <Eye size={15} />
          <span>Track</span>
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/70 text-blue-600 flex items-center justify-center shadow-xs">
            <Radio size={24} className="animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">Live Trips Radar</h1>
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                LIVE SYNC
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Real-time trip tracking, active fleet dispatches, and emergency monitoring
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              refetch();
              toast.success('Live radar refreshed');
            }}
            disabled={isFetching}
            className="btn-secondary flex items-center gap-2 text-xs py-2 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            <span>{isFetching ? 'Updating...' : 'Refresh Radar'}</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <Activity size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active On-Road</p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">
              {liveTrips.length} Trips
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Navigation size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Recorded Trips</p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">
              {allTrips.length}
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Fleet Status</p>
            <p className="text-xl font-extrabold text-slate-900 mt-0.5">
              {liveTrips.length > 0 ? 'Live In Transit' : 'Idle'}
            </p>
          </div>
        </div>
      </div>

      {/* Live Interactive Map View */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Navigation size={14} className="text-blue-600" />
            Live Fleet & Trip Map
          </p>
          <span className="text-xs text-slate-500">
            {displayTrips.length} active {displayTrips.length === 1 ? 'trip' : 'trips'}
          </span>
        </div>
        <div className="relative">
          <RouteMap
            pickup=""
            drop=""
            activeTrips={displayTrips}
            onlineDrivers={onlineDrivers}
            hideEndpointMarkers={displayTrips.length === 0}
            height="540px"
            showStats={displayTrips.length > 0}
          />
          <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs text-xs font-semibold text-slate-700">
            {displayTrips.length} active {displayTrips.length === 1 ? 'trip' : 'trips'} · {onlineDrivers.length} online {onlineDrivers.length === 1 ? 'driver' : 'drivers'}
          </div>
        </div>
      </div>

      {/* Search and Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search by passenger, driver, vehicle plate, or trip ID..."
            className="w-full sm:w-80"
          />
          <span className="text-xs text-slate-500 font-medium">
            Showing active real-time trips
          </span>
        </div>

        <DataTable
          columns={columns}
          data={displayTrips}
          loading={isLoading}
          emptyMessage="No active trips in progress right now."
        />
      </div>

      {/* Trip Live Drawer */}
      <Drawer
        isOpen={!!selectedTrip}
        onClose={() => setSelectedTrip(null)}
        title={`Live Trip Details #${selectedTrip?.tripNo || selectedTrip?.id.slice(0, 8)}`}
      >
        {selectedTrip && (
          <div className="space-y-5 text-sm">
            <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900 uppercase">Live Trip Status</span>
                <StatusBadge status={selectedTrip.tripStatus || 'IN_PROGRESS'} />
              </div>
              <p className="text-xs text-blue-700 leading-relaxed">
                Driver is currently in transit with real-time GPS telemetry active.
              </p>
            </div>

            {/* Live Interactive Route Map */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Navigation size={13} className="text-blue-500" />
                Live Routing & Telemetry
              </h4>
              <RouteMap
                pickup={selectedTrip.pickup}
                drop={selectedTrip.drop}
                pickupLat={selectedTrip.pickupLat}
                pickupLng={selectedTrip.pickupLng}
                dropLat={selectedTrip.dropLat}
                dropLng={selectedTrip.dropLng}
                driverLat={selectedTrip.driverLat}
                driverLng={selectedTrip.driverLng}
                driverIsOnline={selectedTrip.driverIsOnline}
                serviceType={selectedTrip.serviceType}
                notes={selectedTrip.notes}
                statusTimeline={selectedTrip.statusTimeline}
                height="220px"
              />
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Itinerary Route</h4>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin size={15} className="text-emerald-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900 block">Pickup</span>
                    <span className="text-slate-600">{selectedTrip.pickup || 'Bangalore City'}</span>
                  </div>
                </div>
                <div className="border-l-2 border-dashed border-slate-300 ml-2 h-4 my-1"></div>
                <div className="flex items-start gap-2">
                  <MapPin size={15} className="text-rose-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900 block">Destination</span>
                    <span className="text-slate-600">{selectedTrip.drop || 'Kempegowda Int. Airport'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Driver & Cab</h4>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Driver Name:</span>
                  <span className="font-bold text-slate-900">{selectedTrip.driverName || 'Assigned Driver'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Number Plate:</span>
                  <span className="font-mono font-bold text-slate-900">{selectedTrip.vehicleReg || 'Unassigned'}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <label className="text-[11px] font-semibold text-slate-600 block">
                    Assign / Change Driver (Exclusive Dispatch)
                  </label>
                  <div className="flex gap-2">
                    <select
                      className="select-field text-xs flex-1"
                      value={reassignDriverId || selectedTrip.driverId || ''}
                      onChange={(e) => setReassignDriverId(e.target.value)}
                    >
                      <option value="">-- Select Driver --</option>
                      {allDriversList.map((d: any) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.phone || 'No Phone'})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={assigning || !(reassignDriverId || selectedTrip.driverId)}
                      onClick={async () => {
                        const targetDriverId = reassignDriverId || selectedTrip.driverId;
                        if (!targetDriverId) return;
                        setAssigning(true);
                        try {
                          await assignTripDriverInNeon(selectedTrip.id, targetDriverId);
                          await refetch();
                          setSelectedTrip(null);
                          setReassignDriverId('');
                        } finally {
                          setAssigning(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      {assigning ? 'Saving...' : 'Assign'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fare Breakdown</h4>
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Gross Total:</span>
                  <span className="font-bold text-blue-600 text-sm">{formatCurrency(Number(selectedTrip.tripAmount) || 0)}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedTrip(null)}
              className="w-full btn-primary justify-center py-2.5 rounded-xl font-semibold text-sm"
            >
              Close Window
            </button>
          </div>
        )}
      </Drawer>
    </div>
  );
};
