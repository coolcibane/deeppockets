import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../domain/models/pocket.dart';
import '../domain/rules/allocation.dart';
import 'database_providers.dart';
import 'session_providers.dart';

/// The step the plus and minus buttons move by.
enum AllocationStep {
  fifty(Money.rands(50), 'R50'),
  hundred(Money.rands(100), 'R100');

  const AllocationStep(this.amount, this.label);
  final Money amount;
  final String label;
}

/// The student's in-progress split.
///
/// The pockets carry the draft allocation, so validation is the same
/// [validateAllocation] the rest of the app uses — the screen does not have a
/// second, looser idea of what is allowed.
@immutable
class AllocationDraft {
  final List<Pocket> pockets;
  final Money allowanceTotal;
  final AllocationStep step;

  /// True once the split has been written and not touched since.
  final bool saved;

  const AllocationDraft({
    required this.pockets,
    required this.allowanceTotal,
    this.step = AllocationStep.fifty,
    this.saved = false,
  });

  AllocationValidation get validation => validateAllocation(
        allowanceTotal: allowanceTotal,
        pockets: pockets,
      );

  Money get assigned => Money.sum(pockets.map((p) => p.allocated));

  Money get available => validation.available;

  /// 0 to 1, for the bar. Over-allocation pins at full rather than overflowing.
  double get assignedFraction {
    if (available.cents <= 0) return 0;
    return (assigned.cents / available.cents).clamp(0.0, 1.0);
  }

  AllocationDraft copyWith({
    List<Pocket>? pockets,
    AllocationStep? step,
    bool? saved,
  }) =>
      AllocationDraft(
        pockets: pockets ?? this.pockets,
        allowanceTotal: allowanceTotal,
        step: step ?? this.step,
        saved: saved ?? this.saved,
      );
}

/// Holds the split while the student is editing it.
///
/// Seeded once, on purpose. Rebuilding from the database on every ledger change
/// would throw away edits the student is halfway through making.
class AllocationController extends Notifier<AllocationDraft?> {
  @override
  AllocationDraft? build() => null;

  /// Loads the current period's pockets. Does nothing if a draft is already
  /// open, so returning to the screen does not discard unsaved work.
  void seed({required List<Pocket> pockets, required Money allowanceTotal}) {
    if (state != null) return;
    state = AllocationDraft(
      pockets: [...pockets]
        ..sort((a, b) => a.displayOrder.compareTo(b.displayOrder)),
      allowanceTotal: allowanceTotal,
    );
  }

  /// Drops the draft, so the next visit reloads from the database.
  void discard() => state = null;

  void setStep(AllocationStep step) {
    final draft = state;
    if (draft == null) return;
    state = draft.copyWith(step: step);
  }

  void adjust(String templateId, {required bool increase}) {
    final draft = state;
    if (draft == null) return;
    _write(draft, templateId, (current) {
      final next = increase
          ? current + draft.step.amount
          : current - draft.step.amount;
      // The floor is zero: a pocket cannot be given less than nothing, and
      // clamping here means the student never has to see that error at all.
      return next.isNegative ? Money.zero : next;
    });
  }

  void setAmount(String templateId, Money amount) {
    final draft = state;
    if (draft == null) return;
    _write(draft, templateId, (_) => amount.isNegative ? Money.zero : amount);
  }

  /// Divides everything available, remainder to the first pockets in display
  /// order. Uses the domain's [splitEvenlyAcross], so the parts always add back
  /// up to the whole.
  void splitEvenly() {
    final draft = state;
    if (draft == null) return;
    state = draft.copyWith(
      pockets: splitEvenlyAcross(draft.allowanceTotal, draft.pockets),
      saved: false,
    );
  }

  /// Copies last period's split onto this one. A pocket that did not exist last
  /// period starts at zero.
  Future<void> useLastMonth() async {
    final draft = state;
    if (draft == null) return;
    final user = await ref.read(currentUserProvider.future);
    final allowance = await ref.read(currentAllowanceProvider.future);
    if (user == null || allowance == null) return;

    final previous = await ref.read(budgetPocketDaoProvider).previousAllocations(
          userId: user.userId,
          beforePeriodStart: allowance.periodStart,
        );
    if (previous.isEmpty) return;

    state = draft.copyWith(
      pockets: [
        for (final pocket in draft.pockets)
          pocket.copyWith(allocated: previous[pocket.templateId] ?? Money.zero),
      ],
      saved: false,
    );
  }

  void reset() {
    final draft = state;
    if (draft == null) return;
    state = draft.copyWith(
      pockets: [
        for (final pocket in draft.pockets) pocket.copyWith(allocated: Money.zero),
      ],
      saved: false,
    );
  }

  /// Writes the split. Refuses an invalid one — BR-01 and BR-09 are not
  /// advisory.
  Future<bool> save() async {
    final draft = state;
    if (draft == null || !draft.validation.isValid) return false;

    await ref.read(budgetPocketDaoProvider).saveAllocations({
      for (final pocket in draft.pockets)
        if (pocket.pocketId != null) pocket.pocketId!: pocket.allocated,
    });
    state = draft.copyWith(saved: true);
    return true;
  }

  void _write(
    AllocationDraft draft,
    String templateId,
    Money Function(Money) update,
  ) {
    state = draft.copyWith(
      pockets: [
        for (final pocket in draft.pockets)
          if (pocket.templateId == templateId)
            pocket.copyWith(allocated: update(pocket.allocated))
          else
            pocket,
      ],
      saved: false,
    );
  }
}

final allocationControllerProvider =
    NotifierProvider<AllocationController, AllocationDraft?>(
  AllocationController.new,
);
