import { describe, it, expect } from 'vitest';
import {
  Campuses,
  GeoPoint,
  earthRadiusKm,
  formatDistance,
  haversineKm,
} from './geo';

/**
 * T-212 .. T-220 — distance on the earth (FR-16).
 *
 * Checked against distances that can be verified independently rather than
 * against whatever the function happens to return.
 */

describe('haversineKm', () => {
  it('T-212 a point is no distance from itself', () => {
    expect(haversineKm(Campuses.steveBiko, Campuses.steveBiko)).toBe(0);
  });

  it('T-213 the two DUT campuses are about 2 km apart', () => {
    // Steve Biko and ML Sultan are a short walk apart in central Durban.
    const km = haversineKm(Campuses.steveBiko, Campuses.mlSultan);
    expect(Math.abs(km - 2.0)).toBeLessThanOrEqual(0.5);
  });

  it('T-214 Durban to Johannesburg is about 500 km', () => {
    // A known long distance, to catch an error in the radius or the units
    // that a two-kilometre hop would hide.
    const durban = new GeoPoint(-29.8587, 31.0218);
    const johannesburg = new GeoPoint(-26.2041, 28.0473);
    expect(Math.abs(haversineKm(durban, johannesburg) - 500)).toBeLessThanOrEqual(15);
  });

  it('T-215 one degree of latitude is about 111 km, anywhere', () => {
    // Meridians are great circles, so this holds at every longitude.
    for (const lon of [0.0, 31.0, -75.0, 179.0]) {
      expect(
        Math.abs(haversineKm(new GeoPoint(0, lon), new GeoPoint(1, lon)) - 111.19)
      ).toBeLessThanOrEqual(0.1);
    }
  });

  it('T-216 a degree of longitude shrinks towards the poles', () => {
    const atEquator = haversineKm(new GeoPoint(0, 0), new GeoPoint(0, 1));
    const atDurban = haversineKm(
      new GeoPoint(-29.85, 0),
      new GeoPoint(-29.85, 1)
    );

    expect(Math.abs(atEquator - 111.19)).toBeLessThanOrEqual(0.1);
    // cos(29.85°) is about 0.867.
    expect(Math.abs(atDurban - 111.19 * 0.867)).toBeLessThanOrEqual(0.5);
    expect(atDurban).toBeLessThan(atEquator);
  });

  it('T-217 distance is symmetric', () => {
    const a = new GeoPoint(-29.8534, 30.9977);
    const b = new GeoPoint(-29.7256, 31.0654);
    expect(Math.abs(haversineKm(a, b) - haversineKm(b, a))).toBeLessThanOrEqual(1e-9);
  });

  it('T-218 antipodes are half the circumference apart', () => {
    const km = haversineKm(new GeoPoint(0, 0), new GeoPoint(0, 180));
    expect(Math.abs(km - earthRadiusKm * 3.14159265)).toBeLessThanOrEqual(1);
  });
});

describe('formatDistance', () => {
  it('T-219 under a kilometre reads in metres', () => {
    // "600 m" is walkable in a way "0,6 km" does not feel.
    expect(formatDistance(0.6)).toBe('600 m');
    expect(formatDistance(0.32)).toBe('300 m');
    expect(formatDistance(0.05)).toBe('50 m');
  });

  it('T-220 above a kilometre uses the South African comma', () => {
    expect(formatDistance(1.2)).toBe('1,2 km');
    expect(formatDistance(9.9)).toBe('9,9 km');
    // Past ten, the decimal is noise.
    expect(formatDistance(22.4)).toBe('22 km');
  });
});
