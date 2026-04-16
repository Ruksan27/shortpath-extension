import type { LatLng } from '@/types';

/**
 * Decodes a Google Maps encoded polyline string into an array of LatLng points.
 * Uses the standard Google Maps Polyline Encoding Algorithm.
 * See: https://developers.google.com/maps/documentation/utilities/polylinealgorithm
 */
export function decodePolyline(encoded: string): LatLng[] {
  const points: LatLng[] = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b: number;
    let shift = 0;
    let result = 0;

    // Decode latitude
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    // Decode longitude
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    points.push({ lat: lat / 1e5, lng: lng / 1e5 });
  }

  return points;
}

/**
 * Encodes an array of LatLng points into a Google Maps encoded polyline string.
 */
export function encodePolyline(points: LatLng[]): string {
  let output = '';
  let prevLat = 0;
  let prevLng = 0;

  for (const point of points) {
    const lat = Math.round(point.lat * 1e5);
    const lng = Math.round(point.lng * 1e5);

    output += encodeNumber(lat - prevLat);
    output += encodeNumber(lng - prevLng);

    prevLat = lat;
    prevLng = lng;
  }

  return output;
}

function encodeNumber(num: number): string {
  let n = num < 0 ? ~(num << 1) : num << 1;
  let output = '';

  while (n >= 0x20) {
    output += String.fromCharCode(((n & 0x1f) | 0x20) + 63);
    n >>= 5;
  }
  output += String.fromCharCode(n + 63);

  return output;
}

/**
 * Calculates the Haversine distance between two LatLng points in meters.
 */
export function haversineDistance(a: LatLng, b: LatLng): number {
  const R = 6_371_000; // Earth radius in meters
  const φ1 = (a.lat * Math.PI) / 180;
  const φ2 = (b.lat * Math.PI) / 180;
  const Δφ = ((b.lat - a.lat) * Math.PI) / 180;
  const Δλ = ((b.lng - a.lng) * Math.PI) / 180;

  const sinΔφ = Math.sin(Δφ / 2);
  const sinΔλ = Math.sin(Δλ / 2);

  const a2 =
    sinΔφ * sinΔφ + Math.cos(φ1) * Math.cos(φ2) * sinΔλ * sinΔλ;

  const c = 2 * Math.atan2(Math.sqrt(a2), Math.sqrt(1 - a2));

  return R * c;
}

/**
 * Computes a simple bounding box around a set of points with optional padding in meters.
 */
export function computeBounds(
  points: LatLng[],
  paddingMeters = 200,
): { south: number; west: number; north: number; east: number } {
  if (points.length === 0) {
    throw new Error('Cannot compute bounds of empty point array');
  }

  let minLat = points[0].lat;
  let maxLat = points[0].lat;
  let minLng = points[0].lng;
  let maxLng = points[0].lng;

  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lng < minLng) minLng = p.lng;
    if (p.lng > maxLng) maxLng = p.lng;
  }

  // Convert padding meters to degrees (approximate)
  const latPad = paddingMeters / 111_000;
  const midLat = (minLat + maxLat) / 2;
  const lngPad = paddingMeters / (111_000 * Math.cos((midLat * Math.PI) / 180));

  return {
    south: minLat - latPad,
    west: minLng - lngPad,
    north: maxLat + latPad,
    east: maxLng + lngPad,
  };
}
