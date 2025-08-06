import { Coordinates, BoundingBox, PolygonGeometry } from '@/store/types/polygon';

/**
 * Calculate the centroid of a polygon using the shoelace formula
 */
export function calculateCentroid(coordinates: Coordinates[]): Coordinates {
  if (coordinates.length === 0) {
    throw new Error('Cannot calculate centroid of empty coordinates array');
  }

  if (coordinates.length === 1) {
    return coordinates[0];
  }

  let totalArea = 0;
  let centroidLat = 0;
  let centroidLng = 0;

  for (let i = 0; i < coordinates.length; i++) {
    const j = (i + 1) % coordinates.length;
    const xi = coordinates[i].lng;
    const yi = coordinates[i].lat;
    const xj = coordinates[j].lng;
    const yj = coordinates[j].lat;

    const a = xi * yj - xj * yi;
    totalArea += a;
    centroidLat += (yi + yj) * a;
    centroidLng += (xi + xj) * a;
  }

  totalArea *= 0.5;
  centroidLat /= (6 * totalArea);
  centroidLng /= (6 * totalArea);

  return {
    lat: Math.abs(centroidLat),
    lng: Math.abs(centroidLng)
  };
}

/**
 * Calculate bounding box for a set of coordinates
 */
export function calculateBoundingBox(coordinates: Coordinates[]): BoundingBox {
  if (coordinates.length === 0) {
    throw new Error('Cannot calculate bounding box of empty coordinates array');
  }

  const lats = coordinates.map(coord => coord.lat);
  const lngs = coordinates.map(coord => coord.lng);

  return {
    north: Math.max(...lats),
    south: Math.min(...lats),
    east: Math.max(...lngs),
    west: Math.min(...lngs)
  };
}

/**
 * Calculate polygon area using Haversine formula (in square meters)
 */
export function calculatePolygonArea(coordinates: Coordinates[]): number {
  if (coordinates.length < 3) {
    return 0;
  }

  const earthRadiusKm = 6371;
  let area = 0;

  for (let i = 0; i < coordinates.length; i++) {
    const j = (i + 1) % coordinates.length;
    const lat1 = coordinates[i].lat * Math.PI / 180;
    const lat2 = coordinates[j].lat * Math.PI / 180;
    const deltaLng = (coordinates[j].lng - coordinates[i].lng) * Math.PI / 180;

    area += deltaLng * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  area = Math.abs(area * earthRadiusKm * earthRadiusKm / 2);
  return area * 1000000; // Convert to square meters
}

/**
 * Check if a point is inside a polygon using ray casting algorithm
 */
export function isPointInPolygon(point: Coordinates, polygon: Coordinates[]): boolean {
  const x = point.lng;
  const y = point.lat;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].lng;
    const yi = polygon[i].lat;
    const xj = polygon[j].lng;
    const yj = polygon[j].lat;

    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }

  return inside;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export function calculateDistance(coord1: Coordinates, coord2: Coordinates): number {
  const R = 6371000; // Earth's radius in meters
  const lat1Rad = coord1.lat * Math.PI / 180;
  const lat2Rad = coord2.lat * Math.PI / 180;
  const deltaLatRad = (coord2.lat - coord1.lat) * Math.PI / 180;
  const deltaLngRad = (coord2.lng - coord1.lng) * Math.PI / 180;

  const a = Math.sin(deltaLatRad / 2) * Math.sin(deltaLatRad / 2) +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) *
    Math.sin(deltaLngRad / 2) * Math.sin(deltaLngRad / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Simplify polygon using Douglas-Peucker algorithm
 */
export function simplifyPolygon(coordinates: Coordinates[], tolerance: number = 0.0001): Coordinates[] {
  if (coordinates.length <= 2) return coordinates;

  function perpendicularDistance(point: Coordinates, lineStart: Coordinates, lineEnd: Coordinates): number {
    const area = Math.abs(
      0.5 * (lineStart.lng * (lineEnd.lat - point.lat) +
        lineEnd.lng * (point.lat - lineStart.lat) +
        point.lng * (lineStart.lat - lineEnd.lat))
    );
    const bottom = calculateDistance(lineStart, lineEnd);
    return (2 * area) / bottom;
  }

  function douglasPeucker(points: Coordinates[], tolerance: number): Coordinates[] {
    if (points.length <= 2) return points;

    let maxDistance = 0;
    let maxIndex = 0;

    for (let i = 1; i < points.length - 1; i++) {
      const distance = perpendicularDistance(points[i], points[0], points[points.length - 1]);
      if (distance > maxDistance) {
        maxDistance = distance;
        maxIndex = i;
      }
    }

    if (maxDistance > tolerance) {
      const firstHalf = douglasPeucker(points.slice(0, maxIndex + 1), tolerance);
      const secondHalf = douglasPeucker(points.slice(maxIndex), tolerance);
      return firstHalf.slice(0, -1).concat(secondHalf);
    }

    return [points[0], points[points.length - 1]];
  }

  return douglasPeucker(coordinates, tolerance);
}