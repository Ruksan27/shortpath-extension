/**
 * Graph Builder — Constructs an adjacency-list road graph by merging:
 *   1. Google Maps encoded polylines (from Routes API responses)
 *   2. OpenStreetMap way data (from osmFetcher)
 *
 * Nodes are identified by a geohash-like key at ~1m precision.
 */

import type { Graph, GraphEdge, GraphNode, LatLng, OsmWay, OsmNode } from '@/types';
import { haversineDistance } from './polylineDecoder';

// ─── Node ID generation ───────────────────────────────────────────────────────

/**
 * Creates a stable node ID from a coordinate, rounded to ~1.1m precision.
 * Avoids float equality issues when merging nodes from different data sources.
 */
function nodeId(lat: number, lng: number): string {
  return `${Math.round(lat * 1e5)},${Math.round(lng * 1e5)}`;
}

// ─── Graph Builder Class ──────────────────────────────────────────────────────

export class GraphBuilder {
  private graph: Graph = new Map();
  private nodeMap: Map<string, GraphNode> = new Map();

  /** Returns the built adjacency list */
  getGraph(): Graph {
    return this.graph;
  }

  /** Returns the node id → GraphNode lookup map */
  getNodeMap(): Map<string, GraphNode> {
    return this.nodeMap;
  }

  /** Total number of nodes */
  get nodeCount(): number {
    return this.nodeMap.size;
  }

  /** Total number of directed edges */
  get edgeCount(): number {
    let count = 0;
    for (const edges of this.graph.values()) count += edges.length;
    return count;
  }

  // ─── Internals ──────────────────────────────────────────────────────────────

  private ensureNode(lat: number, lng: number): string {
    const id = nodeId(lat, lng);
    if (!this.nodeMap.has(id)) {
      this.nodeMap.set(id, { id, lat, lng });
      this.graph.set(id, []);
    }
    return id;
  }

  private addEdge(
    fromId: string,
    toId: string,
    weight: number,
    source: 'google' | 'osm',
    duration?: number,
    roadType?: string,
  ): void {
    const edges = this.graph.get(fromId) ?? [];

    // Avoid duplicate edges to the same target from the same source
    const exists = edges.some((e) => e.to === toId && e.source === source);
    if (!exists) {
      const edge: GraphEdge = { to: toId, weight, source, roadType };
      if (duration !== undefined) edge.duration = duration;
      edges.push(edge);
      this.graph.set(fromId, edges);
    }
  }

  // ─── Public builders ────────────────────────────────────────────────────────

  /**
   * Ingests a decoded polyline (array of LatLng) into the graph.
   * Each consecutive pair of points becomes a bidirectional edge.
   *
   * @param points   Decoded polyline coordinate array
   * @param duration Total leg duration in seconds (optional, distributed uniformly)
   * @param source   'google' | 'osm'
   * @param roadType Road type label (e.g. 'highway', 'residential')
   */
  addPolyline(
    points: LatLng[],
    duration?: number,
    source: 'google' | 'osm' = 'google',
    roadType?: string,
  ): void {
    if (points.length < 2) return;

    // Compute total polyline length to distribute duration proportionally
    let totalDist = 0;
    const segDists: number[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const d = haversineDistance(points[i], points[i + 1]);
      segDists.push(d);
      totalDist += d;
    }

    const nodeIds: string[] = points.map((p) => this.ensureNode(p.lat, p.lng));

    for (let i = 0; i < nodeIds.length - 1; i++) {
      const fromId = nodeIds[i];
      const toId = nodeIds[i + 1];
      const dist = segDists[i];

      let segDuration: number | undefined;
      if (duration !== undefined && totalDist > 0) {
        segDuration = (segDists[i] / totalDist) * duration;
      }

      // Bidirectional by default — OSM one-way handling is done in addOsmWays
      this.addEdge(fromId, toId, dist, source, segDuration, roadType);
      this.addEdge(toId, fromId, dist, source, segDuration, roadType);
    }
  }

  /**
   * Ingests OSM ways into the graph. Respects one-way restrictions.
   *
   * @param ways    Array of parsed OSM way objects
   * @param osmNodes Map from OSM node id → OsmNode (lat/lon)
   */
  addOsmWays(ways: OsmWay[], osmNodes: Map<number, OsmNode>): void {
    for (const way of ways) {
      const { nodes: nodeIds, tags } = way;
      const roadType = tags.highway ?? 'road';
      const isOneway =
        tags.oneway === 'yes' ||
        tags.oneway === '1' ||
        tags.highway === 'motorway' ||
        tags.highway === 'trunk';

      // Resolve OSM node ids to lat/lon pairs
      const coords: LatLng[] = [];
      for (const nid of nodeIds) {
        const n = osmNodes.get(nid);
        if (n) coords.push({ lat: n.lat, lng: n.lon });
      }

      if (coords.length < 2) continue;

      const graphNodeIds: string[] = coords.map((c) => this.ensureNode(c.lat, c.lng));

      for (let i = 0; i < graphNodeIds.length - 1; i++) {
        const fromId = graphNodeIds[i];
        const toId = graphNodeIds[i + 1];
        const dist = haversineDistance(coords[i], coords[i + 1]);

        // Forward direction always
        this.addEdge(fromId, toId, dist, 'osm', undefined, roadType);

        // Reverse only if not one-way
        if (!isOneway) {
          this.addEdge(toId, fromId, dist, 'osm', undefined, roadType);
        }
      }
    }
  }

  /**
   * Snaps a raw LatLng to the nearest graph node.
   * Uses squared Euclidean distance (fast — fine for small bounding boxes).
   * 
   * Performance: O(n) where n is number of nodes.
   * For large graphs (>10k nodes), consider using a spatial index.
   */
  snapToGraph(target: LatLng): string | null {
    let bestId: string | null = null;
    let bestDist = Infinity;

    for (const [id, node] of this.nodeMap.entries()) {
      const d = Math.pow(node.lat - target.lat, 2) + Math.pow(node.lng - target.lng, 2);
      if (d < bestDist) {
        bestDist = d;
        bestId = id;
      }
    }

    return bestId;
  }

  /**
   * Clears the graph (for re-computation with new data)
   */
  reset(): void {
    this.graph.clear();
    this.nodeMap.clear();
  }

  /**
   * Removes duplicate edges and optimizes graph structure.
   * Call this after adding all data to reduce memory usage.
   */
  optimize(): void {
    // Remove self-loops
    for (const [nodeId, edges] of this.graph.entries()) {
      this.graph.set(
        nodeId,
        edges.filter(edge => edge.to !== nodeId)
      );
    }

    // Merge duplicate edges (keep minimum weight)
    for (const [nodeId, edges] of this.graph.entries()) {
      const edgeMap = new Map<string, GraphEdge>();
      
      for (const edge of edges) {
        const existing = edgeMap.get(edge.to);
        if (!existing || edge.weight < existing.weight) {
          edgeMap.set(edge.to, edge);
        }
      }
      
      this.graph.set(nodeId, Array.from(edgeMap.values()));
    }
  }
}
