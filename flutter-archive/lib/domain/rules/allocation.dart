import '../../core/money.dart';
import '../models/pocket.dart';

/// Why an allocation was rejected.
///
/// Validation returns these, never a bare bool. A screen has to be able to say
/// *which* rule failed and by how much, and a caller that only needs a yes/no
/// can ask [AllocationValidation.isValid].
enum AllocationFailureReason {
  /// BR-01. The pockets add up to more than there is.
  exceedsAllowance,

  /// BR-09. Fewer than three active templates.
  tooFewPockets,

  /// BR-09. More than ten active templates.
  tooManyPockets,

  /// A pocket was given a negative amount.
  negativeAllocation,
}

/// One reason an allocation is not acceptable, with enough detail to write a
/// sentence for the student.
class AllocationFailure {
  final AllocationFailureReason reason;

  /// The pocket at fault, where the failure is about a single pocket.
  final String? pocketName;

  /// How far over the line. The excess for BR-01, the size of the negative
  /// amount for a negative allocation.
  final Money? amount;

  /// The count that broke the rule, for the BR-09 failures.
  final int? count;

  const AllocationFailure({
    required this.reason,
    this.pocketName,
    this.amount,
    this.count,
  });

  /// Copy for the student. Kept next to the reason so the two cannot drift.
  String get message => switch (reason) {
        AllocationFailureReason.exceedsAllowance =>
          'That is ${amount?.format() ?? ''} more than you have.',
        AllocationFailureReason.tooFewPockets =>
          'Keep at least $minimumPockets pockets. You have ${count ?? 0}.',
        AllocationFailureReason.tooManyPockets =>
          'A maximum of $maximumPockets pockets. You have ${count ?? 0}.',
        AllocationFailureReason.negativeAllocation =>
          '${pocketName ?? 'A pocket'} cannot be given less than nothing.',
      };

  @override
  String toString() => '$reason: $message';
}

/// The result of checking a proposed split.
class AllocationValidation {
  final List<AllocationFailure> failures;

  /// What is assigned across every pocket.
  final Money assigned;

  /// The money to work with: the allowance plus everything carried in.
  final Money available;

  const AllocationValidation({
    required this.failures,
    required this.assigned,
    required this.available,
  });

  bool get isValid => failures.isEmpty;

  /// Positive when there is money still to place, negative when the split is
  /// over the line.
  Money get unallocated => available - assigned;

  bool has(AllocationFailureReason reason) =>
      failures.any((f) => f.reason == reason);

  @override
  String toString() =>
      'AllocationValidation(valid: $isValid, unallocated: $unallocated, '
      'failures: ${failures.map((f) => f.reason.name).toList()})';
}

/// BR-09: between three and ten active templates.
const int minimumPockets = 3;
const int maximumPockets = 10;

/// Checks a proposed split.
///
/// [allowanceTotal] is what arrived this period; carried-in money is read off
/// the pockets themselves, because BR-01 measures the split against the
/// allowance *plus* what rolled over.
AllocationValidation validateAllocation({
  required Money allowanceTotal,
  required List<Pocket> pockets,
}) {
  final failures = <AllocationFailure>[];

  final carriedIn = Money.sum(pockets.map((p) => p.carriedIn));
  final available = allowanceTotal + carriedIn;
  final assigned = Money.sum(pockets.map((p) => p.allocated));

  // BR-09, both ends.
  if (pockets.length < minimumPockets) {
    failures.add(AllocationFailure(
      reason: AllocationFailureReason.tooFewPockets,
      count: pockets.length,
    ));
  } else if (pockets.length > maximumPockets) {
    failures.add(AllocationFailure(
      reason: AllocationFailureReason.tooManyPockets,
      count: pockets.length,
    ));
  }

  for (final pocket in pockets) {
    if (pocket.allocated.isNegative) {
      failures.add(AllocationFailure(
        reason: AllocationFailureReason.negativeAllocation,
        pocketName: pocket.name,
        amount: pocket.allocated.abs,
      ));
    }
  }

  // BR-01.
  if (assigned > available) {
    failures.add(AllocationFailure(
      reason: AllocationFailureReason.exceedsAllowance,
      amount: assigned - available,
    ));
  }

  return AllocationValidation(
    failures: failures,
    assigned: assigned,
    available: available,
  );
}

/// What is left to place: the allowance plus carry-in, less what is assigned.
Money unallocatedAmount({
  required Money allowanceTotal,
  required List<Pocket> pockets,
}) {
  final available = allowanceTotal + Money.sum(pockets.map((p) => p.carriedIn));
  return available - Money.sum(pockets.map((p) => p.allocated));
}

/// Splits [total] into [count] parts that add back up to [total] exactly.
///
/// `R100 / 3` is not three equal amounts, and the cent that does not divide has
/// to go somewhere. It goes to the pockets at the top of the display order —
/// deterministic, and the student sees the odd cent on the pocket they look at
/// first rather than it disappearing.
List<Money> splitEvenly(Money total, int count) {
  if (count <= 0) {
    throw ArgumentError.value(count, 'count', 'cannot split across no pockets');
  }

  final base = total.cents ~/ count;
  var remainder = total.cents.remainder(count);

  // Negative totals are not a thing the UI can produce, but if one arrives the
  // remainder must still be handed out in the same direction as the base.
  final step = total.cents.isNegative ? -1 : 1;
  remainder = remainder.abs();

  return List<Money>.generate(count, (index) {
    final extra = index < remainder ? step : 0;
    return Money(base + extra);
  }, growable: false);
}

/// [splitEvenly] applied to a list of pockets, in display order.
List<Pocket> splitEvenlyAcross(Money total, List<Pocket> pockets) {
  final ordered = [...pockets]
    ..sort((a, b) => a.displayOrder.compareTo(b.displayOrder));
  final shares = splitEvenly(total, ordered.length);
  return List<Pocket>.generate(
    ordered.length,
    (i) => ordered[i].copyWith(allocated: shares[i]),
    growable: false,
  );
}
