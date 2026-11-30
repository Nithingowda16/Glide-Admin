import React, { useEffect, useRef, useState } from 'react';
import { resolveBengaluruCoords, fetchOSRMRoute, calculateRouteDistanceKm } from '../../lib/routing';
import { MapPin, Navigation, RefreshCw } from 'lucide-react';

interface RouteMapProps {
  pickup: string;
  drop: string;
  height?: string;
  className?: string;
  showStats?: boolean;
}

declare global {
  interface Window {
    L: any;
  }
}

export const RouteMap: React.FC<RouteMapProps> = ({
  pickup,
  drop,
  height = '240px',
  className = '',
  showStats = true,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);

  const [routeStats, setRouteStats] = useState<{
    distanceKm: number;
    durationMins: number;
    isLoading: boolean;
  }>({
    distanceKm: 0,
    durationMins: 0,
    isLoading: true,
  });

  useEffect(() => {
    let isCancelled = false;

    // Check if Leaflet is loaded and we are in a browser environment
    if (typeof window === 'undefined' || !window.L || !mapContainerRef.current) {
      return;
    }
      return;
    }

    const L = window.L;

    // Initialize map if not yet initialized
    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
        attributionControl: false,
      }).setView([12.9716, 77.5946], 12);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Clear existing layers
    if (routeLayerRef.current) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }

    const group = L.featureGroup();

    // Geocode points
    const pickupCoords = resolveBengaluruCoords(pickup || 'Bangalore City');
    const dropCoords = resolveBengaluruCoords(drop || 'Kempegowda Int. Airport');

    // Create markers with custom pulse HTML
    const pickupIcon = L.divIcon({
      className: 'bg-transparent',
      html: `
        <div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#10b981;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.3);color:white;font-weight:bold;font-size:12px;">
          P
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const dropIcon = L.divIcon({
      className: 'bg-transparent',
      html: `
        <div style="display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#ef4444;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.3);color:white;font-weight:bold;font-size:12px;">
          D
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    const pickupMarker = L.marker([pickupCoords.lat, pickupCoords.lng], { icon: pickupIcon })
      .bindPopup(`<b>Pickup:</b> ${pickup || 'Pickup Point'}`)
      .addTo(group);

    const dropMarker = L.marker([dropCoords.lat, dropCoords.lng], { icon: dropIcon })
      .bindPopup(`<b>Destination:</b> ${drop || 'Drop Point'}`)
      .addTo(group);

    setRouteStats((prev) => ({ ...prev, isLoading: true }));

    // Fetch road geometry
    fetchOSRMRoute([pickupCoords, dropCoords])
      .then((geometry) => {
        if (isCancelled) return;

        let latLngs: [number, number][] = [];
        if (geometry && geometry.length > 0) {
          latLngs = geometry;
        } else {
          latLngs = [
            [pickupCoords.lat, pickupCoords.lng],
            [dropCoords.lat, dropCoords.lng],
          ];
        }

        const polyline = L.polyline(latLngs, {
          color: '#2563eb',
          weight: 4,
          opacity: 0.85,
          lineJoin: 'round',
        }).addTo(group);

        group.addTo(map);
        map.fitBounds(group.getBounds(), { padding: [30, 30] });
        routeLayerRef.current = group;

        const distance = calculateRouteDistanceKm([
          [pickupCoords.lat, pickupCoords.lng],
          [dropCoords.lat, dropCoords.lng],
        ]);
        const duration = Math.round((distance / 25) * 60);

        setRouteStats({
          distanceKm: distance,
          durationMins: duration,
          isLoading: false,
        });
      })
      .catch(() => {
        if (isCancelled) return;
        const straightLine = L.polyline(
          [
            [pickupCoords.lat, pickupCoords.lng],
            [dropCoords.lat, dropCoords.lng],
          ],
          {
            color: '#2563eb',
            weight: 3,
            dashArray: '5, 10',
          }
        ).addTo(group);

        group.addTo(map);
        map.fitBounds(group.getBounds(), { padding: [30, 30] });
        routeLayerRef.current = group;
        setRouteStats({
          distanceKm: 15,
          durationMins: 35,
          isLoading: false,
        });
      });

    return () => {
      isCancelled = true;
    };
  }, [pickup, drop]);

  return (
    <div className={`relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 ${className}`}>
      {/* Map Canvas */}
      <div ref={mapContainerRef} style={{ height, width: '100%' }} />

      {/* Floating Telemetry Stats Badge */}
      {showStats && (
        <div className="absolute top-2.5 right-2.5 bg-slate-900/90 backdrop-blur-xs text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-3 shadow-md border border-slate-700 z-[1000]">
          {routeStats.isLoading ? (
            <div className="flex items-center gap-1.5 text-slate-300">
              <RefreshCw size={12} className="animate-spin text-blue-400" />
              <span>Calculating road path...</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-1 text-emerald-400">
                <Navigation size={12} />
                <span>{routeStats.distanceKm.toFixed(1)} km</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-slate-500" />
              <div className="text-amber-300 font-semibold">
                ~{routeStats.durationMins} mins
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
