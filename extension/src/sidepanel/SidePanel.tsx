/// <reference types="chrome"/>
import { useState, useEffect, useRef, useCallback } from 'react';
import type { AppState, AppSettings } from '@/types';
import MapView, { MapViewHandle } from '@/components/MapView';

const initialAppState: AppState = {
  origin: null,
  destination: null,
  originLabel: '',
  destinationLabel: '',
  waypoints: [],
  routes: [],
  dijkstraRoute: null,
  selectedRouteId: null,
  loading: false,
  error: null,
  navigationMode: false,
  currentLocation: null,
  currentStepIndex: 0,
  settings: {
    proxyUrl: '',
    orsApiKey: '',
    useProxy: false,
    includeOsmRoads: true,
    osmHighwayTypes: ['residential', 'service', 'track', 'unclassified', 'living_street', 'tertiary'],
    travelMode: 'driving-car',
    weightMode: 'distance',
  },
};

interface Suggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: number;
}

export default function SidePanel() {
  const [state, setState] = useState<AppState>(initialAppState);
  const [originInput, setOriginInput] = useState('');
  const [destInput, setDestInput] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [originSuggestions, setOriginSuggestions] = useState<Suggestion[]>([]);
  const [destSuggestions, setDestSuggestions] = useState<Suggestion[]>([]);
  const [statusMsg, setStatusMsg] = useState('');
  const mapRef = useRef<MapViewHandle>(null);

  // Load saved settings
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.local.get(['settings']).then((stored: { settings?: AppSettings }) => {
        if (stored.settings) {
          setState(s => ({ ...s, settings: { ...s.settings, ...stored.settings } }));
        }
      });
    }
  }, []);

  // Listen for map click events
  useEffect(() => {
    const handler = (e: Event) => {
      const { type, lat, lng, name } = (e as CustomEvent).detail;
      if (type === 'origin') {
        setOriginInput(name);
        setState(s => ({ ...s, origin: { lat, lng }, originLabel: name }));
      } else {
        setDestInput(name);
        setState(s => ({ ...s, destination: { lat, lng }, destinationLabel: name }));
      }
    };
    window.addEventListener('sp-set-point', handler);
    return () => window.removeEventListener('sp-set-point', handler);
  }, []);

  // ─── NOMINATIM HELPERS ────────────────────────────
  const fetchSuggestions = async (q: string): Promise<Suggestion[]> => {
    if (q.length < 3) return [];
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5`);
      return await r.json();
    } catch { return []; }
  };

  const geocode = async (q: string): Promise<{ lat: number; lng: number; name: string } | null> => {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`);
      const d = await r.json();
      return d[0] ? { lat: parseFloat(d[0].lat), lng: parseFloat(d[0].lon), name: d[0].display_name } : null;
    } catch { return null; }
  };

  // ─── DEBOUNCED AUTOCOMPLETE ───────────────────────
  useEffect(() => {
    if (!originInput || state.origin) { setOriginSuggestions([]); return; }
    const t = setTimeout(async () => {
      const s = await fetchSuggestions(originInput);
      setOriginSuggestions(s);
    }, 400);
    return () => clearTimeout(t);
  }, [originInput, state.origin]);

  useEffect(() => {
    if (!destInput || state.destination) { setDestSuggestions([]); return; }
    const t = setTimeout(async () => {
      const s = await fetchSuggestions(destInput);
      setDestSuggestions(s);
    }, 400);
    return () => clearTimeout(t);
  }, [destInput, state.destination]);

  // ─── MY LOCATION ──────────────────────────────────
  const locateUser = useCallback(() => {
    if (!navigator.geolocation) {
      setState(s => ({ ...s, error: '❌ Geolocation is not supported by your browser.' }));
      return;
    }
    setStatusMsg('📍 Locating...');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let name = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const d = await r.json();
          if (d.display_name) name = d.display_name;
        } catch { /* use coords */ }

        setOriginInput(name);
        setState(s => ({ ...s, origin: { lat: latitude, lng: longitude }, originLabel: name, error: null }));
        setStatusMsg('');
      },
      (err) => {
        setStatusMsg('');
        if (err.code === 1 || err.code === 3) {
          setState(s => ({ ...s, error: 'NEEDS_PERMISSION' }));
        } else if (err.code === 2) {
          setState(s => ({ ...s, error: '📡 Location unavailable. Please check your internet/GPS connection and try again.' }));
        } else {
          setState(s => ({ ...s, error: `Location error: ${err.message}` }));
        }
      },
      { timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  // ─── SEARCH PLACE (GO BUTTON) ─────────────────────
  const handleSearch = useCallback(async () => {
    if (!searchInput.trim()) return;
    setStatusMsg('🔍 Searching...');
    const result = await geocode(searchInput);
    if (result) {
      setState(s => ({ ...s, origin: { lat: result.lat, lng: result.lng }, originLabel: result.name }));
      setOriginInput(result.name);
      setStatusMsg('');
    } else {
      setStatusMsg('');
      setState(s => ({ ...s, error: 'No location found.' }));
    }
  }, [searchInput]);

  // ─── FIND ROUTE ───────────────────────────────────
  const handleRouteCompute = useCallback(async () => {
    let start = state.origin;
    let end = state.destination;

    setState(s => ({ ...s, loading: true, error: null, routes: [] }));
    setStatusMsg('🔍 Finding routes...');

    try {
        if (!start && originInput) {
            const result = await geocode(originInput);
            if (result) {
                start = { lat: result.lat, lng: result.lng };
                setState(s => ({ ...s, origin: start, originLabel: result.name }));
            }
        }
        if (!end && destInput) {
            const result = await geocode(destInput);
            if (result) {
                end = { lat: result.lat, lng: result.lng };
                setState(s => ({ ...s, destination: end, destinationLabel: result.name }));
            }
        }

        if (!start || !end) {
            setState(s => ({ ...s, loading: false, error: 'Please set both origin and destination.' }));
            setStatusMsg('');
            return;
        }

        // Build coordinates string with waypoints
        let coords = `${start.lng},${start.lat}`;
        state.waypoints.forEach(wp => {
            coords += `;${wp.location.lng},${wp.location.lat}`;
        });
        coords += `;${end.lng},${end.lat}`;

        setStatusMsg('🔍 Computing routes for all transport modes...');

        const profileConfig = [
            {
                id: 'car',
                label: '🚗 Car',
                color: '#3b82f6',
                url: `https://routing.openstreetmap.de/routed-car/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true&alternatives=3`,
                fallbackSpeedKmh: 50,
            },
            {
                id: 'bike',
                label: '🏍️ Bike',
                color: '#8b5cf6',
                url: `https://routing.openstreetmap.de/routed-bike/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true`,
                fallbackSpeedKmh: 18,
            },
            {
                id: 'foot',
                label: '🚶 Walking',
                color: '#ec4899',
                url: `https://routing.openstreetmap.de/routed-foot/route/v1/driving/${coords}?overview=full&geometries=geojson&steps=true`,
                fallbackSpeedKmh: 5,
            },
        ];

        // Fetch all 3 modes in parallel
        const remotePromises = profileConfig.map(p =>
            fetch(p.url).then(r => r.json()).catch(() => null)
        );

        const results = await Promise.all(remotePromises);

        const comparison: any[] = [];
        const now = new Date();

        for (let i = 0; i < results.length; i++) {
            const res = results[i];
            const cfg = profileConfig[i];
            
            if (!res || res.code !== 'Ok' || !res.routes || res.routes.length === 0) {
                comparison.push({
                    mode: cfg.label,
                    color: cfg.color,
                    distance: 0,
                    duration: 0,
                    arrivalTime: 'N/A',
                    error: true,
                    alternatives: []
                });
                continue;
            }

            // Process main route
            const route = res.routes[0];
            const distanceM = route.distance;
            const durationS = route.duration;
            
            // Calculate exact arrival time
            const arrivalDate = new Date(now.getTime() + durationS * 1000);
            const arrivalTime = arrivalDate.toLocaleTimeString('en-US', { 
                hour: '2-digit', 
                minute: '2-digit',
                hour12: true 
            });

            // Process alternative routes (for car)
            const alternatives = [];
            if (cfg.id === 'car' && res.routes.length > 1) {
                for (let j = 1; j < res.routes.length; j++) {
                    const altRoute = res.routes[j];
                    const altDuration = altRoute.duration;
                    const altArrivalDate = new Date(now.getTime() + altDuration * 1000);
                    alternatives.push({
                        route: altRoute,
                        distance: altRoute.distance,
                        duration: altDuration,
                        arrivalTime: altArrivalDate.toLocaleTimeString('en-US', { 
                            hour: '2-digit', 
                            minute: '2-digit',
                            hour12: true 
                        }),
                        polyline: {
                            decodedPoints: altRoute.geometry.coordinates.map((c: number[]) => ({ lat: c[1], lng: c[0] })),
                            encodedPolyline: '',
                        },
                    });
                }
            }

            comparison.push({
                mode: cfg.label,
                color: cfg.color,
                distance: distanceM,
                duration: durationS,
                arrivalTime,
                error: false,
                route,
                config: cfg,
                alternatives
            });
        }

        // Find the SHORTEST route by distance
        const validRoutes = comparison.filter(r => !r.error);
        if (validRoutes.length === 0) {
            setState(s => ({ ...s, loading: false, error: 'No routes found. Please try different locations.' }));
            setStatusMsg('');
            return;
        }

        // Sort by distance and get the absolute shortest
        validRoutes.sort((a, b) => a.distance - b.distance);
        const shortest = validRoutes[0];
        
        if (!shortest || !shortest.config) return;
        
        // Create alternative route objects (for car)
        const altRoutes: any[] = [];
        if (shortest.config.id === 'car' && shortest.alternatives && shortest.alternatives.length > 0) {
            shortest.alternatives.forEach((alt: any, idx: number) => {
                altRoutes.push({
                    id: `alt-${idx}`,
                    label: `Alternative ${idx + 1}`,
                    color: '#3b82f6',
                    metrics: {
                        distanceMeters: alt.distance,
                        durationSeconds: alt.duration,
                        hasTolls: false,
                        hasHighways: true,
                    },
                    polyline: {
                        decodedPoints: alt.route.geometry.coordinates.map((c: number[]) => ({ lat: c[1], lng: c[0] })),
                        encodedPolyline: '',
                    },
                    legs: [],
                    source: 'osm' as const,
                        mode: shortest.config.id === 'bike' ? 'bike' : shortest.config.id === 'foot' ? 'walking' : 'car',
                        geometry: JSON.stringify(alt.route.geometry),
                });
            });
        }
        
        // Create route object for map display - ONLY THE SHORTEST ONE
        const routeObj = {
            id: 'shortest',
            label: `🏆 Shortest Route (${shortest.mode})`,
            color: '#10b981', // Emerald green for shortest
            metrics: {
                distanceMeters: shortest.distance,
                durationSeconds: shortest.duration,
                hasTolls: false,
                hasHighways: shortest.config.id === 'car',
            },
            polyline: {
                decodedPoints: shortest.route.geometry.coordinates.map((c: number[]) => ({ lat: c[1], lng: c[0] })),
                encodedPolyline: '',
            },
            legs: [],
            source: 'osm' as const,
            mode: (shortest.config.id === 'bike' ? 'bike' : shortest.config.id === 'foot' ? 'walking' : 'car') as 'car' | 'bike' | 'walking',
            geometry: JSON.stringify(shortest.route.geometry),
        };

        setState(s => ({
            ...s,
            origin: start,
            destination: end,
            routes: [routeObj], // ONLY ONE ROUTE - THE SHORTEST
            alternativeRoutes: altRoutes, // Alternative car routes
            selectedRouteId: routeObj.id,
            loading: false,
            error: null,
            comparison,
        }));
        setStatusMsg(`✅ Shortest route found: ${shortest.mode} - ${formatDist(shortest.distance)}`);
    } catch (err) {
        setState(s => ({ ...s, loading: false, error: (err as Error).message }));
        setStatusMsg('');
    }
}, [state.origin, state.destination, state.waypoints, originInput, destInput]);

// Helper functions
const formatDist = (m: number) => m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`;
const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m} min`;
};

const selectSuggestion = (type: 'origin' | 'destination', s: Suggestion) => {
    const loc = { lat: parseFloat(s.lat), lng: parseFloat(s.lon) };
    if (type === 'origin') {
        setOriginInput(s.display_name);
        setState(prev => ({ ...prev, origin: loc, originLabel: s.display_name }));
        setOriginSuggestions([]);
    } else {
        setDestInput(s.display_name);
        setState(prev => ({ ...prev, destination: loc, destinationLabel: s.display_name }));
        setDestSuggestions([]);
    }
};

return (
    <div className="sp-shell flex h-full w-full overflow-hidden">
        {/* Sidebar */}
        <div className="sp-sidebar w-[300px] shrink-0 h-full flex flex-col">
            
            {/* Header */}
            <div className="p-4 border-b border-white/10">
                <h1 className="text-xl font-bold text-white mb-1">🗺️ ShortPath</h1>
                <p className="text-xs text-gray-400">Find the shortest route</p>
            </div>

            {/* Search Box */}
            <div className="p-4 space-y-3">
                <div>
                    <input
                        type="text"
                        placeholder="🔍 Search place..."
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
                    />
                </div>

                {/* Origin Input */}
                <div className="relative">
                    <input
                        type="text"
                        placeholder="🟢 Origin (or use My Location)"
                        value={originInput}
                        onChange={(e) => { setOriginInput(e.target.value); setState(s => ({ ...s, origin: null })); }}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-green-500"
                    />
                    {originSuggestions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-900 border border-white/10 rounded-lg shadow-xl z-50 max-h-48 overflow-y-auto">
                            {originSuggestions.map((s) => (
                                <div key={s.place_id} onClick={() => selectSuggestion('origin', s)}
                                     className="px-3 py-2 text-xs text-gray-300 hover:bg-white/10 cursor-pointer truncate">
                                    {s.display_name}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Destination Input */}
                <div className="relative">
                    <input
                        type="text"
                        placeholder="🔴 Destination"
                        value={destInput}
                        onChange={(e) => { setDestInput(e.target.value); setState(s => ({ ...s, destination: null })); }}
                        className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm focus:outline-none focus:border-red-500"
                    />
                    {destSuggestions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-gray-900 border border-white/10 rounded-lg shadow-xl z-50 max-h-48 overflow-y-auto">
                            {destSuggestions.map((s) => (
                                <div key={s.place_id} onClick={() => selectSuggestion('destination', s)}
                                     className="px-3 py-2 text-xs text-gray-300 hover:bg-white/10 cursor-pointer truncate">
                                    {s.display_name}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* My Location Button */}
                <button onClick={locateUser}
                        className="w-full px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors">
                    📍 My Current Location
                </button>

                {/* Find Route Button */}
                <button onClick={handleRouteCompute}
                        disabled={state.loading}
                        className="w-full px-3 py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white text-sm font-medium rounded-lg transition-all disabled:opacity-50">
                    {state.loading ? '⏳ Finding route...' : '🛣️ Find Shortest Route'}
                </button>
            </div>

            {/* Status Message */}
            {statusMsg && (
                <div className="px-4 py-2 bg-blue-900/30 border-t border-white/10">
                    <p className="text-xs text-blue-300">{statusMsg}</p>
                </div>
            )}

            {/* Error Message */}
            {state.error && (
                <div className="px-4 py-2 bg-red-900/30 border-t border-white/10">
                    <p className="text-xs text-red-300">{state.error}</p>
                </div>
            )}

            {/* Route Comparison */}
            {state.routes.length > 0 && state.comparison && state.comparison.length > 0 && (
                <div className="flex-1 overflow-y-auto p-4 space-y-2 border-t border-white/10">
                    <h3 className="text-sm font-semibold text-white mb-2">📊 Compare All Modes (Shortest Selected)</h3>
                    {state.comparison!.map((comp: any, idx: number) => {
                        const isShortest = state.routes[0] && comp.distance === state.routes[0].metrics.distanceMeters;
                        return (
                            <div key={idx}
                                 className={`p-3 rounded-lg border-2 transition-all ${
                                     isShortest
                                         ? 'border-emerald-500 bg-emerald-900/30 shadow-lg shadow-emerald-500/20'
                                         : comp.error
                                             ? 'border-red-500/30 bg-red-900/10'
                                             : 'border-white/10 bg-white/5 hover:border-white/20'
                                 }`}>
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className={`text-sm font-semibold ${comp.mode === '🚗 Car' ? 'text-blue-400' : comp.mode === '🏍️ Bike' ? 'text-violet-400' : 'text-pink-400'}`}>{comp.mode}</span>
                                        {isShortest && (
                                            <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded-full font-bold">
                                                🏆 SHORTEST
                                            </span>
                                        )}
                                    </div>
                                    {comp.error ? (
                                        <span className="text-xs text-red-400">❌ No route</span>
                                    ) : (
                                        <span className="text-xs text-green-400 font-semibold">✓ Available</span>
                                    )}
                                </div>
                                {!comp.error && (
                                    <>
                                        <div className="space-y-1 text-xs">
                                            <div className="flex justify-between text-gray-300">
                                                <span>📏 Distance:</span>
                                                <span className={`font-semibold ${isShortest ? 'text-emerald-300' : 'text-white'}`}>
                                                    {formatDist(comp.distance)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between text-gray-300">
                                                <span>⏱️ Duration:</span>
                                                <span className={`font-semibold ${isShortest ? 'text-emerald-300' : 'text-white'}`}>
                                                    {formatTime(comp.duration)}
                                                </span>
                                            </div>
                                            <div className="flex justify-between text-gray-300">
                                                <span>🕐 Arrive at:</span>
                                                <span className="text-yellow-300 font-bold">{comp.arrivalTime}</span>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>

        {/* Map */}
        <div className="flex-grow h-full relative">
            <MapView
                ref={mapRef}
                origin={state.origin || undefined}
                destination={state.destination || undefined}
                routes={state.routes}
                alternativeRoutes={state.alternativeRoutes || []}
                selectedRouteId={state.selectedRouteId || undefined}
                dijkstraRoute={state.dijkstraRoute || undefined}
                onSelectRoute={(id: string) => setState(s => ({ ...s, selectedRouteId: id }))}
                navigationMode={state.navigationMode}
                currentLocation={state.currentLocation || undefined}
            />
        </div>
    </div>
);
}
