import 'package:flutter/widgets.dart';

import 'app_colours.dart';

/// The type scale, read off the mockup.
///
/// Sizes are not rounded to a tidy scale on purpose — the mockup uses half
/// points in several places and the hierarchy depends on them. Every style
/// names the place it is used so a change can be traced back to a screen.
class AppTypography {
  const AppTypography._();

  static const String fontFamily = 'Inter';

  /// The display face is Inter at 800 with tight tracking. Every heading in the
  /// mockup shares this treatment, so it lives in one place.
  // The display face is Inter at 800 with tight tracking — every heading in the
  // mockup shares that treatment. Tracking is -0.02em, written out per size so
  // these can be `const`, which lets the widgets that use them be const too.

  // ── Display ───────────────────────────────────────────────────────────────
  /// 40 — the hero balance on Home.
  static const TextStyle heroBalance = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 40,
    letterSpacing: -0.8,
    height: 1.05,
    color: AppColours.onInk,
  );

  /// 34 — the remaining figure on pocket detail.
  static const TextStyle balanceLarge = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 34,
    letterSpacing: -0.68,
    color: AppColours.ink,
  );

  /// 30 — the total allowance on Allocate.
  static const TextStyle balanceMedium = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 30,
    letterSpacing: -0.6,
    color: AppColours.onInk,
  );

  /// 29 — the unit price headline on a shop result.
  static const TextStyle unitPrice = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 29,
    letterSpacing: -0.58,
    height: 1,
    color: AppColours.ink,
  );

  /// 22 — the greeting, and the receipt total.
  static const TextStyle screenTitleLarge = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 22,
    letterSpacing: -0.44,
    color: AppColours.ink,
  );

  /// 19 — a pushed screen's title.
  static const TextStyle screenTitle = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 19,
    letterSpacing: -0.38,
    color: AppColours.ink,
  );

  /// 16 — the primary button.
  static const TextStyle button = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 16,
    letterSpacing: -0.32,
    color: AppColours.onAction,
  );

  /// 15 — a section header, and a stat figure.
  static const TextStyle sectionHeader = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 15,
    letterSpacing: -0.3,
    color: AppColours.ink,
  );

  /// 14 — a smaller section header, an amount inside a row.
  static const TextStyle rowAmount = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 14,
    letterSpacing: -0.28,
    color: AppColours.ink,
  );

  /// 14.5 — the override banner's headline.
  static const TextStyle bannerTitle = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 14.5,
    letterSpacing: -0.29,
    color: AppColours.onAction,
  );

  /// 13.5 — a compact confirm button.
  static const TextStyle buttonSmall = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 13.5,
    letterSpacing: -0.27,
    color: AppColours.onAction,
  );

  /// 22 — a number pad key.
  static const TextStyle padKey = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w600,
    fontSize: 22,
    letterSpacing: -0.44,
    color: AppColours.ink,
  );

  /// 13 — a figure inside a control.
  static const TextStyle controlValue = TextStyle(
    fontFamily: fontFamily,
    fontWeight: FontWeight.w800,
    fontSize: 13,
    letterSpacing: -0.26,
    color: AppColours.ink,
  );

  // ── Body ──────────────────────────────────────────────────────────────────
  /// 13.5 semibold — a pocket name.
  static const TextStyle rowTitle = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13.5,
    fontWeight: FontWeight.w600,
    color: AppColours.ink,
  );

  /// 13 semibold — a transaction description, a search term.
  static const TextStyle bodyStrong = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13,
    fontWeight: FontWeight.w600,
    color: AppColours.ink,
  );

  /// 13 — a sentence of running copy.
  static const TextStyle body = TextStyle(
    fontFamily: fontFamily,
    fontSize: 13,
    fontWeight: FontWeight.w400,
    color: AppColours.inkBody,
  );

  /// 12.5 — a secondary label, a filter chip.
  static const TextStyle label = TextStyle(
    fontFamily: fontFamily,
    fontSize: 12.5,
    fontWeight: FontWeight.w600,
    color: AppColours.inkBody,
  );

  /// 12.5 bold — the "Adjust split" style link.
  static const TextStyle link = TextStyle(
    fontFamily: fontFamily,
    fontSize: 12.5,
    fontWeight: FontWeight.w700,
    color: AppColours.actionDeep,
  );

  /// 12 — a sub-line under a heading.
  static const TextStyle caption = TextStyle(
    fontFamily: fontFamily,
    fontSize: 12,
    fontWeight: FontWeight.w400,
    color: AppColours.inkFaint,
  );

  /// 12 semibold uppercase — the eyebrow on the hero card.
  static const TextStyle eyebrow = TextStyle(
    fontFamily: fontFamily,
    fontSize: 12,
    fontWeight: FontWeight.w600,
    letterSpacing: 0.48,
    color: AppColours.onInkMuted,
  );

  /// 11 bold uppercase — the eyebrow on a light card.
  static const TextStyle eyebrowDark = TextStyle(
    fontFamily: fontFamily,
    fontSize: 11,
    fontWeight: FontWeight.w700,
    letterSpacing: 0.66,
    color: AppColours.inkMuted,
  );

  /// 11.5 — the smallest running copy: a reason line, a hint.
  static const TextStyle captionSmall = TextStyle(
    fontFamily: fontFamily,
    fontSize: 11.5,
    fontWeight: FontWeight.w400,
    height: 1.45,
    color: AppColours.inkMuted,
  );

  /// 11.5 semibold — a value beside its caption.
  static const TextStyle captionStrong = TextStyle(
    fontFamily: fontFamily,
    fontSize: 11.5,
    fontWeight: FontWeight.w600,
    color: AppColours.inkMuted,
  );

  /// 11 — a timestamp.
  static const TextStyle micro = TextStyle(
    fontFamily: fontFamily,
    fontSize: 11,
    fontWeight: FontWeight.w400,
    color: AppColours.inkFaint,
  );

  /// 10.5 — a stat's caption.
  static const TextStyle statCaption = TextStyle(
    fontFamily: fontFamily,
    fontSize: 10.5,
    fontWeight: FontWeight.w400,
    color: AppColours.inkFaint,
  );

  /// 10 — a navigation label.
  static const TextStyle navLabel = TextStyle(
    fontFamily: fontFamily,
    fontSize: 10,
    fontWeight: FontWeight.w600,
  );

  /// 10 bold — the active navigation label.
  static const TextStyle navLabelActive = TextStyle(
    fontFamily: fontFamily,
    fontSize: 10,
    fontWeight: FontWeight.w700,
  );

  /// 9 bold, widely tracked — the status badge.
  static const TextStyle badge = TextStyle(
    fontFamily: fontFamily,
    fontSize: 9,
    fontWeight: FontWeight.w700,
    letterSpacing: 0.72,
  );

  /// 11 bold — the pill on the hero card.
  static const TextStyle heroChip = TextStyle(
    fontFamily: fontFamily,
    fontSize: 11,
    fontWeight: FontWeight.w700,
    color: AppColours.onInk,
  );
}
