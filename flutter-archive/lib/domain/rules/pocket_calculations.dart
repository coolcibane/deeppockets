import '../../core/money.dart';
import '../models/pocket.dart';
import '../models/pocket_health.dart';

/// The FR-05 thresholds, written down once.
///
/// These are the only two numbers in the app that decide whether a pocket is in
/// trouble. Every screen, badge and colour reads them from here.
class PocketThresholds {
  const PocketThresholds._();

  /// Below a tenth remaining is acute.
  static const double acute = 0.10;

  /// Below a quarter remaining is moderate.
  static const double moderate = 0.25;
}

/// Everything derivable about one pocket, computed once so a screen cannot show
/// two figures that disagree.
class PocketCalculation {
  final Money base;
  final Money remaining;
  final double fraction;
  final PocketHealth health;
  final bool isLocked;

  const PocketCalculation({
    required this.base,
    required this.remaining,
    required this.fraction,
    required this.health,
    required this.isLocked,
  });

  /// The share of the pocket already spent, clamped to 0..1 for a progress bar.
  /// An overspent pocket reads as a full bar rather than one that runs off the
  /// end of the row.
  double get spentFraction {
    final spent = 1 - fraction;
    if (spent.isNaN) return 0;
    return spent.clamp(0.0, 1.0);
  }

  bool get isOverspent => remaining.isNegative;
}

/// What is left in the pocket: `allocated + carriedIn - spent`.
///
/// Goes negative when the pocket is overspent, and is meant to.
Money remainingIn(Pocket pocket) =>
    pocket.allocated + pocket.carriedIn - pocket.spent;

/// The money the pocket started the period with.
Money baseOf(Pocket pocket) => pocket.allocated + pocket.carriedIn;

/// `remaining / (allocated + carriedIn)`.
///
/// Zero when the pocket was never funded — dividing by nothing is undefined,
/// and the schema's guard says to treat that pocket as settled rather than to
/// invent a fraction for it.
double fractionOf(Pocket pocket) {
  final base = baseOf(pocket);
  if (base.isZero) return 0;
  return remainingIn(pocket).ratioTo(base);
}

/// FR-05.
///
/// Boundaries are explicit: exactly 0.25 remaining is [PocketHealth.normal],
/// exactly 0.10 is [PocketHealth.moderate], exactly 0 is
/// [PocketHealth.settled]. The comparisons below are strictly less-than for
/// that reason, and there are tests for both boundaries.
PocketHealth healthOf(Pocket pocket) {
  final base = baseOf(pocket);
  // Unfunded pocket: settled rather than a division by zero.
  if (base.isZero) return PocketHealth.settled;

  final fraction = fractionOf(pocket);
  if (fraction <= 0) return PocketHealth.settled;
  if (fraction < PocketThresholds.acute) return PocketHealth.acute;
  if (fraction < PocketThresholds.moderate) return PocketHealth.moderate;
  return PocketHealth.normal;
}

/// The isolation rule. An essential pocket in the acute state refuses spend
/// until the student has been through the two-step override.
///
/// A non-essential pocket is never locked, however deep in the red it is.
bool isLocked(Pocket pocket) =>
    pocket.isEssential && healthOf(pocket) == PocketHealth.acute;

/// All of the above in one pass.
PocketCalculation calculatePocket(Pocket pocket) {
  final base = baseOf(pocket);
  final remaining = remainingIn(pocket);
  final fraction = base.isZero ? 0.0 : remaining.ratioTo(base);
  final health = healthOf(pocket);
  return PocketCalculation(
    base: base,
    remaining: remaining,
    fraction: fraction,
    health: health,
    isLocked: pocket.isEssential && health == PocketHealth.acute,
  );
}
