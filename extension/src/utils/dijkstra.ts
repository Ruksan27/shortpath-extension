/**
 * Dijkstra's shortest path algorithm using a binary min-heap priority queue.
 * Runs in O((V + E) log V) time.
 *
 * This module is designed to run inside a Web Worker to avoid blocking the UI.
 */

import type { Graph, GraphNode, DijkstraResult } from '@/types';

// ─── Min-Heap Priority Queue ──────────────────────────────────────────────────

interface HeapItem {
  nodeId: string;
  priority: number;
}

class MinHeap {
  private heap: HeapItem[] = [];

  get size(): number {
    return this.heap.length;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  push(item: HeapItem): void {
    this.heap.push(item);
    this._bubbleUp(this.heap.length - 1);
  }

  pop(): HeapItem | undefined {
    if (this.heap.length === 0) return undefined;
    const top = this.heap[0];
    const last = this.heap.pop()!;
    if (this.heap.length > 0) {
      this.heap[0] = last;
      this._sinkDown(0);
    }
    return top;
  }

  private _bubbleUp(i: number): void {
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.heap[parent].priority <= this.heap[i].priority) break;
      [this.heap[i], this.heap[parent]] = [this.heap[parent], this.heap[i]];
      i = parent;
    }
  }

  private _sinkDown(i: number): void {
    const n = this.heap.length;
    while (true) {
      let smallest = i;
      const l = 2 * i + 1;
      const r = 2 * i + 2;
      if (l < n && this.heap[l].priority < this.heap[smallest].priority) smallest = l;
      if (r < n && this.heap[r].priority < this.heap[smallest].priority) smallest = r;
      if (smallest === i) break;
      [this.heap[i], this.heap[smallest]] = [this.heap[smallest], this.heap[i]];
      i = smallest;
    }
  }
}

// ─── Dijkstra ─────────────────────────────────────────────────────────────────

/**
 * Runs Dijkstra's algorithm on the given graph from `startId` to `endId`.
 * `weightKey` selects whether to use 'weight' (distance) or 'duration'.
 *
 * @returns DijkstraResult with the shortest path, total cost, and visited count.
 *          Returns null if no path exists.
 */
export function dijkstra(
  graph: Graph,
  nodeMap: Map<string, GraphNode>,
  startId: string,
  endId: string,
  weightKey: 'weight' | 'duration' = 'weight',
): DijkstraResult | null {
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const pq = new MinHeap();

  // Initialize all distances as Infinity
  for (const id of graph.keys()) {
    dist.set(id, Infinity);
    prev.set(id, null);
  }

  // Also initialize nodes referenced only as edge targets
  for (const edges of graph.values()) {
    for (const edge of edges) {
      if (!dist.has(edge.to)) {
        dist.set(edge.to, Infinity);
        prev.set(edge.to, null);
      }
    }
  }

  if (!dist.has(startId)) {
    console.warn('[Dijkstra] Start node not found in graph:', startId);
    return null;
  }

  dist.set(startId, 0);
  pq.push({ nodeId: startId, priority: 0 });

  let visited = 0;

  while (!pq.isEmpty()) {
    const { nodeId: u, priority: uDist } = pq.pop()!;

    // Skip stale entries
    if (uDist > (dist.get(u) ?? Infinity)) continue;

    visited++;

    // Early exit if we've reached the destination
    if (u === endId) break;

    const edges = graph.get(u) ?? [];
    for (const edge of edges) {
      const edgeWeight = weightKey === 'duration' ? (edge.duration ?? edge.weight) : edge.weight;
      const alt = (dist.get(u) ?? Infinity) + edgeWeight;

      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
        pq.push({ nodeId: edge.to, priority: alt });
      }
    }
  }

  // Check reachability
  const totalWeight = dist.get(endId) ?? Infinity;
  if (totalWeight === Infinity) {
    console.warn('[Dijkstra] No path found from', startId, 'to', endId);
    return null;
  }

  // Reconstruct path
  const path: GraphNode[] = [];
  let current: string | null = endId;

  while (current !== null) {
    const node = nodeMap.get(current);
    if (node) path.unshift(node);
    current = prev.get(current) ?? null;
  }

  return { path, totalWeight, visited };
}

/**
 * Finds the closest graph node to a given LatLng coordinate using squared Euclidean distance.
 * Used to snap origin/destination to the road graph.
 * 
 * Note: For large graphs (>10k nodes), consider implementing a spatial index (R-tree, kd-tree)
 * for O(log n) lookup instead of O(n) brute-force.
 */
export function findClosestNode(
  nodeMap: Map<string, GraphNode>,
  target: { lat: number; lng: number },
): string | null {
  let bestId: string | null = null;
  let bestDist = Infinity;

  for (const [id, node] of nodeMap.entries()) {
    const d = Math.pow(node.lat - target.lat, 2) + Math.pow(node.lng - target.lng, 2);
    if (d < bestDist) {
      bestDist = d;
      bestId = id;
    }
  }

  return bestId;
}
