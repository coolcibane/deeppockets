import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';

import '../../core/dates.dart';
import '../../core/money.dart';
import '../../domain/models/enums.dart';
import '../database.dart';
import '../tables/identity_tables.dart';

part 'allowance_dao.g.dart';

@DriftAccessor(tables: [Allowances])
class AllowanceDao extends DatabaseAccessor<DeepPocketsDatabase>
    with _$AllowanceDaoMixin {
  AllowanceDao(super.db);

  static const _uuid = Uuid();

  /// The allowance covering [asOf], or null when none has been created yet.
  ///
  /// Matched on the period rather than on "the most recent row", so a student
  /// who opens the app before their money lands sees the period they are
  /// actually in.
  Future<AllowanceRow?> allowanceFor(String userId, DateTime asOf) {
    final period = currentPeriodFor(asOf);
    return (select(allowances)
          ..where((a) =>
              a.userId.equals(userId) &
              a.periodStart.equals(_isoDate(period.start))))
        .getSingleOrNull();
  }

  Stream<AllowanceRow?> watchAllowanceFor(String userId, DateTime asOf) {
    final period = currentPeriodFor(asOf);
    return (select(allowances)
          ..where((a) =>
              a.userId.equals(userId) &
              a.periodStart.equals(_isoDate(period.start))))
        .watchSingleOrNull();
  }

  Future<AllowanceRow?> byId(String allowanceId) =>
      (select(allowances)..where((a) => a.allowanceId.equals(allowanceId)))
          .getSingleOrNull();

  Future<List<AllowanceRow>> historyFor(String userId) =>
      (select(allowances)
            ..where((a) => a.userId.equals(userId))
            ..orderBy([(a) => OrderingTerm.desc(a.periodStart)]))
          .get();

  /// Creates the allowance for the period containing [asOf].
  ///
  /// `period_start` and `period_end` are computed here, once, and stored — the
  /// schema note explains why: a late disbursement can then be corrected
  /// without the arithmetic being re-run over it.
  ///
  /// `idx_allowance_one_per_period` makes a second call for the same period a
  /// constraint failure rather than a duplicate.
  Future<String> createAllowance({
    required String userId,
    required Money total,
    required DateTime asOf,
    PayoutStatus status = PayoutStatus.active,
    AllowanceSource source = AllowanceSource.manual,
    DateTime? disbursedOn,
  }) async {
    final period = currentPeriodFor(asOf);
    final timestamp = asOf.toIso8601String();
    final id = _uuid.v4();
    await into(allowances).insert(AllowancesCompanion.insert(
      allowanceId: id,
      userId: userId,
      periodStart: _isoDate(period.start),
      periodEnd: _isoDate(period.end),
      totalAmountCents: total.cents,
      payoutStatus: status,
      disbursedOn: Value(disbursedOn == null ? null : _isoDate(disbursedOn)),
      source: Value(source),
      createdAt: timestamp,
      updatedAt: timestamp,
    ));
    return id;
  }

  Future<void> updateTotal(String allowanceId, Money total, {DateTime? now}) =>
      (update(allowances)..where((a) => a.allowanceId.equals(allowanceId)))
          .write(AllowancesCompanion(
        totalAmountCents: Value(total.cents),
        updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
      ));

  Future<void> setPayoutStatus(String allowanceId, PayoutStatus status,
          {DateTime? now}) =>
      (update(allowances)..where((a) => a.allowanceId.equals(allowanceId)))
          .write(AllowancesCompanion(
        payoutStatus: Value(status),
        updatedAt: Value((now ?? DateTime.now()).toIso8601String()),
      ));

  /// The period this allowance covers, rebuilt from the stored dates.
  static AllowancePeriod periodOf(AllowanceRow row) => AllowancePeriod(
        start: DateTime.parse(row.periodStart),
        end: DateTime.parse(row.periodEnd),
      );

  static Money totalOf(AllowanceRow row) => Money(row.totalAmountCents);

  static String _isoDate(DateTime date) =>
      '${date.year.toString().padLeft(4, '0')}-'
      '${date.month.toString().padLeft(2, '0')}-'
      '${date.day.toString().padLeft(2, '0')}';
}
