import '../../core/dates.dart';
import '../../core/money.dart';
import '../models/pocket.dart';
import 'pocket_calculations.dart';

/// The numbers behind the hero card: what is left, what it works out to per
/// day, and whether the current rate of spending gets the student to payday.
///
/// This is the part that makes the dashboard useful rather than decorative. A
/// balance on its own tells a student nothing they did not already know; a
/// balance next to "you will be short by R430 on the 22nd" does.
class VelocitySnapshot {
  /// Sum of every pocket's remaining, across the period.
  final Money allowanceRemaining;

  /// Sum of every pocket's spend so far.
  final Money spentSoFar;

  /// What is left divided by the days left. What the student may spend today
  /// and still make it to payday.
  final Money dailyBudget;

  /// What has been spent divided by the days elapsed. What they are actually
  /// spending.
  final Money burnRate;

  /// What the rest of the period costs at the current [burnRate].
  final Money projectedSpend;

  /// `allowanceRemaining - projectedSpend`.
  ///
  /// Negative when the current burn rate runs out before the period ends: the
  /// student is short by this much. Positive means they are on track with room
  /// to spare.
  final Money projectedShortfall;

  final int daysRemaining;
  final int daysElapsed;

  const VelocitySnapshot({
    required this.allowanceRemaining,
    required this.spentSoFar,
    required this.dailyBudget,
    required this.burnRate,
    required this.projectedSpend,
    required this.projectedShortfall,
    required this.daysRemaining,
    required this.daysElapsed,
  });

  /// True when the money runs out before the period does.
  bool get willRunShort => projectedShortfall.isNegative;

  /// The day the money is projected to run out, or null when it does not.
  ///
  /// Uses the burn rate, not the daily budget — the point is to answer "if I
  /// carry on like this", not "if I behave".
  DateTime? runsOutOn(AllowancePeriod period, DateTime asOf) {
    if (!willRunShort || burnRate.cents <= 0) return null;
    final daysOfMoneyLeft = allowanceRemaining.cents ~/ burnRate.cents;
    return dateOnly(asOf).add(Duration(days: daysOfMoneyLeft));
  }
}

/// Sum of what is left across every pocket in the period.
Money allowanceRemainingOf(Iterable<Pocket> pockets) =>
    Money.sum(pockets.map(remainingIn));

/// What the student may spend per day and still reach payday.
///
/// [daysRemaining] comes from [daysRemainingIn], which floors at 1 — this
/// never divides by zero.
Money dailyBudgetFor(Money allowanceRemaining, int daysRemaining) =>
    allowanceRemaining.dividedBy(daysRemaining);

/// What the student is spending per day.
Money burnRateFor(Money spentSoFar, int daysElapsed) =>
    spentSoFar.dividedBy(daysElapsed);

/// The whole picture for one period.
VelocitySnapshot calculateVelocity({
  required Iterable<Pocket> pockets,
  required AllowancePeriod period,
  required DateTime asOf,
}) {
  final list = pockets.toList(growable: false);
  final remaining = allowanceRemainingOf(list);
  final spent = Money.sum(list.map((p) => p.spent));

  final daysRemaining = daysRemainingIn(period, asOf);
  final daysElapsed = daysElapsedIn(period, asOf);

  final burnRate = burnRateFor(spent, daysElapsed);
  final projectedSpend = burnRate * daysRemaining;

  return VelocitySnapshot(
    allowanceRemaining: remaining,
    spentSoFar: spent,
    dailyBudget: dailyBudgetFor(remaining, daysRemaining),
    burnRate: burnRate,
    projectedSpend: projectedSpend,
    projectedShortfall: remaining - projectedSpend,
    daysRemaining: daysRemaining,
    daysElapsed: daysElapsed,
  );
}
