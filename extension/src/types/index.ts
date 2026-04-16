// ─── Geographic primitives ────────────────────────────────────────────────────

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Bounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

// ─── Graph structures ─────────────────────────────────────────────────────────

/** A node in the road graph, identified by a geohash-derived id */
export interface GraphNode {
  id: string;
  lat: number;
  lng: number;
}

/** A directional edge between two graph nodes */
export interface GraphEdge {
  to: string;       // target node id
  weight: number;   // meters (distance) by default
  duration?: number; // seconds
  source: 'google' | 'osm';
  roadType?: string;
}

/** Adjacency list representation of the road graph */
export type Graph = Map<string, GraphEdge[]>;

// ─── Route types ──────────────────────────────────────────────────────────────

export interface RouteMetrics {
  distanceMeters: number;
  durationSeconds: number;
  durationInTrafficSeconds?: number;
  hasTolls: boolean;
  hasHighways: boolean;
}

export interface RoutePolyline {
  encodedPolyline: string;
  decodedPoints: LatLng[];
}

export interface Route {
  id: string;
  label: string;           // e.g. "Route 1", "Via Highway", etc.
  metrics: RouteMetrics;
  polyline: RoutePolyline;
  legs: RouteLeg[];
  source: 'google' | 'dijkstra' | 'osm';
  color: string;           // hex color for map rendering
  mode: 'car' | 'bike' | 'walking'; // Added mode property
  geometry: string;        // Added geometry property
}

export interface RouteLeg {
  startAddress?: string;
  endAddress?: string;
  distanceMeters: number;
  durationSeconds: number;
  steps: RouteStep[];
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  polyline: RoutePolyline;
  maneuver?: string;
}

// ─── Dijkstra result ─────────────────────────────────────────────────────────

export interface DijkstraResult {
  path: GraphNode[];
  totalWeight: number;
  visited: number;
}

// ─── OSM types ────────────────────────────────────────────────────────────────

export type OsmHighwayType =
  | 'motorway' | 'trunk' | 'primary' | 'secondary' | 'tertiary'
  | 'unclassified' | 'residential' | 'service' | 'track'
  | 'living_street' | 'road';

export interface OsmNode {
  id: number;
  lat: number;
  lon: number;
}

export interface OsmWay {
  id: number;
  nodes: number[];
  tags: { highway?: OsmHighwayType; name?: string; oneway?: string; access?: string };
}

// ─── API types ────────────────────────────────────────────────────────────────

export interface ComputeRoutesRequest {
  origin: LatLng;
  destination: LatLng;
  waypoints?: LatLng[];
  travelMode: 'driving-car' | 'foot-walking' | 'cycling-regular';
  computeAlternativeRoutes: boolean;
  routingPreference?: 'fastest' | 'shortest' | 'recommended';
}

export interface ProxyRoutesResponse {
  routes: Route[];
  error?: string;
}

// ─── App state ────────────────────────────────────────────────────────────────

export interface AppState {
  origin: LatLng | null;
  destination: LatLng | null;
  originLabel: string;
  destinationLabel: string;
  waypoints: Array<{ location: LatLng; label: string }>;
  routes: Route[];
  alternativeRoutes?: Route[];
  dijkstraRoute: Route | null;
  selectedRouteId: string | null;
  loading: boolean;
  error: string | null;
  comparison?: any[];
  settings: AppSettings;
  // Navigation State
  navigationMode: boolean;
  currentLocation: LatLng | null;
  currentStepIndex: number;
}

export interface AppSettings {
  proxyUrl: string;
  orsApiKey: string;        // OpenRouteService (free/no-card)
  useProxy: boolean;
  includeOsmRoads: boolean;
  osmHighwayTypes: OsmHighwayType[];
  travelMode: 'driving-car' | 'foot-walking' | 'cycling-regular';
  weightMode: 'distance' | 'duration';
}

export const DEFAULT_SETTINGS: AppSettings = {
  proxyUrl: '',
  orsApiKey: '',
  useProxy: false,
  includeOsmRoads: true,
  osmHighwayTypes: ['residential', 'service', 'track', 'unclassified', 'living_street'],
  travelMode: 'driving-car',
  weightMode: 'distance',
};

export interface Suggestion {
  display_name: string;
  lat: string;
  lon: string;
  place_id: number;
}

// ─── Suggestion type ─────────────────────────────────────────────────────────

/** Represents a suggestion for an input field */
export interface Suggestion {
  label: string; // Display label for the suggestion
  value: string; // Value to use when the suggestion is selected
}
