import React, { useEffect, useRef, useState } from 'react';
import { resolveBengaluruCoords, fetchOSRMRoute, calculateRouteDistanceKm } from '../../lib/routing';
import { MapPin, Navigation, RefreshCw } from 'lucide-react';

interface OnlineDriverPin {
  id: string;
  name: string;
  phone?: string;
  vehicleReg?: string;
  lat: number;
  lng: number;
}

interface RouteMapProps {
  pickup: string;
  drop: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  driverLat?: number;
  driverLng?: number;
  driverIsOnline?: boolean;
  serviceType?: string;
  notes?: string;
  statusTimeline?: any;
  activeTrips?: any[];
  onlineDrivers?: OnlineDriverPin[];
  hideEndpointMarkers?: boolean;
  height?: string;
  className?: string;
  showStats?: boolean;
}

const GOOGLE_MAPS_API_KEY =
  (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyBpHfm0VC1gEzA2MpZrdK3TZRxX7cd2WG0';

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
    const existing = document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', reject);
      return;
    }
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,marker&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Maps'));
    document.head.appendChild(script);
  });

  return window.__googleMapsLoadingPromise;
}

async function resolveCoords(
  gmaps: any,
  address: string,
  lat?: number,
  lng?: number
): Promise<{ lat: number; lng: number }> {
  if (lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)) {
    return { lat, lng };
  }
  const clean = (address || '').trim();
  if (clean && gmaps?.Geocoder) {
    try {
      const geocoder = new gmaps.Geocoder();
      const res: any = await new Promise((resolve) =>
        geocoder.geocode({ address: clean }, (results: any, status: string) =>
          resolve(status === 'OK' && results?.[0]?.geometry?.location ? results[0].geometry.location : null)
        )
      );
      if (res) {
        return { lat: res.lat(), lng: res.lng() };
      }
    } catch {
      // fallback below
    }
  }
  return resolveBengaluruCoords(clean || 'Bangalore City');
}

export const RouteMap: React.FC<RouteMapProps> = ({
  pickup,
  drop,
  pickupLat,
  pickupLng,
  dropLat,
  dropLng,
  driverLat,
  driverLng,
  driverIsOnline,
  serviceType,
  notes,
  statusTimeline,
  activeTrips,
  onlineDrivers,
  hideEndpointMarkers = false,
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
        if (Array.isArray(polylineRef.current)) {
          polylineRef.current.forEach((p: any) => p?.setMap?.(null));
        } else {
          polylineRef.current.setMap(null);
        }
        polylineRef.current = null;
      }

      // Fleet Radar Mode (LiveTrips): render all active trip polylines + all online drivers as car icons
      if (Array.isArray(activeTrips) || Array.isArray(onlineDrivers)) {
        const infoWindow = new gmaps.InfoWindow();
        const fleetMarkers: any[] = [];
        const fleetPolylines: any[] = [];
        const fleetBounds = new gmaps.LatLngBounds();

        if (Array.isArray(onlineDrivers)) {
          onlineDrivers.forEach((drv) => {
            if (!Number.isFinite(drv.lat) || !Number.isFinite(drv.lng)) return;
            const pos = { lat: drv.lat, lng: drv.lng };
            const carMarker = new gmaps.Marker({
              position: pos,
              map,
              label: { text: '🚕', fontSize: '18px' },
              title: `${drv.name}${drv.vehicleReg ? ` (${drv.vehicleReg})` : ''}`,
              zIndex: 999,
            });
            carMarker.addListener('click', () => {
              infoWindow.setContent(
                `<div style="font-size:12px;color:#0f172a;"><b>🚕 ${drv.name}</b>${drv.vehicleReg ? `<br/>Vehicle: ${drv.vehicleReg}` : ''}${drv.phone ? `<br/>${drv.phone}` : ''}</div>`
              );
              infoWindow.open(map, carMarker);
            });
            fleetMarkers.push(carMarker);
            fleetBounds.extend(pos);
          });
        }

        if (Array.isArray(activeTrips) && activeTrips.length > 0) {
          for (const tr of activeTrips) {
            const pPt = await resolveCoords(gmaps, tr.pickup || 'Bangalore City', tr.pickupLat, tr.pickupLng);
            const dPt = await resolveCoords(gmaps, tr.drop || tr.pickup || 'Bangalore City', tr.dropLat, tr.dropLng);
            if (isCancelled) return;
            const trNotes = String(tr.notes || '');
            const trTl = tr.statusTimeline && typeof tr.statusTimeline === 'object' ? tr.statusTimeline : {};
            const trIsEts = String(tr.serviceType || '').toUpperCase() === 'ETS';
            const trIsLogout =
              String(trTl.shiftType || '').toUpperCase() === 'LOGOUT' ||
              trNotes.toUpperCase().includes('[SHIFT: LOGOUT]');
            const trIsEscort =
              Boolean(trTl.hasEscort) || trNotes.toUpperCase().includes('[ESCORT: YES]');
            const trStops: any[] = trIsEts && Array.isArray(trTl.boardingStops) ? trTl.boardingStops : [];

            let trWaypoints: { lat: number; lng: number }[] = [pPt, dPt];
            if (trStops.length > 0) {
              const compPt = trIsLogout ? pPt : dPt;
              if (trIsLogout || trIsEscort) {
                fleetMarkers.push(
                  new gmaps.Marker({
                    position: compPt,
                    map,
                    label: { text: '🏢', fontSize: '15px' },
                    title: `${tr.tripNo} Company Office`,
                  })
                );
              }
              const resolvedStops = await Promise.all(
                trStops.map((s) => resolveCoords(gmaps, s.address || (trIsLogout ? tr.drop : tr.pickup), s.lat, s.lng))
              );
              if (isCancelled) return;
              resolvedStops.forEach((pt, idx) => {
                fleetMarkers.push(
                  new gmaps.Marker({
                    position: pt,
                    map,
                    label: { text: String(idx + 1), color: '#ffffff', fontWeight: 'bold' },
                    title: `${tr.tripNo} #${idx + 1} ${trStops[idx]?.name || ''}`,
                  })
                );
                fleetBounds.extend(pt);
              });
              trWaypoints = trIsLogout
                ? (trIsEscort ? [compPt, ...resolvedStops, compPt] : [compPt, ...resolvedStops])
                : (trIsEscort ? [compPt, ...resolvedStops, compPt] : [...resolvedStops, compPt]);
            } else {
              fleetMarkers.push(
                new gmaps.Marker({
                  position: pPt,
                  map,
                  label: { text: 'P', color: '#ffffff', fontWeight: 'bold' },
                  title: `${tr.tripNo} Pickup: ${tr.pickup}`,
                }),
                new gmaps.Marker({
                  position: dPt,
                  map,
                  label: { text: 'D', color: '#ffffff', fontWeight: 'bold' },
                  title: `${tr.tripNo} Drop: ${tr.drop}`,
                })
              );
              fleetBounds.extend(pPt);
              fleetBounds.extend(dPt);
            }

            const roadCoords = await fetchOSRMRoute(trWaypoints);
            if (isCancelled) return;
            const polyPath =
              roadCoords && roadCoords.length > 0
                ? roadCoords.map(([lat, lng]: [number, number]) => ({ lat, lng }))
                : trWaypoints;
            fleetPolylines.push(
              new gmaps.Polyline({
                path: polyPath,
                geodesic: true,
                strokeColor: '#2563eb',
                strokeOpacity: 0.9,
                strokeWeight: 4,
                map,
              })
            );
          }
          markersRef.current = fleetMarkers;
          polylineRef.current = fleetPolylines;
          map.fitBounds(fleetBounds, 48);
          setRouteStats((prev) => ({ ...prev, isLoading: false }));
          return;
        }

        markersRef.current = fleetMarkers;
        if (fleetMarkers.length === 1) {
          map.setCenter(fleetMarkers[0].getPosition());
          map.setZoom(13);
        } else if (fleetMarkers.length > 1) {
          map.fitBounds(fleetBounds, 48);
        } else {
          map.setCenter({ lat: 12.9716, lng: 77.5946 });
          map.setZoom(12);
        }
        setRouteStats((prev) => ({ ...prev, isLoading: false }));
        return;
      }

      if (hideEndpointMarkers) {
        markersRef.current = [];
        map.setCenter({ lat: 12.9716, lng: 77.5946 });
        map.setZoom(12);
        setRouteStats((prev) => ({ ...prev, isLoading: false }));
        return;
      }

      const pickupCoords = await resolveCoords(gmaps, pickup || 'Bangalore City', pickupLat, pickupLng);
      const dropCoords = await resolveCoords(gmaps, drop || 'Kempegowda Int. Airport', dropLat, dropLng);
      if (isCancelled) return;

      const pickupLatLng = { lat: pickupCoords.lat, lng: pickupCoords.lng };
      const dropLatLng = { lat: dropCoords.lat, lng: dropCoords.lng };

      const notesStr = String(notes || '');
      const tl = statusTimeline && typeof statusTimeline === 'object' ? statusTimeline : {};
      const isEts = String(serviceType || '').toUpperCase() === 'ETS';
      const isLogout =
        String(tl.shiftType || '').toUpperCase() === 'LOGOUT' ||
        notesStr.toUpperCase().includes('[SHIFT: LOGOUT]');
      const isEscort =
        Boolean(tl.hasEscort) || notesStr.toUpperCase().includes('[ESCORT: YES]');
      const boardingStops: any[] = isEts && Array.isArray(tl.boardingStops) ? tl.boardingStops : [];

      const markers: any[] = [];
      const bounds = new gmaps.LatLngBounds();
      let waypoints: { lat: number; lng: number }[] = [pickupCoords, dropCoords];

      if (boardingStops.length > 0) {
        const companyPt = isLogout ? pickupLatLng : dropLatLng;
        if (isLogout || isEscort) {
          markers.push(
            new gmaps.Marker({
              position: companyPt,
              map,
              label: { text: '🏢', fontSize: '15px' },
              title: `Company Office: ${isLogout ? pickup : drop}`,
            })
          );
          bounds.extend(companyPt);
        }

        const resolvedStops = await Promise.all(
          boardingStops.map((s) =>
            resolveCoords(gmaps, s.address || (isLogout ? drop : pickup), s.lat, s.lng)
          )
        );
        if (isCancelled) return;

        resolvedStops.forEach((pt, idx) => {
          const stop = boardingStops[idx];
          markers.push(
            new gmaps.Marker({
              position: pt,
              map,
              label: { text: String(idx + 1), color: '#ffffff', fontWeight: 'bold' },
              title: `#${idx + 1} ${stop.name || 'Employee'}: ${stop.address || ''}`,
            })
          );
          bounds.extend(pt);
        });

        if (isLogout) {
          waypoints = isEscort
            ? [companyPt, ...resolvedStops, companyPt]
            : [companyPt, ...resolvedStops];
        } else {
          waypoints = isEscort
            ? [companyPt, ...resolvedStops, companyPt]
            : [...resolvedStops, companyPt];
        }
      } else {
        markers.push(
          new gmaps.Marker({
            position: pickupLatLng,
            map,
            label: { text: 'P', color: '#ffffff', fontWeight: 'bold' },
            title: `Pickup: ${pickup}`,
          })
        );
        markers.push(
          new gmaps.Marker({
            position: dropLatLng,
            map,
            label: { text: 'D', color: '#ffffff', fontWeight: 'bold' },
            title: `Drop: ${drop}`,
          })
        );
        bounds.extend(pickupLatLng);
        bounds.extend(dropLatLng);
      }

      if (driverIsOnline && driverLat != null && driverLng != null && Number.isFinite(driverLat) && Number.isFinite(driverLng)) {
        const drvPt = { lat: driverLat, lng: driverLng };
        markers.push(
          new gmaps.Marker({
            position: drvPt,
            map,
            label: { text: '🚕', fontSize: '16px' },
            title: 'Live Driver GPS',
          })
        );
        bounds.extend(drvPt);
      }

      markersRef.current = markers;
      if (
        Math.abs(pickupCoords.lat - dropCoords.lat) < 0.0001 &&
        Math.abs(pickupCoords.lng - dropCoords.lng) < 0.0001 &&
        markers.length <= 2
      ) {
        map.setCenter(pickupLatLng);
        map.setZoom(12);
      } else {
        map.fitBounds(bounds, 48);
      }

      setRouteStats((prev) => ({ ...prev, isLoading: true }));

      try {
        const routeCoords = await fetchOSRMRoute(waypoints);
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
  }, [pickup, drop, pickupLat, pickupLng, dropLat, dropLng, driverLat, driverLng, driverIsOnline, serviceType, notes, statusTimeline, activeTrips, onlineDrivers, hideEndpointMarkers]);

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
