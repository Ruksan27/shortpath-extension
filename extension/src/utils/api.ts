import type { AppSettings, ComputeRoutesRequest, ProxyRoutesResponse, Route } from '@/types';

/**
 * Normalizes route colors across alternative routes.
 */
const ROUTE_COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6'];

/**
 * Dispatches a route request either through the backend proxy
 * or directly to the OpenRouteService (ORS) API.
 */
export async function computeRoutes(
  request: ComputeRoutesRequest,
  settings: AppSettings
): Promise<ProxyRoutesResponse> {
  if (settings.useProxy) {
    return _fetchFromProxy(request, settings.proxyUrl);
  } else {
    return _fetchDirectORS(request, settings.orsApiKey);
  }
}

async function _fetchFromProxy(
  request: ComputeRoutesRequest,
  proxyUrl: string
): Promise<ProxyRoutesResponse> {
  const url = `${proxyUrl.replace(/\/+$/, '')}/api/routes`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (!res.ok) {
    let errorMsg = `Server error: ${res.status}`;
    try {
      const errJson = await res.json();
      errorMsg = errJson.error || errorMsg;
    } catch {
      // ignore
    }
    return { routes: [], error: errorMsg };
  }

  const data = await res.json();
  return data;
}

/**
 * Fetches routing data from OpenRouteService (ORS) - 100% Free / No Card
 */
async function _fetchDirectORS(
  request: ComputeRoutesRequest,
  apiKey: string
): Promise<ProxyRoutesResponse> {
  // ORS works without a key for limited OSRM-like demo, but official ORS needs a free key
  // If no key provided, we fallback to a public demo instance of OSRM for immediate testing
  if (!apiKey) {
    return _fetchOSRM(request);
  }

  const profile = request.travelMode || 'driving-car'; // ORS uses driving-car, foot-walking, etc.
  const url = `https://api.openrouteservice.org/v2/directions/${profile}/geojson`;

  const body = {
    coordinates: [
        [request.origin.lng, request.origin.lat],
        [request.destination.lng, request.destination.lat]
    ],
    // ORS doesn't easily support 'alternatives: true' in standard free POST? 
    // Usually need a different endpoint, but we simulate alternatives if needed or just return primary.
    preference: 'fastest'
  };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': apiKey
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();
      return { routes: [], error: `ORS Error (${res.status}): ${err.error?.message || 'Unknown'}` };
    }

    const data = await res.json();
    
    // Transform ORS GeoJSON into our Route format
    const routes: Route[] = (data.features || []).map((f: any, idx: number) => {
      const props = f.properties.summary;
      return {
        id: `ors-route-${idx}`,
        label: idx === 0 ? 'Optimal Route' : `Alternative ${idx}`,
        metrics: {
          distanceMeters: props.distance,
          durationSeconds: props.duration,
          hasTolls: false, 
          hasHighways: true,
        },
        polyline: {
          // ORS geometry is usually already coordinates, but we need encoded or similar
          // We'll store it as decodedPoints directly if needed, or encode it. 
          // Our MapView handles encodedPolyline via decodePolyline, so let's mock it.
          // For now, we'll store a mock and fix polyline logic in MapView.tsx if needed.
          encodedPolyline: '', // MapView will handle the feature coordinate array if we update it
          decodedPoints: f.geometry.coordinates.map((c: any) => ({ lat: c[1], lng: c[0] }))
        },
        legs: [],
        source: 'osm' as const,
        color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
      };
    });

    return { routes };

  } catch (error) {
    return { routes: [], error: (error as Error).message };
  }
}

/**
 * Fallback to standard OSRM demo server (Keyless, free for testing)
 */
async function _fetchOSRM(request: ComputeRoutesRequest): Promise<ProxyRoutesResponse> {
    const url = `https://router.project-osrm.org/route/v1/driving/${request.origin.lng},${request.origin.lat};${request.destination.lng},${request.destination.lat}?overview=full&geometries=geojson`;

    try {
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.code !== 'Ok') {
            return { routes: [], error: `OSRM Error: ${data.code}` };
        }

        const routes: Route[] = data.routes.map((r: any, idx: number) => ({
            id: `osrm-route-${idx}`,
            label: 'OSM Route',
            metrics: {
                distanceMeters: r.distance,
                durationSeconds: r.duration,
                hasTolls: false,
                hasHighways: true
            },
            polyline: {
                encodedPolyline: '',
                decodedPoints: r.geometry.coordinates.map((c: any) => ({ lat: c[1], lng: c[0] }))
            },
            legs: [],
            source: 'osm' as const,
            color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
        }));

        return { routes };
    } catch (error) {
        return { routes: [], error: (error as Error).message };
    }
}
