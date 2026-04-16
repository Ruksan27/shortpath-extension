import { fetchOsmRoads } from './utils/osmFetcher';
import { GraphBuilder } from './utils/graphBuilder';
import { dijkstra } from './utils/dijkstra';
import { haversineDistance } from './utils/polylineDecoder';

// Expose these useful routing classes/functions to the global window
// so that the vanilla map-app can use them.
(window as any).ShortPathRouting = {
    fetchOsmRoads,
    GraphBuilder,
    dijkstra,
    haversineDistance
};
