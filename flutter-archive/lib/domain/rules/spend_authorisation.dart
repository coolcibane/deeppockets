import '../../core/money.dart';
import '../models/pocket.dart';
import '../models/pocket_health.dart';
import 'pocket_calculations.dart';

/// A pocket with money to spare, offered as a source when the student overrides
/// a locked one. "Money has to come from somewhere."
class SurplusPocket {
  final String templateId;
  final String? pocketId;
  final String name;
  final int colourIndex;

  /// What is available to move out of it.
  final Money surplus;

  const SurplusPocket({
    required this.templateId,
    this.pocketId,
    required this.name,
    required this.colourIndex,
    required this.surplus,
  });
}

/// The answer to "may this spend go ahead?".
///
/// Sealed so a caller has to handle every case — a screen cannot forget the
/// override branch and silently let a locked pocket through.
sealed class SpendAuthorisation {
  const SpendAuthorisation();

  /// Whether the ledger row this produces carries `was_override = 1`.
  bool get wasOverride => false;

  /// Whether the write may proceed at all.
  bool get isPermitted => this is! RequiresOverride;
}

/// Go ahead. Nothing to say to the student.
class SpendPermitted extends SpendAuthorisation {
  @override
  final bool wasOverride;

  const SpendPermitted({this.wasOverride = false});
}

/// Go ahead, but the pocket ends up in the red.
///
/// A non-essential pocket warns and does not block: the student is an adult and
/// takeaway money is theirs to overspend. The warning still has to be shown.
class SpendPermittedWithWarning extends SpendAuthorisation {
  final String pocketName;

  /// How far past the limit this spend takes the pocket.
  final Money overspend;

  const SpendPermittedWithWarning({
    required this.pocketName,
    required this.overspend,
  });
}

/// Refused until the student goes through the two-step override.
///
/// The isolation rule: an essential pocket at its limit does not quietly
/// borrow. Step one is this refusal; step two is nominating a pocket the money
/// comes out of.
class RequiresOverride extends SpendAuthorisation {
  final String pocketName;

  /// How much of the spend the pocket cannot cover. Zero when the pocket is
  /// locked but still has enough for this particular purchase — the lock is
  /// about the state of the pocket, not only about this line.
  final Money shortfall;

  /// The pocket's remaining balance at the moment of the refusal.
  final Money remaining;

  /// Where the money could come from, richest first.
  final List<SurplusPocket> sources;

  const RequiresOverride({
    required this.pocketName,
    required this.shortfall,
    required this.remaining,
    required this.sources,
  });

  /// True when there is nowhere to take the money from. The student is told
  /// this rather than being shown an empty picker.
  bool get hasNoSources => sources.isEmpty;
}

/// Decides whether a spend may be written.
///
/// [overrideConfirmed] is set only after the student has completed both steps
/// of the override. Passing it on the first call defeats the whole rule.
SpendAuthorisation authoriseSpend({
  required Pocket pocket,
  required Money amount,
  required List<Pocket> allPockets,
  bool overrideConfirmed = false,
}) {
  final calculation = calculatePocket(pocket);

  if (calculation.isLocked) {
    if (overrideConfirmed) {
      return const SpendPermitted(wasOverride: true);
    }
    final shortfall = amount - calculation.remaining;
    return RequiresOverride(
      pocketName: pocket.name,
      shortfall: shortfall.isNegative ? Money.zero : shortfall,
      remaining: calculation.remaining,
      sources: surplusPocketsFrom(allPockets, excludingTemplateId: pocket.templateId),
    );
  }

  final after = calculation.remaining - amount;
  if (after.isNegative) {
    return SpendPermittedWithWarning(
      pocketName: pocket.name,
      overspend: -after,
    );
  }

  return const SpendPermitted();
}

/// The pockets that could fund an override, richest first.
///
/// Only healthy pockets are offered. Taking money out of one that is itself
/// close to the line just moves the problem.
List<SurplusPocket> surplusPocketsFrom(
  List<Pocket> pockets, {
  required String excludingTemplateId,
}) {
  final candidates = <SurplusPocket>[];
  for (final pocket in pockets) {
    if (pocket.templateId == excludingTemplateId) continue;
    final calculation = calculatePocket(pocket);
    if (calculation.health != PocketHealth.normal) continue;
    if (!calculation.remaining.isPositive) continue;
    candidates.add(SurplusPocket(
      templateId: pocket.templateId,
      pocketId: pocket.pocketId,
      name: pocket.name,
      colourIndex: pocket.colourIndex,
      surplus: calculation.remaining,
    ));
  }
  candidates.sort((a, b) => b.surplus.compareTo(a.surplus));
  return candidates;
}

/// The transfer the second step of an override performs: money moves out of
/// [from] and into [to] as an allocation change, before the spend is written.
///
/// Returns the two pockets with their new allocations. Allocation moves, not
/// spend — the ledger stays a record of what was bought, and the budget stays a
/// record of what was planned.
({Pocket from, Pocket to}) applyOverrideTransfer({
  required Pocket from,
  required Pocket to,
  required Money amount,
}) {
  if (!amount.isPositive) {
    throw ArgumentError.value(amount, 'amount', 'an override must move money');
  }
  return (
    from: from.copyWith(allocated: from.allocated - amount),
    to: to.copyWith(allocated: to.allocated + amount),
  );
}
