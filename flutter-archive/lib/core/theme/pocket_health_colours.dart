import 'package:flutter/widgets.dart';

import '../../domain/models/pocket_health.dart';
import 'app_colours.dart';

/// The three colours a health state needs: a bar, a badge wash, and the text
/// that sits on that wash.
@immutable
class HealthPalette {
  /// The progress bar, and any solid fill.
  final Color bar;

  /// The badge background.
  final Color tint;

  /// Text and icons on [tint].
  final Color on;

  const HealthPalette({required this.bar, required this.tint, required this.on});
}

/// The one place a status colour is chosen.
///
/// FR-05 thresholds decide the [PocketHealth]; this decides how it looks. No
/// widget writes `if (fraction < 0.1) red` — the enum comes out of the rules and
/// the colour comes out of here, so the two can never disagree across screens.
@immutable
class PocketHealthColours {
  const PocketHealthColours._();

  static const HealthPalette normal = HealthPalette(
    bar: Color(0xFF2F7D4F),
    tint: Color(0xFFDDF0E2),
    on: Color(0xFF215E42),
  );

  static const HealthPalette moderate = HealthPalette(
    bar: Color(0xFFC98A00),
    tint: Color(0xFFF8E9C4),
    on: Color(0xFF8A5A00),
  );

  static const HealthPalette acute = HealthPalette(
    bar: Color(0xFFB8341F),
    tint: Color(0xFFF6D9D2),
    on: Color(0xFF8E2718),
  );

  static const HealthPalette settled = HealthPalette(
    bar: AppColours.inkBody,
    tint: AppColours.canvas,
    on: AppColours.inkMuted,
  );

  static HealthPalette of(PocketHealth health) => switch (health) {
        PocketHealth.normal => normal,
        PocketHealth.moderate => moderate,
        PocketHealth.acute => acute,
        PocketHealth.settled => settled,
      };

  /// The card background for a row in this state. Only the acute state changes
  /// it — a pocket at its limit is the one thing on Home that has to be seen
  /// without being read.
  static Color cardBackground(PocketHealth health) =>
      health == PocketHealth.acute ? AppColours.cardDanger : AppColours.card;

  static Color cardBorder(PocketHealth health) =>
      health == PocketHealth.acute
          ? AppColours.borderDanger
          : AppColours.borderCard;
}
