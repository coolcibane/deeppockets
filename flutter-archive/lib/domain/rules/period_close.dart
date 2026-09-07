import '../../core/money.dart';
import '../models/enums.dart';
import '../models/pocket.dart';
import 'pocket_calculations.dart';

/// A student's decision at the period-close review, where they made one.
///
/// Absent means "apply the pocket's own default". Present with a different
/// policy means the rollover row records `was_user_override = 1`.
class PocketCloseDecision {
  final String templateId;

  /// The policy the student chose for this period only. The template's own
  /// default is untouched.
  final RolloverPolicy policy;

  /// Which goal a sweep should go to. Falls back to the default-sweep goal.
  final String? nominatedGoalId;

  const PocketCloseDecision({
    required this.templateId,
    required this.policy,
    this.nominatedGoalId,
  });
}

/// One `pocket_rollover` row, ready to write.
class RolloverEntry {
  final String fromPocketId;

  /// The next period's pocket the surplus lands in, for a carry-over. Filled in
  /// by the caller once the next period's rows have ids.
  final String? toTemplateId;

  /// Set when the action was a sweep.
  final String? goalId;

  final Money surplus;
  final RolloverAction action;

  /// 1 when the student changed the policy at the review prompt.
  final bool wasUserOverride;

  const RolloverEntry({
    required this.fromPocketId,
    this.toTemplateId,
    this.goalId,
    required this.surplus,
    required this.action,
    required this.wasUserOverride,
  });

  @override
  String toString() =>
      'RolloverEntry($fromPocketId, ${action.wire}, $surplus, '
      'override: $wasUserOverride)';
}

/// A `budget_pocket` row for the period about to open.
class NextPeriodPocket {
  final String templateId;
  final String name;
  final int colourIndex;
  final int displayOrder;
  final bool isEssential;
  final RolloverPolicy rolloverPolicy;

  /// What the close carried in. Allocation starts at zero — the student divides
  /// the new allowance themselves.
  final Money carriedIn;

  const NextPeriodPocket({
    required this.templateId,
    required this.name,
    required this.colourIndex,
    required this.displayOrder,
    required this.isEssential,
    required this.rolloverPolicy,
    required this.carriedIn,
  });
}

/// Money to add to a savings goal.
class GoalCredit {
  final String goalId;
  final Money amount;

  const GoalCredit({required this.goalId, required this.amount});
}

/// Everything a period close produces, as data. Nothing here has touched the
/// database yet, which is what makes the whole thing testable.
class PeriodCloseResult {
  final List<RolloverEntry> rollovers;
  final List<NextPeriodPocket> nextPeriodPockets;
  final List<GoalCredit> goalCredits;

  /// True when the allowance was already closed and nothing was produced.
  /// Running a close twice has to change nothing.
  final bool wasAlreadyClosed;

  const PeriodCloseResult({
    required this.rollovers,
    required this.nextPeriodPockets,
    required this.goalCredits,
    this.wasAlreadyClosed = false,
  });

  static const PeriodCloseResult noOp = PeriodCloseResult(
    rollovers: [],
    nextPeriodPockets: [],
    goalCredits: [],
    wasAlreadyClosed: true,
  );

  Money get totalCarriedForward =>
      Money.sum(nextPeriodPockets.map((p) => p.carriedIn));

  Money get totalSwept => Money.sum(goalCredits.map((c) => c.amount));
}

/// Closes a period.
///
/// For each pocket: work out the surplus, apply the policy (the student's
/// decision for this period if they made one, otherwise the template's
/// default), record what happened, and carry what should carry into the next
/// period's rows.
///
/// [isAlreadyClosed] is the idempotency guard. `allowance.is_closed` is set in
/// the same database transaction that writes these rows, so a second run sees
/// the flag and produces [PeriodCloseResult.noOp].
///
/// [activeTemplates] is what the next period is built from. A template with no
/// pocket this period still gets a row next period; a pocket whose template has
/// since been archived still gets a rollover row, so the history stays whole,
/// but nothing is carried into a pocket that no longer exists.
PeriodCloseResult closePeriod({
  required List<Pocket> pockets,
  required List<Pocket> activeTemplates,
  required List<SavingsGoal> goals,
  List<PocketCloseDecision> decisions = const [],
  bool isAlreadyClosed = false,
}) {
  if (isAlreadyClosed) return PeriodCloseResult.noOp;

  final decisionByTemplate = {
    for (final decision in decisions) decision.templateId: decision,
  };

  final defaultGoal = _defaultSweepGoal(goals);

  final rollovers = <RolloverEntry>[];
  final carryByTemplate = <String, Money>{};
  final creditByGoal = <String, Money>{};

  for (final pocket in pockets) {
    final surplus = Money.max(Money.zero, remainingIn(pocket));
    final decision = decisionByTemplate[pocket.templateId];

    final policy = decision?.policy ?? pocket.rolloverPolicy;
    final wasUserOverride =
        decision != null && decision.policy != pocket.rolloverPolicy;

    var action = switch (policy) {
      RolloverPolicy.carryOver => RolloverAction.carryOver,
      RolloverPolicy.sweepToSavings => RolloverAction.sweepToSavings,
      RolloverPolicy.reset => RolloverAction.reset,
    };
    String? goalId;

    if (policy == RolloverPolicy.sweepToSavings) {
      // Nominated goal, else the default-flagged one, else there is nowhere for
      // the money to go and a sweep becomes a carry-over rather than a loss.
      final nominated = decision?.nominatedGoalId;
      final target = nominated != null
          ? _firstWhereOrNull(goals, (g) => g.goalId == nominated)
          : defaultGoal;
      if (target == null) {
        action = RolloverAction.carryOver;
      } else {
        goalId = target.goalId;
      }
    }

    switch (action) {
      case RolloverAction.carryOver:
        if (surplus.isPositive) {
          carryByTemplate[pocket.templateId] =
              (carryByTemplate[pocket.templateId] ?? Money.zero) + surplus;
        }
      case RolloverAction.sweepToSavings:
        if (surplus.isPositive && goalId != null) {
          creditByGoal[goalId] = (creditByGoal[goalId] ?? Money.zero) + surplus;
        }
      case RolloverAction.reset:
        break;
    }

    // A row is written for every pocket, including one with nothing left. "Where
    // did my leftover grocery money go" is only answerable if the answer was
    // recorded even when the answer is "there was none".
    rollovers.add(RolloverEntry(
      fromPocketId: pocket.pocketId ?? pocket.templateId,
      toTemplateId: action == RolloverAction.carryOver && surplus.isPositive
          ? pocket.templateId
          : null,
      goalId: goalId,
      surplus: surplus,
      action: action,
      wasUserOverride: wasUserOverride,
    ));
  }

  final nextPeriodPockets = [
    for (final template in _byDisplayOrder(activeTemplates))
      NextPeriodPocket(
        templateId: template.templateId,
        name: template.name,
        colourIndex: template.colourIndex,
        displayOrder: template.displayOrder,
        isEssential: template.isEssential,
        rolloverPolicy: template.rolloverPolicy,
        carriedIn: carryByTemplate[template.templateId] ?? Money.zero,
      ),
  ];

  final goalCredits = [
    for (final entry in creditByGoal.entries)
      GoalCredit(goalId: entry.key, amount: entry.value),
  ];

  return PeriodCloseResult(
    rollovers: rollovers,
    nextPeriodPockets: nextPeriodPockets,
    goalCredits: goalCredits,
  );
}

SavingsGoal? _defaultSweepGoal(List<SavingsGoal> goals) =>
    _firstWhereOrNull(goals, (g) => g.isDefaultSweep);

/// `firstOrNull` lives in package:collection, which the domain layer does not
/// depend on. Three lines is cheaper than a dependency.
T? _firstWhereOrNull<T>(Iterable<T> items, bool Function(T) test) {
  for (final item in items) {
    if (test(item)) return item;
  }
  return null;
}

List<Pocket> _byDisplayOrder(List<Pocket> pockets) =>
    [...pockets]..sort((a, b) => a.displayOrder.compareTo(b.displayOrder));
