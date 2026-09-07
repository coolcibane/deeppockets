/// Distance on the surface of the earth.
///
/// FR-16 filters shops by radius from campus, so the app needs a distance that
/// is right to within a few hundred metres over the tens of kilometres a
/// student might travel. Haversine gives that, treats the earth as a sphere,
/// and needs nothing but trigonometry — no map service, no network, no key.
library;

import 'dart:math' as math;

/// A point on the earth.
class GeoPoint {
  final double latitude;
  final double longitude;

  const GeoPoint(this.latitude, this.longitude);

  @override
  bool operator ==(Object other) =>
      other is GeoPoint &&
      other.latitude == latitude &&
      other.longitude == longitude;

  @override
  int get hashCode => Object.hash(latitude, longitude);

  @override
  String toString() =>
      'GeoPoint(${latitude.toStringAsFixed(4)}, ${longitude.toStringAsFixed(4)})';
}

/// The campuses a search can measure from.
///
/// A student in residence is usually shopping from campus rather than from
/// wherever the handset last had a GPS fix, so this is the sensible default
/// origin when no location is available.
class Campuses {
  const Campuses._();

  static const GeoPoint steveBiko = GeoPoint(-29.8534, 30.9977);
  static const GeoPoint mlSultan = GeoPoint(-29.8479, 31.0179);

  /// The default origin for a radius filter.
  static const GeoPoint defaultOrigin = steveBiko;
}

/// Mean radius of the earth, in kilometres.
const double earthRadiusKm = 6371.0088;

/// Great-circle distance between two points, in kilometres.
///
/// Accurate to about 0.5% — a few metres over the distances this app deals in,
/// which is far tighter than the precision of the shop coordinates themselves.
double haversineKm(GeoPoint from, GeoPoint to) {
  final dLat = _radians(to.latitude - from.latitude);
  final dLon = _radians(to.longitude - from.longitude);

  final a = math.pow(math.sin(dLat / 2), 2) +
      math.cos(_radians(from.latitude)) *
          math.cos(_radians(to.latitude)) *
          math.pow(math.sin(dLon / 2), 2);

  return 2 * earthRadiusKm * math.asin(math.min(1, math.sqrt(a)));
}

double _radians(double degrees) => degrees * math.pi / 180;

/// A distance, rendered the way the shop screen shows it.
///
/// Under a kilometre reads in metres, because "600 m" is walkable and "0,6 km"
/// does not feel it. The comma is the South African decimal separator, matching
/// `Money.format`.
String formatDistance(double km) {
  if (km < 1) {
    final metres = (km * 1000 / 50).round() * 50;
    return '$metres m';
  }
  if (km < 10) {
    return '${km.toStringAsFixed(1).replaceAll('.', ',')} km';
  }
  return '${km.round()} km';
}
