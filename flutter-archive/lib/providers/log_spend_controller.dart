import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../domain/models/enums.dart';
import '../domain/models/pocket.dart';
import '../domain/rules/spend_authorisation.dart';
import 'database_providers.dart';
import 'session_providers.dart';

/// One line the student is entering.
@immutable
class SpendLine {
  final String id;
  final String description;
  final Money amount;

  /// The pocket the line will be written against. Null until chosen.
  final String? pocketId;

  /// True when the line came from a scan the app is not sure about. Nothing
  /// sets this yet — receipt OCR is out of scope for this session — but the
  /// screen renders it, so the field exists rather than the UI being rebuilt
  /// around it later.
  final bool needsReview;

  const SpendLine({
    required this.id,
    this.description = '',
    this.amount = Money.zero,
    this.pocketId,
    this.needsReview = false,
  });

  bool get isComplete => amount.isPositive && pocketId != null;

  SpendLine copyWith({
    String? description,
    Money? amount,
    String? pocketId,
    bool? needsReview,
  }) =>
      SpendLine(
        id: id,
        description: description ?? this.description,
        amount: amount ?? this.amount,
        pocketId: pocketId ?? this.pocketId,
        needsReview: needsReview ?? this.needsReview,
      );
}

/// How the student is entering this spend.
enum SpendEntryMode { byHand, scan }

/// Where a locked pocket has got to in the two-step override.
@immutable
class OverrideRequest {
  final RequiresOverride refusal;

  /// The line that triggered it.
  final String lineId;

  /// The pocket the student has nominated to take the money from.
  final String? sourceTemplateId;

  const OverrideRequest({
    required this.refusal,
    required this.lineId,
    this.sourceTemplateId,
  });

  OverrideRequest copyWith({String? sourceTemplateId}) => OverrideRequest(
        refusal: refusal,
        lineId: lineId,
        sourceTemplateId: sourceTemplateId ?? this.sourceTemplateId,
      );
}

@immutable
class LogSpendDraft {
  final List<SpendLine> lines;
  final SpendEntryMode mode;

  /// Set when a line hit a locked essential pocket. Step one of the override.
  final OverrideRequest? pendingOverride;

  /// A non-blocking warning about overspending a non-essential pocket.
  final String? warning;

  final bool saving;
  final bool saved;

  const LogSpendDraft({
    required this.lines,
    this.mode = SpendEntryMode.byHand,
    this.pendingOverride,
    this.warning,
    this.saving = false,
    this.saved = false,
  });

  Money get total => Money.sum(lines.map((l) => l.amount));

  List<SpendLine> get completeLines =>
      lines.where((l) => l.isComplete).toList(growable: false);

  bool get canConfirm => completeLines.isNotEmpty && !saving;

  int get reviewCount => lines.where((l) => l.needsReview).length;

  LogSpendDraft copyWith({
    List<SpendLine>? lines,
    SpendEntryMode? mode,
    Object? pendingOverride = _unset,
    Object? warning = _unset,
    bool? saving,
    bool? saved,
  }) =>
      LogSpendDraft(
        lines: lines ?? this.lines,
        mode: mode ?? this.mode,
        pendingOverride: pendingOverride == _unset
            ? this.pendingOverride
            : pendingOverride as OverrideRequest?,
        warning: warning == _unset ? this.warning : warning as String?,
        saving: saving ?? this.saving,
        saved: saved ?? this.saved,
      );

  static const Object _unset = Object();
}

/// Holds the lines while the student is entering them, and runs each one past
/// the isolation rule before anything is written.
class LogSpendController extends Notifier<LogSpendDraft> {
  var _nextId = 0;

  @override
  LogSpendDraft build() => LogSpendDraft(lines: [_blankLine()]);

  SpendLine _blankLine() => SpendLine(id: 'line-${_nextId++}');

  void setMode(SpendEntryMode mode) => state = state.copyWith(mode: mode);

  void addLine() =>
      state = state.copyWith(lines: [...state.lines, _blankLine()], saved: false);

  void removeLine(String id) {
    final remaining = state.lines.where((l) => l.id != id).toList();
    state = state.copyWith(
      lines: remaining.isEmpty ? [_blankLine()] : remaining,
      saved: false,
    );
  }

  void setAmount(String id, Money amount) => _update(id, (l) => l.copyWith(amount: amount));

  void setDescription(String id, String description) =>
      _update(id, (l) => l.copyWith(description: description));

  /// Choosing a pocket clears the review flag: the student has just told the
  /// app what the line is.
  void setPocket(String id, String pocketId) =>
      _update(id, (l) => l.copyWith(pocketId: pocketId, needsReview: false));

  void dismissOverride() =>
      state = state.copyWith(pendingOverride: null, warning: null);

  void nominateSource(String templateId) {
    final pending = state.pendingOverride;
    if (pending == null) return;
    state = state.copyWith(
      pendingOverride: pending.copyWith(sourceTemplateId: templateId),
    );
  }

  /// Runs every complete line past [authoriseSpend], then writes them.
  ///
  /// Returns true when the ledger was written. A locked essential pocket stops
  /// the write and puts an [OverrideRequest] on the state instead — that is the
  /// first of the two steps, and there is no path around it.
  Future<bool> confirm() async {
    if (!state.canConfirm) return false;

    final user = await ref.read(currentUserProvider.future);
    final allowance = await ref.read(currentAllowanceProvider.future);
    final pockets = await ref.read(pocketsProvider.future);
    if (user == null || allowance == null) return false;

    final byId = {
      for (final pocket in pockets)
        if (pocket.pocketId != null) pocket.pocketId!: pocket,
    };

    // Several lines can land in the same pocket, so authorisation runs against
    // the pocket as it will be after the earlier lines in this receipt — not as
    // it is now. Otherwise a receipt could walk a pocket past its limit one
    // line at a time without ever tripping the rule.
    final running = <String, Pocket>{...byId};
    String? warning;

    for (final line in state.completeLines) {
      final pocket = running[line.pocketId];
      if (pocket == null) continue;

      final result = authoriseSpend(
        pocket: pocket,
        amount: line.amount,
        allPockets: running.values.toList(growable: false),
      );

      switch (result) {
        case RequiresOverride():
          state = state.copyWith(
            pendingOverride:
                OverrideRequest(refusal: result, lineId: line.id),
            warning: null,
          );
          return false;
        case SpendPermittedWithWarning():
          warning = '${result.pocketName} goes '
              '${result.overspend.format()} over.';
        case SpendPermitted():
          break;
      }

      running[line.pocketId!] =
          pocket.copyWith(spent: pocket.spent + line.amount);
    }

    state = state.copyWith(saving: true, warning: warning);

    await ref.read(transactionDaoProvider).recordReceipt(
          userId: user.userId,
          entryMethod: EntryMethod.manual,
          occurredAt: ref.read(nowProvider)(),
          lines: [
            for (final line in state.completeLines)
              (
                pocketId: line.pocketId!,
                amount: line.amount,
                description: line.description.isEmpty ? null : line.description,
              ),
          ],
        );

    state = state.copyWith(saving: false, saved: true, pendingOverride: null);
    return true;
  }

  /// Step two: move the money, then write the line with `was_override` set.
  ///
  /// The transfer moves allocation between pockets. The ledger stays a record
  /// of what was bought; the budget stays a record of what was planned.
  Future<bool> confirmOverride() async {
    final pending = state.pendingOverride;
    final source = pending?.sourceTemplateId;
    if (pending == null || source == null) return false;

    final user = await ref.read(currentUserProvider.future);
    final pockets = await ref.read(pocketsProvider.future);
    if (user == null) return false;

    final line = state.lines.firstWhere((l) => l.id == pending.lineId);
    final from = pockets.where((p) => p.templateId == source).firstOrNull;
    final to = pockets.where((p) => p.pocketId == line.pocketId).firstOrNull;
    if (from?.pocketId == null || to?.pocketId == null) return false;

    // Move exactly what is short, never more.
    final amount = pending.refusal.shortfall.isPositive
        ? pending.refusal.shortfall
        : line.amount;

    state = state.copyWith(saving: true);

    final dao = ref.read(budgetPocketDaoProvider);
    await dao.transferAllocation(
      fromPocketId: from!.pocketId!,
      toPocketId: to!.pocketId!,
      amount: amount,
      now: ref.read(nowProvider)(),
    );

    await ref.read(transactionDaoProvider).recordSpend(
          userId: user.userId,
          pocketId: line.pocketId!,
          amount: line.amount,
          description: line.description.isEmpty ? null : line.description,
          occurredAt: ref.read(nowProvider)(),
          wasOverride: true,
        );

    state = state.copyWith(
      saving: false,
      saved: true,
      pendingOverride: null,
      lines: state.lines.where((l) => l.id != line.id).toList(),
    );
    return true;
  }

  void reset() {
    _nextId = 0;
    state = LogSpendDraft(lines: [_blankLine()]);
  }

  void _update(String id, SpendLine Function(SpendLine) change) {
    state = state.copyWith(
      lines: [
        for (final line in state.lines)
          if (line.id == id) change(line) else line,
      ],
      saved: false,
    );
  }
}

final logSpendControllerProvider =
    NotifierProvider<LogSpendController, LogSpendDraft>(
  LogSpendController.new,
);
