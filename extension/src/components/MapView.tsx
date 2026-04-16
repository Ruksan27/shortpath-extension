import { useEffect, useRef, useImperativeHandle, forwardRef, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Route, LatLng } from '@/types';
import { decodePolyline } from '@/utils/polylineDecoder';

export interface MapViewHandle {
  getMap: () => L.Map | null;
  displayRoute: (mode: 'car' | 'bike' | 'walking') => void;
}

interface MapViewProps {
  origin?: LatLng;
  destination?: LatLng;
  routes?: Route[];
  alternativeRoutes?: Route[];
  selectedRouteId?: string;
  dijkstraRoute?: Route;
  onMapClick?: (latlng: LatLng, name: string) => void;
  onSelectRoute?: (id: string) => void;
  navigationMode?: boolean;
  currentLocation?: LatLng;
}

const MapView = forwardRef<MapViewHandle, MapViewProps>(({ origin, destination, routes = [], alternativeRoutes = [], selectedRouteId, dijkstraRoute, onMapClick, onSelectRoute, navigationMode, currentLocation }, ref) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const routeLayers = useRef<L.Layer[]>([]);
  const markersLayer = useRef<L.LayerGroup | null>(null);

  const displayRoute = useCallback((mode: 'car' | 'bike' | 'walking') => {
    if (!mapInstance.current) return;

    routeLayers.current.forEach(layer => mapInstance.current?.removeLayer(layer));
    routeLayers.current = [];

    const selectedRoute = routes.find((route: Route) => route.mode === mode);
    if (selectedRoute) {
      const decodedPath = decodePolyline(selectedRoute.geometry);
      const routeLayer = L.polyline(decodedPath, {
        color: mode === 'car' ? 'blue' : mode === 'bike' ? 'green' : 'red',
        weight: 5,
      }).addTo(mapInstance.current);
      routeLayers.current.push(routeLayer);
    }
  }, [routes]);

  useImperativeHandle(ref, () => ({
    getMap: () => mapInstance.current,
    displayRoute,
  }), [displayRoute]);

  // Initialize map once
  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const map = L.map(mapRef.current, {
      center: [28.3949, 84.1240], // Nepal center
      zoom: 7,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // CartoDB Positron — allowed in extensions (no referer block)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(map);

    markersLayer.current = L.layerGroup().addTo(map);

    // Click handler — reverse geocode and notify parent
    map.on('click', async (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      let name = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
        const d = await r.json();
        if (d.display_name) name = d.display_name;
      } catch { /* use coords */ }

      if (onMapClick) onMapClick({ lat, lng }, name);

      // Show popup with start/end buttons
      L.popup({ className: 'sp-popup' })
        .setLatLng(e.latlng)
        .setContent(`
          <div style="font-size:12px;font-weight:600;margin-bottom:8px;color:#1a1a2e;line-height:1.4;max-width:250px;word-wrap:break-word;">${name}</div>
          <div style="display:flex;gap:6px;">
            <button id="sp-start-btn" style="flex:1;padding:6px 10px;border:none;border-radius:6px;background:#48bb78;color:white;font-size:11px;font-weight:700;cursor:pointer;">🟢 Start</button>
            <button id="sp-end-btn" style="flex:1;padding:6px 10px;border:none;border-radius:6px;background:#fc5c7d;color:white;font-size:11px;font-weight:700;cursor:pointer;">🔴 End</button>
          </div>
        `)
        .openOn(map);

      // Bind buttons after popup opens  
      setTimeout(() => {
        document.getElementById('sp-start-btn')?.addEventListener('click', () => {
          map.closePopup();
          window.dispatchEvent(new CustomEvent('sp-set-point', { detail: { type: 'origin', lat, lng, name } }));
        });
        document.getElementById('sp-end-btn')?.addEventListener('click', () => {
          map.closePopup();
          window.dispatchEvent(new CustomEvent('sp-set-point', { detail: { type: 'destination', lat, lng, name } }));
        });
      }, 50);
    });

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // Update markers and routes
  useEffect(() => {
    const map = mapInstance.current;
    if (!map || !markersLayer.current) return;

    // Clear old
    markersLayer.current.clearLayers();
    routeLayers.current.forEach(l => map.removeLayer(l));
    routeLayers.current = [];

    const bounds = L.latLngBounds([]);

    // Determine the active 'start' location (live GPS or fixed origin)
    const activeStart = navigationMode && currentLocation ? currentLocation : origin;

    // Origin / Current Location marker
    if (activeStart) {
      const isLive = navigationMode;
      const pulsingStyle = isLive ? `
        <style>
          @keyframes mapPulse {
            0% { box-shadow: 0 0 0 0 rgba(72, 187, 120, 0.7); }
            70% { box-shadow: 0 0 0 25px rgba(72, 187, 120, 0); }
            100% { box-shadow: 0 0 0 0 rgba(72, 187, 120, 0); }
          }
          .live-gps-dot {
            border-radius: 50%;
            animation: mapPulse 2s infinite;
          }
        </style>
      ` : '';

      const originHtml = `
        ${pulsingStyle}
        <div style="filter: drop-shadow(0 4px 6px rgba(0,0,0,0.3)); transform: translate(-50%, -50%);">
          <svg class="${isLive ? 'live-gps-dot' : ''}" width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="background: rgba(72, 187, 120, ${isLive ? '0.2' : '0'}); border-radius: 50%;">
            <circle cx="12" cy="12" r="10" fill="${isLive ? '#3b82f6' : '#48bb78'}" stroke="white" stroke-width="3"/>
            <circle cx="12" cy="12" r="4" fill="white"/>
          </svg>
        </div>
      `;
      const icon = L.divIcon({ className: 'transparent-marker', html: originHtml, iconSize: [0, 0] });
      L.marker([activeStart.lat, activeStart.lng], { icon, zIndexOffset: 2000 }).addTo(markersLayer.current);
      
      if (!isLive) {
        bounds.extend([activeStart.lat, activeStart.lng]);
      }
    }

    // Auto-pan if in navigation mode
    if (navigationMode && currentLocation) {
      map.setView([currentLocation.lat, currentLocation.lng], Math.max(map.getZoom(), 17), { animate: true, duration: 1.5 });
    }

    // Destination marker
    if (destination) {
      const destHtml = `
        <div style="filter: drop-shadow(0 6px 8px rgba(0,0,0,0.4)); transform: translate(-50%, -100%);">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <filter id="destShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#fc5c7d" flood-opacity="0.6"/>
              </filter>
            </defs>
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="url(#destGrad)" stroke="white" stroke-width="2.5" filter="url(#destShadow)"/>
            <defs>
              <linearGradient id="destGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style="stop-color:#ff6b9d"/>
                <stop offset="100%" style="stop-color:#c44569"/>
              </linearGradient>
            </defs>
            <circle cx="12" cy="9" r="3.5" fill="white" stroke="#fc5c7d" stroke-width="1"/>
          </svg>
        </div>
      `;
      const icon = L.divIcon({ className: 'transparent-marker', html: destHtml, iconSize: [0, 0] });
      L.marker([destination.lat, destination.lng], { icon }).addTo(markersLayer.current);
      bounds.extend([destination.lat, destination.lng]);
    }

    // Draw alternative routes first (faded)
    alternativeRoutes.forEach((r) => {
      let latlngs: L.LatLng[] = [];

      if (r.polyline.decodedPoints && r.polyline.decodedPoints.length > 0) {
        latlngs = r.polyline.decodedPoints.map(p => L.latLng(p.lat, p.lng));
      } else if (r.polyline.encodedPolyline) {
        const decoded = decodePolyline(r.polyline.encodedPolyline);
        latlngs = decoded.map(p => L.latLng(p.lat, p.lng));
      }

      if (latlngs.length === 0) return;

      // Alternative route - faded/lighter
      const altPolyline = L.polyline(latlngs, {
        color: r.color || '#3b82f6',
        weight: 4,
        opacity: 0.25, // Very faded
        dashArray: '8, 12', // Dashed line
      });
      
      altPolyline.on('click', () => {
        if (onSelectRoute) onSelectRoute(r.id);
      });
      
      altPolyline.addTo(map);
      routeLayers.current.push(altPolyline);
      // Extend bounds with first and last point
      if (latlngs.length > 0) {
        bounds.extend(latlngs[0]);
        bounds.extend(latlngs[latlngs.length - 1]);
      }
    });

    // Draw routes
    const allRoutes = [...routes];
    if (dijkstraRoute) allRoutes.push(dijkstraRoute);

    // Helpers for formatting
    const formatDist = (m: number) => m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
    const formatTime = (s: number) => {
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      return h > 0 ? `${h}h ${m}m` : `${m} min`;
    };

    allRoutes.forEach((r) => {
      let latlngs: L.LatLng[] = [];

      if (r.polyline.decodedPoints && r.polyline.decodedPoints.length > 0) {
        latlngs = r.polyline.decodedPoints.map(p => L.latLng(p.lat, p.lng));
      } else if (r.polyline.encodedPolyline) {
        const decoded = decodePolyline(r.polyline.encodedPolyline);
        latlngs = decoded.map(p => L.latLng(p.lat, p.lng));
      }

      if (latlngs.length === 0) return;

      const isSelected = r.id === selectedRouteId || r.source === 'dijkstra';
      const color = r.source === 'dijkstra' ? '#f59e0b' : r.color || '#00B3FD';
      
      // Main route line
      const polyline = L.polyline(latlngs, {
        color,
        weight: isSelected ? 6 : 4,
        opacity: isSelected ? 1.0 : 0.4,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(map);

      // Make line clickable
      if (onSelectRoute && r.id && r.source !== 'dijkstra') {
        polyline.on('click', () => onSelectRoute(r.id));
      }

      routeLayers.current.push(polyline);

      // Animated dash overlay for selected route
      if (isSelected) {
        const dash = L.polyline(latlngs, {
          color: '#FFFFFF',
          weight: 3,
          opacity: 0.7,
          dashArray: '12, 24',
          className: 'flowing-route-dashes',
        }).addTo(map);
        routeLayers.current.push(dash);
        bounds.extend(polyline.getBounds());
        
        // Make dash clickable too
        if (onSelectRoute && r.id && r.source !== 'dijkstra') {
          dash.on('click', () => onSelectRoute(r.id));
        }
      }

      // Add floating Google-style label at midpoint
      const midPoint = latlngs[Math.floor(latlngs.length / 2)];
      if (midPoint) {
        let iconHtml = '';
        if (r.label) {
          // Extract the emoji (e.g. "🚗", "🏍️", "🚶", "🏆") from label if exists
          const emojiMatch = r.label.match(/^[^a-zA-Z0-9]+/);
          const iconMode = emojiMatch ? emojiMatch[0].trim() : '';
          
          const time = formatTime(r.metrics.durationSeconds);
          const dist = formatDist(r.metrics.distanceMeters);

          const txtColor = isSelected ? '#1e293b' : '#64748b';
          const border = isSelected ? `2px solid ${color}` : '1px solid #cbd5e1';
          const zIndex = isSelected ? 1000 : 500;
          const shadow = isSelected ? '0 4px 12px rgba(0,0,0,0.25)' : '0 2px 6px rgba(0,0,0,0.15)';

          iconHtml = `
            <div style="
              background: ${isSelected ? 'rgba(255, 255, 255, 0.95)' : 'rgba(248, 250, 252, 0.9)'};
              backdrop-filter: blur(8px);
              -webkit-backdrop-filter: blur(8px);
              color: ${txtColor};
              border: ${border};
              border-radius: 20px;
              padding: 6px 14px;
              font-family: 'Inter', sans-serif;
              box-shadow: ${shadow};
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 8px;
              white-space: nowrap;
              width: max-content;
              cursor: pointer;
              transform: translate(-50%, -50%);
              pointer-events: auto;
              transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            ">
              ${iconMode ? `<div style="font-size: 16px; display: flex; align-items: center; justify-content: center; background: ${isSelected ? 'rgba(0,179,253,0.1)' : 'transparent'}; border-radius: 50%; padding: 4px;">${iconMode}</div>` : ''}
              <div style="display: flex; flex-direction: column; line-height: 1.2;">
                <span style="font-size: 14px; font-weight: 800; letter-spacing: -0.2px;">${time}</span>
                <span style="font-size: 11px; font-weight: 600; opacity: 0.7; letter-spacing: 0.1px;">${dist}</span>
              </div>
            </div>
          `;

          const labelIcon = L.divIcon({
            className: 'custom-route-label',
            html: iconHtml,
            iconSize: [0, 0], // use the CSS transform for centering
          });

          const labelMarker = L.marker(midPoint, { icon: labelIcon, zIndexOffset: zIndex }).addTo(map);
          
          if (onSelectRoute && r.id && r.source !== 'dijkstra') {
            labelMarker.on('click', () => onSelectRoute(r.id));
          }
          
          routeLayers.current.push(labelMarker);
        }
      }
    });

    // Fit bounds
    if (bounds.isValid()) {
      if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
        map.setView(bounds.getCenter(), 15, { animate: true });
      } else {
        map.fitBounds(bounds, { padding: [40, 40], animate: true });
      }
    }
  }, [origin, destination, routes, selectedRouteId, dijkstraRoute, onSelectRoute, decodePolyline]);

  return (
    <div ref={mapRef} className="w-full h-full" />
  );
});

MapView.displayName = 'MapView';
export default MapView;
