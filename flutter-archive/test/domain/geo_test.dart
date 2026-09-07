import 'package:deep_pockets/domain/rules/geo.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-212 .. T-220 — distance on the earth (FR-16).
///
/// Checked against distances that can be verified independently rather than
/// against whatever the function happens to return.
void main() {
  group('haversineKm', () {
    test('T-212 a point is no distance from itself', () {
      expect(haversineKm(Campuses.steveBiko, Campuses.steveBiko), 0);
    });

    test('T-213 the two DUT campuses are about 2 km apart', () {
      // Steve Biko and ML Sultan are a short walk apart in central Durban.
      final km = haversineKm(Campuses.steveBiko, Campuses.mlSultan);
      expect(km, closeTo(2.0, 0.5));
    });

    test('T-214 Durban to Johannesburg is about 500 km', () {
      // A known long distance, to catch an error in the radius or the units
      // that a two-kilometre hop would hide.
      const durban = GeoPoint(-29.8587, 31.0218);
      const johannesburg = GeoPoint(-26.2041, 28.0473);
      expect(haversineKm(durban, johannesburg), closeTo(500, 15));
    });

    test('T-215 one degree of latitude is about 111 km, anywhere', () {
      // Meridians are great circles, so this holds at every longitude.
      for (final lon in [0.0, 31.0, -75.0, 179.0]) {
        expect(
          haversineKm(GeoPoint(0, lon), GeoPoint(1, lon)),
          closeTo(111.19, 0.1),
        );
      }
    });

    test('T-216 a degree of longitude shrinks towards the poles', () {
      final atEquator = haversineKm(const GeoPoint(0, 0), const GeoPoint(0, 1));
      final atDurban =
          haversineKm(const GeoPoint(-29.85, 0), const GeoPoint(-29.85, 1));

      expect(atEquator, closeTo(111.19, 0.1));
      // cos(29.85°) is about 0.867.
      expect(atDurban, closeTo(111.19 * 0.867, 0.5));
      expect(atDurban, lessThan(atEquator));
    });

    test('T-217 distance is symmetric', () {
      const a = GeoPoint(-29.8534, 30.9977);
      const b = GeoPoint(-29.7256, 31.0654);
      expect(haversineKm(a, b), closeTo(haversineKm(b, a), 1e-9));
    });

    test('T-218 antipodes are half the circumference apart', () {
      final km = haversineKm(const GeoPoint(0, 0), const GeoPoint(0, 180));
      expect(km, closeTo(earthRadiusKm * 3.14159265, 1));
    });
  });

  group('formatDistance', () {
    test('T-219 under a kilometre reads in metres', () {
      // "600 m" is walkable in a way "0,6 km" does not feel.
      expect(formatDistance(0.6), '600 m');
      expect(formatDistance(0.32), '300 m');
      expect(formatDistance(0.05), '50 m');
    });

    test('T-220 above a kilometre uses the South African comma', () {
      expect(formatDistance(1.2), '1,2 km');
      expect(formatDistance(9.9), '9,9 km');
      // Past ten, the decimal is noise.
      expect(formatDistance(22.4), '22 km');
    });
  });
}
