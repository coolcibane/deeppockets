import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';

import '../../core/money.dart';
import '../../domain/models/enums.dart';
import '../database.dart';
import '../tables/pocket_tables.dart';

part 'transaction_dao.g.dart';

/// The ledger, and the only thing in the app allowed to touch
/// `budget_pocket.spent_amount`.
///
/// # The integrity rule
///
/// `spent_amount` is a derived field. It is stored so a dashboard does not have
/// to sum the ledger on every frame, and that is the only reason. It must
/// therefore be recomputed from `transaction_record` **inside the same database
/// transaction** that inserts, voids or edits a ledger row.
///
/// The recomputation is [_recomputeSpent] and it is private. There is
/// deliberately no public method anywhere that sets `spent_amount` on its own —
/// if there were, someone would eventually call it, and the stored figure and
/// the ledger would part company with nothing to catch it.
///
/// `test/domain/spent_amount_integrity_test.dart` proves the two cannot
/// diverge across an insert, a void and an edit.
@DriftAccessor(tables: [TransactionRecords, BudgetPockets])
class TransactionDao extends DatabaseAccessor<DeepPocketsDatabase>
    with _$TransactionDaoMixin {
  TransactionDao(super.db);

  static const _uuid = Uuid();

  // ── Reads ─────────────────────────────────────────────────────────────────

  /// Live lines in one pocket, most recent first. Voided rows are excluded —
  /// they stay in the table for the audit trail, not for the student.
  Future<List<TransactionRow>> forPocket(String pocketId) =>
      (select(transactionRecords)
            ..where((t) => t.pocketId.equals(pocketId) & t.voidedAt.isNull())
            ..orderBy([(t) => OrderingTerm.desc(t.occurredAt)]))
          .get();

  Stream<List<TransactionRow>> watchForPocket(String pocketId) =>
      (select(transactionRecords)
            ..where((t) => t.pocketId.equals(pocketId) & t.voidedAt.isNull())
            ..orderBy([(t) => OrderingTerm.desc(t.occurredAt)]))
          .watch();

  Stream<List<TransactionRow>> watchRecent(String userId, {int limit = 20}) =>
      (select(transactionRecords)
            ..where((t) => t.userId.equals(userId) & t.voidedAt.isNull())
            ..orderBy([(t) => OrderingTerm.desc(t.occurredAt)])
            ..limit(limit))
          .watch();

  /// Every line including voided ones. For the audit view, and for the test
  /// that proves a void is a soft delete.
  Future<List<TransactionRow>> allForPocket(String pocketId) =>
      (select(transactionRecords)..where((t) => t.pocketId.equals(pocketId)))
          .get();

  Future<TransactionRow?> byId(String transactionId) =>
      (select(transactionRecords)
            ..where((t) => t.transactionId.equals(transactionId)))
          .getSingleOrNull();

  /// Spends made through the two-step override. Surfaced in the monthly review.
  Future<List<TransactionRow>> overridesFor(String userId) =>
      (select(transactionRecords)
            ..where((t) =>
                t.userId.equals(userId) &
                t.wasOverride.equals(true) &
                t.voidedAt.isNull()))
          .get();

  // ── Writes ────────────────────────────────────────────────────────────────

  /// Records a spend and recomputes the pocket's `spent_amount` in the same
  /// database transaction.
  ///
  /// [wasOverride] is set by the caller from the result of `authoriseSpend`.
  /// Nothing here re-derives it — the authorisation rule owns that decision.
  Future<String> recordSpend({
    required String userId,
    required String pocketId,
    required Money amount,
    String? description,
    required DateTime occurredAt,
    EntryMethod entryMethod = EntryMethod.manual,
    double? ocrConfidence,
    bool wasOverride = false,
    DateTime? now,
  }) async {
    if (!amount.isPositive) {
      throw ArgumentError.value(
        amount,
        'amount',
        'a ledger line must be a positive amount; correct a mistake by voiding '
            'the line and writing a new one',
      );
    }

    final id = _uuid.v4();
    final timestamp = (now ?? DateTime.now()).toIso8601String();

    await transaction(() async {
      await into(transactionRecords).insert(
        TransactionRecordsCompanion.insert(
          transactionId: id,
          userId: userId,
          pocketId: pocketId,
          amountCents: amount.cents,
          description: Value(description),
          occurredAt: occurredAt.toIso8601String(),
          entryMethod: entryMethod,
          ocrConfidence: Value(ocrConfidence),
          wasOverride: Value(wasOverride),
          clientUpdatedAt: timestamp,
          createdAt: timestamp,
        ),
      );
      await _recomputeSpent(pocketId, timestamp);
    });

    return id;
  }

  /// Records several lines from one receipt across several pockets.
  ///
  /// One transaction for the lot: a receipt either lands whole or not at all,
  /// and every pocket it touched is recomputed before the transaction closes.
  Future<List<String>> recordReceipt({
    required String userId,
    required List<({String pocketId, Money amount, String? description})> lines,
    required DateTime occurredAt,
    EntryMethod entryMethod = EntryMethod.ocr,
    double? ocrConfidence,
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    final ids = <String>[];

    await transaction(() async {
      final touched = <String>{};
      for (final line in lines) {
        if (!line.amount.isPositive) {
          throw ArgumentError.value(
              line.amount, 'amount', 'a ledger line must be positive');
        }
        final id = _uuid.v4();
        ids.add(id);
        touched.add(line.pocketId);
        await into(transactionRecords).insert(
          TransactionRecordsCompanion.insert(
            transactionId: id,
            userId: userId,
            pocketId: line.pocketId,
            amountCents: line.amount.cents,
            description: Value(line.description),
            occurredAt: occurredAt.toIso8601String(),
            entryMethod: entryMethod,
            ocrConfidence: Value(ocrConfidence),
            clientUpdatedAt: timestamp,
            createdAt: timestamp,
          ),
        );
      }
      for (final pocketId in touched) {
        await _recomputeSpent(pocketId, timestamp);
      }
    });

    return ids;
  }

  /// Soft-deletes a line and recomputes the pocket in the same transaction.
  ///
  /// The row stays. A student asking why their groceries figure changed can be
  /// shown the line that was voided and when.
  Future<void> voidTransaction(String transactionId, {DateTime? now}) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();

    await transaction(() async {
      final row = await (select(transactionRecords)
            ..where((t) => t.transactionId.equals(transactionId)))
          .getSingleOrNull();
      if (row == null || row.voidedAt != null) return;

      await (update(transactionRecords)
            ..where((t) => t.transactionId.equals(transactionId)))
          .write(TransactionRecordsCompanion(
        voidedAt: Value(timestamp),
        syncStatus: const Value(SyncStatus.pending),
        clientUpdatedAt: Value(timestamp),
      ));
      await _recomputeSpent(row.pocketId, timestamp);
    });
  }

  /// Edits a line in place, recomputing every pocket the edit touched.
  ///
  /// Moving a line to a different pocket recomputes both — the one it left and
  /// the one it joined — inside the one transaction, so neither is ever briefly
  /// wrong.
  Future<void> editTransaction({
    required String transactionId,
    Money? amount,
    String? description,
    String? pocketId,
    DateTime? occurredAt,
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();

    await transaction(() async {
      final row = await (select(transactionRecords)
            ..where((t) => t.transactionId.equals(transactionId)))
          .getSingleOrNull();
      if (row == null) {
        throw StateError('no transaction $transactionId to edit');
      }
      if (amount != null && !amount.isPositive) {
        throw ArgumentError.value(
            amount, 'amount', 'a ledger line must be a positive amount');
      }

      await (update(transactionRecords)
            ..where((t) => t.transactionId.equals(transactionId)))
          .write(TransactionRecordsCompanion(
        amountCents: amount == null ? const Value.absent() : Value(amount.cents),
        description:
            description == null ? const Value.absent() : Value(description),
        pocketId: pocketId == null ? const Value.absent() : Value(pocketId),
        occurredAt: occurredAt == null
            ? const Value.absent()
            : Value(occurredAt.toIso8601String()),
        syncStatus: const Value(SyncStatus.pending),
        clientUpdatedAt: Value(timestamp),
      ));

      await _recomputeSpent(row.pocketId, timestamp);
      if (pocketId != null && pocketId != row.pocketId) {
        await _recomputeSpent(pocketId, timestamp);
      }
    });
  }

  /// Recomputes `spent_amount` for one pocket from the live ledger lines.
  ///
  /// Private, and every caller above is already inside a [transaction]. This is
  /// the whole of the integrity rule: there is no path to `spent_amount` that
  /// does not come through here, and no path through here that is not in the
  /// same transaction as the ledger write that prompted it.
  ///
  /// `COALESCE` handles the pocket whose last line was just voided — the sum of
  /// no rows is null, and the pocket's spend is zero, not null.
  Future<void> _recomputeSpent(String pocketId, String timestamp) =>
      customUpdate(
        'UPDATE budget_pocket SET spent_amount = ('
        '  SELECT COALESCE(SUM(amount), 0) FROM transaction_record '
        '  WHERE pocket_id = ? AND voided_at IS NULL'
        '), updated_at = ? WHERE pocket_id = ?',
        variables: [
          Variable.withString(pocketId),
          Variable.withString(timestamp),
          Variable.withString(pocketId),
        ],
        updates: {budgetPockets},
      );

  /// The ledger's own view of a pocket's spend, computed from scratch.
  ///
  /// Exists for the integrity test and for a repair path, never for display —
  /// screens read `budget_pocket.spent_amount`, which this keeps honest.
  Future<Money> ledgerSpendFor(String pocketId) async {
    final rows = await (select(transactionRecords)
          ..where((t) => t.pocketId.equals(pocketId) & t.voidedAt.isNull()))
        .get();
    return Money(rows.fold(0, (total, row) => total + row.amountCents));
  }

  /// The stored figure, for the same comparison.
  Future<Money> storedSpendFor(String pocketId) async {
    final row = await (select(budgetPockets)
          ..where((p) => p.pocketId.equals(pocketId)))
        .getSingle();
    return Money(row.spentAmountCents);
  }
}
