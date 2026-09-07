import 'package:flutter/widgets.dart';

/// The Deep Pockets palette.
///
/// Every value here is lifted from the approved HTML mockup — it is the single
/// place a colour may be written down. Nothing else in the codebase is allowed
/// to contain a hex literal.
///
/// The intended source of truth was `colour_tokens.json`; that file was not
/// supplied with this brief, so the tokens below were extracted from the mockup
/// markup instead. Names follow role, not hue, so a retheme touches one file.
@immutable
class AppColours {
  const AppColours._();

  // ── Surfaces ──────────────────────────────────────────────────────────────
  /// Page ground behind everything, and the track of an inline progress bar.
  static const Color canvas = Color(0xFFEFE7DA);

  /// The screen itself — a warmer paper than [canvas].
  static const Color surface = Color(0xFFFBF3E7);

  /// Raised cards, rows, the bottom bar.
  static const Color card = Color(0xFFFFFFFF);

  /// A card belonging to a pocket that is at its limit.
  static const Color cardDanger = Color(0xFFFFF6F3);

  // ── Borders ───────────────────────────────────────────────────────────────
  /// Chrome: pill borders, inputs, the phone edge.
  static const Color border = Color(0xFFDCD1BF);

  /// The lighter hairline used on content cards.
  static const Color borderCard = Color(0xFFE7DCCB);

  /// Border of a card in the acute state.
  static const Color borderDanger = Color(0xFFEBC3B6);

  // ── Ink ───────────────────────────────────────────────────────────────────
  /// Headings, figures, and the dark hero card's ground.
  static const Color ink = Color(0xFF14120E);

  /// One step up from [ink]: chips and bar tracks sitting on the hero card.
  static const Color inkRaised = Color(0xFF2C2822);

  /// Body copy on a light ground.
  static const Color inkBody = Color(0xFF4A443B);

  /// Secondary copy.
  static const Color inkMuted = Color(0xFF6B6357);

  /// Tertiary copy, units, timestamps.
  static const Color inkFaint = Color(0xFF8A8378);

  /// Anything reading on top of [ink].
  static const Color onInk = Color(0xFFFFF8F0);

  /// Muted copy on top of [ink].
  static const Color onInkMuted = Color(0xFF8A8378);

  /// The spent portion of the hero bar.
  static const Color heroTrack = Color(0xFF7A6E5E);

  // ── Action ────────────────────────────────────────────────────────────────
  /// The raised action button and the active tab.
  ///
  /// Contrast note: white on [action] is 3.1:1. Text on this colour must be at
  /// least 19px bold to clear WCAG AA for large text; below that size use
  /// [actionDeep], which reaches 5.4:1.
  static const Color action = Color(0xFFEA5B24);

  /// The accessible variant, and the pressed state of [action].
  static const Color actionDeep = Color(0xFFB8420F);

  /// Wash behind the active tab icon.
  static const Color actionTint = Color(0xFFFCE3D6);

  static const Color onAction = Color(0xFFFFF8F0);

  // ── Accents, only ever on [ink] ───────────────────────────────────────────
  /// Velocity line and the unallocated remainder.
  static const Color accentAmber = Color(0xFFF2B33C);

  /// Allocation progress and scan framing.
  static const Color accentLime = Color(0xFFD7F26A);

  /// Over-allocated.
  static const Color accentCoral = Color(0xFFF2705A);
}

/// The ten-hue ramp a pocket's `colour_index` points into.
///
/// `user_pocket_template.colour_index` is constrained to 0..9 by the schema.
/// The mockup only published seven hues; indices 7-9 were added here to satisfy
/// that constraint, chosen to stay clear of the status and action colours so a
/// swatch is never mistaken for a state. Replace them if `colour_tokens.json`
/// turns up with its own.
@immutable
class AppCategoryColours {
  const AppCategoryColours._();

  /// Indices 0-6 are the mockup's ramp, in order.
  static const List<Color> ramp = <Color>[
    Color(0xFF1F7A6E), // 0 teal
    Color(0xFF2B5FD9), // 1 blue
    Color(0xFF7A3FB5), // 2 purple
    Color(0xFF8A6A3E), // 3 bronze
    Color(0xFF0E7490), // 4 cyan
    Color(0xFFC2447E), // 5 magenta
    Color(0xFF6E7A1F), // 6 olive
    Color(0xFF4340B8), // 7 indigo
    Color(0xFF3E7A5E), // 8 pine
    Color(0xFF456173), // 9 slate
  ];

  static const int length = 10;

  /// Never throws: an out-of-range index wraps rather than crashing a list.
  static Color at(int index) => ramp[index % length];
}
