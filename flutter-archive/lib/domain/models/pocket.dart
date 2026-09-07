import '../../core/money.dart';
import 'enums.dart';

/// A pocket as the rules see it: the student's configuration for it joined to
/// this period's numbers.
///
/// Plain Dart. It knows nothing about drift, and nothing about widgets — which
/// is what lets every rule below be tested without a database or a widget tree.
class Pocket {
  /// `budget_pocket.pocket_id`. Null for a pocket being planned rather than one
  /// that has been written.
  final String? pocketId;

  /// `user_pocket_template.template_id`. Stable across periods, which is what
  /// makes a carry-over land in the right place next month.
  final String templateId;

  final String name;

  /// Drives the acute lock. User-settable per template, including on pockets
  /// the student invented — there is no fixed list of essentials.
  final bool isEssential;

  /// Index into the ten-hue category ramp.
  final int colourIndex;

  final int displayOrder;

  final RolloverPolicy rolloverPolicy;

  /// What the student assigned to this pocket this period.
  final Money allocated;

  /// What last period's close carried in.
  final Money carriedIn;

  /// Derived from the ledger. Stored on `budget_pocket` for read performance
  /// only, and recomputed inside the same database transaction as every ledger
  /// write.
  final Money spent;

  const Pocket({
    this.pocketId,
    required this.templateId,
    required this.name,
    required this.isEssential,
    required this.colourIndex,
    required this.displayOrder,
    this.rolloverPolicy = RolloverPolicy.carryOver,
    this.allocated = Money.zero,
    this.carriedIn = Money.zero,
    this.spent = Money.zero,
  });

  Pocket copyWith({
    String? pocketId,
    String? templateId,
    String? name,
    bool? isEssential,
    int? colourIndex,
    int? displayOrder,
    RolloverPolicy? rolloverPolicy,
    Money? allocated,
    Money? carriedIn,
    Money? spent,
  }) {
    return Pocket(
      pocketId: pocketId ?? this.pocketId,
      templateId: templateId ?? this.templateId,
      name: name ?? this.name,
      isEssential: isEssential ?? this.isEssential,
      colourIndex: colourIndex ?? this.colourIndex,
      displayOrder: displayOrder ?? this.displayOrder,
      rolloverPolicy: rolloverPolicy ?? this.rolloverPolicy,
      allocated: allocated ?? this.allocated,
      carriedIn: carriedIn ?? this.carriedIn,
      spent: spent ?? this.spent,
    );
  }

  @override
  String toString() =>
      'Pocket($name, allocated: $allocated, carriedIn: $carriedIn, spent: $spent)';
}

/// A savings goal, and the destination of a `SWEEP_TO_SAVINGS` rollover.
class SavingsGoal {
  final String goalId;
  final String name;
  final Money target;
  final Money saved;

  /// Where a sweep goes when the student nominated no goal. At most one goal
  /// should carry this; if several do, the first in the list wins and the
  /// result is still deterministic.
  final bool isDefaultSweep;

  const SavingsGoal({
    required this.goalId,
    required this.name,
    required this.target,
    this.saved = Money.zero,
    this.isDefaultSweep = false,
  });

  SavingsGoal copyWith({Money? saved}) => SavingsGoal(
        goalId: goalId,
        name: name,
        target: target,
        saved: saved ?? this.saved,
        isDefaultSweep: isDefaultSweep,
      );
}

/// A ledger line, in the shape the rules need it.
class SpendEntry {
  final String transactionId;
  final String pocketId;
  final Money amount;
  final String? description;
  final DateTime occurredAt;
  final EntryMethod entryMethod;

  /// Set when the student used the two-step override to spend from a locked
  /// essential pocket. Surfaced back to them in the monthly review.
  final bool wasOverride;

  /// Soft delete. A voided line stays in the ledger so that the recomputation
  /// of `spent_amount` stays auditable.
  final DateTime? voidedAt;

  const SpendEntry({
    required this.transactionId,
    required this.pocketId,
    required this.amount,
    required this.occurredAt,
    this.description,
    this.entryMethod = EntryMethod.manual,
    this.wasOverride = false,
    this.voidedAt,
  });

  bool get isVoided => voidedAt != null;
}
