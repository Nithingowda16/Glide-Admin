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

const GOOGLE_MAPS_API_KEY = 'AIzaSyBuuB53Yu8OdJyoAZ9KX86qziqI7heik7k';

declare global {
  interface Window {
    google: any;
    __googleMapsLoadingPromise?: Promise<void>;
  }
}

function loadGoogleMaps(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.google?.maps) return Promise.resolve();
  if (window.__googleMapsLoadingPromise) return window.__googleMapsLoadingPromise;

  window.__googleMapsLoadingPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Maps'));
    document.head.appendChild(script);
  });

  return window.__googleMapsLoadingPromise;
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
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);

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

    const initAndDraw = async () => {
      try {
        await loadGoogleMaps();
      } catch {
        return;
      }
      if (isCancelled || !window.google?.maps || !mapContainerRef.current) return;

      const gmaps = window.google.maps;

      if (!mapInstanceRef.current) {
        mapInstanceRef.current = new gmaps.Map(mapContainerRef.current, {
          center: { lat: 12.9716, lng: 77.5946 },
          zoom: 12,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });
        new gmaps.TrafficLayer().setMap(mapInstanceRef.current);
      }

      const map = mapInstanceRef.current;

      // Clear previous markers & polyline
      markersRef.current.forEach((m) => m.setMap(null));
      markersRef.current = [];
      if (polylineRef.current) {
        polylineRef.current.setMap(null);
        polylineRef.current = null;
      }

      const pickupCoords = resolveBengaluruCoords(pickup || 'Bangalore City');
      const dropCoords = resolveBengaluruCoords(drop || 'Kempegowda Int. Airport');

      const pickupLatLng = { lat: pickupCoords.lat, lng: pickupCoords.lng };
      const dropLatLng = { lat: dropCoords.lat, lng: dropCoords.lng };

      const pickupMarker = new gmaps.Marker({
        position: pickupLatLng,
        map,
        label: { text: 'P', color: '#ffffff', fontWeight: 'bold' },
        title: `Pickup: ${pickup}`,
      });

      const dropMarker = new gmaps.Marker({
        position: dropLatLng,
        map,
        label: { text: 'D', color: '#ffffff', fontWeight: 'bold' },
        title: `Drop: ${drop}`,
      });

      markersRef.current = [pickupMarker, dropMarker];

      const bounds = new gmaps.LatLngBounds();
      bounds.extend(pickupLatLng);
      bounds.extend(dropLatLng);
      map.fitBounds(bounds, 48);

      setRouteStats((prev) => ({ ...prev, isLoading: true }));

      try {
        const routeCoords = await fetchOSRMRoute([pickupCoords, dropCoords]);
        if (isCancelled) return;

        if (routeCoords && routeCoords.length > 0) {
          const path = routeCoords.map(([lat, lng]: [number, number]) => ({
            lat,
            lng,
          }));
          polylineRef.current = new gmaps.Polyline({
            path,
            geodesic: true,
            strokeColor: '#2563eb',
            strokeOpacity: 0.9,
            strokeWeight: 4,
            map,
          });
          const distKm = calculateRouteDistanceKm(routeCoords);
          setRouteStats({
            distanceKm: distKm,
            durationMins: Math.max(10, Math.round(distKm * 2.5)),
            isLoading: false,
          });
        } else {
          polylineRef.current = new gmaps.Polyline({
            path: [pickupLatLng, dropLatLng],
            geodesic: true,
            strokeColor: '#64748b',
            strokeOpacity: 0.75,
            strokeWeight: 3,
            map,
          });
          const fallbackDist = calculateRouteDistanceKm([
            [pickupCoords.lat, pickupCoords.lng],
            [dropCoords.lat, dropCoords.lng],
          ]);
          setRouteStats({
            distanceKm: fallbackDist,
            durationMins: Math.max(15, Math.round(fallbackDist * 2.5)),
            isLoading: false,
          });
        }
      } catch {
        if (!isCancelled) {
          const fallbackDist = calculateRouteDistanceKm([
            [pickupCoords.lat, pickupCoords.lng],
            [dropCoords.lat, dropCoords.lng],
          ]);
          setRouteStats({
            distanceKm: fallbackDist,
            durationMins: Math.max(15, Math.round(fallbackDist * 2.5)),
            isLoading: false,
          });
        }
      }
    };

    initAndDraw();

    return () => {
      isCancelled = true;
    };
  }, [pickup, drop]);

  return (
    <div
      className={`relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 ${className}`}
      style={{ height }}
    >
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {showStats && (
        <div className="absolute bottom-3 left-3 z-10 bg-white/95 backdrop-blur-sm px-3 py-2 rounded-lg shadow-md border border-slate-200 flex items-center gap-3 text-xs">
          {routeStats.isLoading ? (
            <span className="flex items-center gap-1.5 text-slate-600 font-medium">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
              Calculating Route...
            </span>
          ) : (
            <>
              <div className="flex items-center gap-1 text-slate-800 font-semibold">
                <Navigation className="w-3.5 h-3.5 text-blue-600" />
                <span>{routeStats.distanceKm.toFixed(1)} km</span>
              </div>
              <span className="text-slate-300">|</span>
              <div className="flex items-center gap-1 text-slate-600 font-medium">
                <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                <span>~{routeStats.durationMins} mins</span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
