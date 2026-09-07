/**
 * Distance on the surface of the earth.
 *
 * FR-16 filters shops by radius from campus, so the app needs a distance that
 * is right to within a few hundred metres over the tens of kilometres a
 * student might travel. Haversine gives that, treats the earth as a sphere,
 * and needs nothing but trigonometry — no map service, no network, no key.
 */

import { roundHalfAwayFromZero } from '../money';

/** A point on the earth. */
export class GeoPoint {
  readonly latitude: number;
  readonly longitude: number;

  constructor(latitude: number, longitude: number) {
    this.latitude = latitude;
    this.longitude = longitude;
  }

  equals(other: GeoPoint): boolean {
    return (
      other.latitude === this.latitude && other.longitude === this.longitude
    );
  }

  toString(): string {
    return `GeoPoint(${this.latitude.toFixed(4)}, ${this.longitude.toFixed(4)})`;
  }
}

/**
 * The campuses a search can measure from.
 *
 * A student in residence is usually shopping from campus rather than from
 * wherever the handset last had a GPS fix, so this is the sensible default
 * origin when no location is available.
 */
export const Campuses = {
  steveBiko: new GeoPoint(-29.8534, 30.9977),
  mlSultan: new GeoPoint(-29.8479, 31.0179),
} as const;

/** The default origin for a radius filter. */
export const defaultOrigin: GeoPoint = Campuses.steveBiko;

/** Mean radius of the earth, in kilometres. */
export const earthRadiusKm = 6371.0088;

/**
 * Great-circle distance between two points, in kilometres.
 *
 * Accurate to about 0.5% — a few metres over the distances this app deals in,
 * which is far tighter than the precision of the shop coordinates themselves.
 */
export function haversineKm(from: GeoPoint, to: GeoPoint): number {
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.min(1, Math.sqrt(a)));
}

function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * A distance, rendered the way the shop screen shows it.
 *
 * Under a kilometre reads in metres, because "600 m" is walkable and "0,6 km"
 * does not feel it. The comma is the South African decimal separator, matching
 * `Money.format`.
 */
export function formatDistance(km: number): string {
  if (km < 1) {
    const metres = roundHalfAwayFromZero((km * 1000) / 50) * 50;
    return `${metres} m`;
  }
  if (km < 10) {
    return `${km.toFixed(1).replace('.', ',')} km`;
  }
  return `${roundHalfAwayFromZero(km)} km`;
}
