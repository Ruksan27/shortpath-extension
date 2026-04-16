/**
 * OSM Fetcher — Retrieves road network data from the Overpass API
 * for a given bounding box and set of highway types.
 *
 * Uses the public Overpass API (overpass-api.de). For production,
 * consider deploying your own Overpass instance or caching responses.
 */

import type { OsmNode, OsmWay, OsmHighwayType } from '@/types';

const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const TIMEOUT_MS = 15_000;

// ─── Overpass Query Builder ───────────────────────────────────────────────────

/**
 * Builds an Overpass QL query that fetches all ways of the given highway types
 * within the specified bounding box, along with their referenced nodes.
 */
function buildOverpassQuery(
  south: number,
  west: number,
  north: number,
  east: number,
  highwayTypes: OsmHighwayType[],
): string {
  const bbox = `${south},${west},${north},${east}`;
  const wayFilters = highwayTypes
    .map((t) => `way["highway"="${t}"](${bbox});`)
    .join('\n  ');

  return `
[out:json][timeout:25];
(
  ${wayFilters}
);
out body;
>;
out skel qt;
  `.trim();
}

// ─── OSM Response Parser ──────────────────────────────────────────────────────

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[];
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

function parseOverpassResponse(data: OverpassResponse): {
  nodes: Map<number, OsmNode>;
  ways: OsmWay[];
} {
  const nodes = new Map<number, OsmNode>();
  const ways: OsmWay[] = [];

  for (const el of data.elements) {
    if (el.type === 'node' && el.lat !== undefined && el.lon !== undefined) {
      nodes.set(el.id, { id: el.id, lat: el.lat, lon: el.lon });
    } else if (el.type === 'way' && el.nodes) {
      ways.push({
        id: el.id,
        nodes: el.nodes,
        tags: {
          highway: el.tags?.highway as OsmHighwayType | undefined,
          name: el.tags?.name,
          oneway: el.tags?.oneway,
          access: el.tags?.access,
        },
      });
    }
  }

  return { nodes, ways };
}

// ─── Main fetch function ──────────────────────────────────────────────────────

export interface OsmFetchResult {
  nodes: Map<number, OsmNode>;
  ways: OsmWay[];
  nodeCount: number;
  wayCount: number;
}

/**
 * Fetches OSM road data for the given bounding box.
 * Returns parsed nodes and ways ready to be fed into GraphBuilder.
 *
 * @throws Error if the Overpass API returns an error or times out.
 */
export async function fetchOsmRoads(
  south: number,
  west: number,
  north: number,
  east: number,
  highwayTypes: OsmHighwayType[],
  signal?: AbortSignal,
): Promise<OsmFetchResult> {
  const query = buildOverpassQuery(south, west, north, east, highwayTypes);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const combinedSignal = signal ?? controller.signal;

  let response: Response;
  try {
    response = await fetch(OVERPASS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: combinedSignal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if ((err as Error).name === 'AbortError') {
      throw new Error('OSM fetch timed out. Try a smaller area or fewer road types.');
    }
    throw new Error(`OSM fetch failed: ${(err as Error).message}`);
  }

  clearTimeout(timeoutId);

  if (!response.ok) {
    throw new Error(`Overpass API error: HTTP ${response.status}`);
  }

  const data = (await response.json()) as OverpassResponse;

  if (!data.elements) {
    throw new Error('Overpass API returned unexpected response format.');
  }

  const { nodes, ways } = parseOverpassResponse(data);

  return {
    nodes,
    ways,
    nodeCount: nodes.size,
    wayCount: ways.length,
  };
}

/**
 * Estimates if a bounding box is too large for a safe Overpass query.
 * Returns true if area exceeds ~25 km² (roughly 5km × 5km).
 */
export function isBoundingBoxTooLarge(
  south: number, west: number, north: number, east: number,
): boolean {
  const latKm = (north - south) * 111;
  const lngKm = (east - west) * 111 * Math.cos(((north + south) / 2) * (Math.PI / 180));
  return latKm * lngKm > 25;
}
