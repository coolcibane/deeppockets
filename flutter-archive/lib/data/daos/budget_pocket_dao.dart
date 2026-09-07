import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';

import '../../core/money.dart';
import '../../domain/models/enums.dart';
import '../../domain/models/pocket.dart';
import '../../domain/rules/period_close.dart';
import '../database.dart';
import '../tables/identity_tables.dart';
import '../tables/pocket_tables.dart';

part 'budget_pocket_dao.g.dart';

@DriftAccessor(tables: [
  BudgetPockets,
  UserPocketTemplates,
  PocketRollovers,
  Allowances,
  SavingsGoals,
])
class BudgetPocketDao extends DatabaseAccessor<DeepPocketsDatabase>
    with _$BudgetPocketDaoMixin {
  BudgetPocketDao(super.db);

  static const _uuid = Uuid();

  /// This period's pockets, joined to their templates and lifted into the plain
  /// [Pocket] the rules work on.
  ///
  /// The join is what carries `is_essential`, the colour and the rollover
  /// policy across — those live on the template, not on the period's row.
  Future<List<Pocket>> pocketsFor(String allowanceId) async {
    final query = select(budgetPockets).join([
      innerJoin(
        userPocketTemplates,
        userPocketTemplates.templateId.equalsExp(budgetPockets.templateId),
      ),
    ])
      ..where(budgetPockets.allowanceId.equals(allowanceId))
      ..orderBy([OrderingTerm.asc(userPocketTemplates.displayOrder)]);

    final rows = await query.get();
    return rows.map(_toPocket).toList(growable: false);
  }

  Stream<List<Pocket>> watchPocketsFor(String allowanceId) {
    final query = select(budgetPockets).join([
      innerJoin(
        userPocketTemplates,
        userPocketTemplates.templateId.equalsExp(budgetPockets.templateId),
      ),
    ])
      ..where(budgetPockets.allowanceId.equals(allowanceId))
      ..orderBy([OrderingTerm.asc(userPocketTemplates.displayOrder)]);

    return query.watch().map(
          (rows) => rows.map(_toPocket).toList(growable: false),
        );
  }

  Future<Pocket?> pocketById(String pocketId) async {
    final query = select(budgetPockets).join([
      innerJoin(
        userPocketTemplates,
        userPocketTemplates.templateId.equalsExp(budgetPockets.templateId),
      ),
    ])
      ..where(budgetPockets.pocketId.equals(pocketId));
    final row = await query.getSingleOrNull();
    return row == null ? null : _toPocket(row);
  }

  Pocket _toPocket(TypedResult row) {
    final pocket = row.readTable(budgetPockets);
    final template = row.readTable(userPocketTemplates);
    return Pocket(
      pocketId: pocket.pocketId,
      templateId: template.templateId,
      name: template.name,
      isEssential: template.isEssential,
      colourIndex: template.colourIndex,
      displayOrder: template.displayOrder,
      rolloverPolicy: template.rolloverPolicy,
      allocated: Money(pocket.allocatedAmountCents),
      carriedIn: Money(pocket.carriedInAmountCents),
      spent: Money(pocket.spentAmountCents),
    );
  }

  /// One [Pocket] per **active template**, whether or not this period has a row
  /// for it.
  ///
  /// This is what the period close needs: a template the student added
  /// mid-period has no `budget_pocket` row yet but still has to get one next
  /// period. Templates with a row keep its numbers; templates without get a
  /// zeroed pocket.
  Future<List<Pocket>> templatePocketsFor({
    required String userId,
    required String allowanceId,
  }) async {
    final existing = {
      for (final pocket in await pocketsFor(allowanceId)) pocket.templateId: pocket,
    };
    final templates = await (select(userPocketTemplates)
          ..where((t) => t.userId.equals(userId) & t.isActive.equals(true))
          ..orderBy([(t) => OrderingTerm.asc(t.displayOrder)]))
        .get();

    return [
      for (final template in templates)
        existing[template.templateId] ??
            Pocket(
              templateId: template.templateId,
              name: template.name,
              isEssential: template.isEssential,
              colourIndex: template.colourIndex,
              displayOrder: template.displayOrder,
              rolloverPolicy: template.rolloverPolicy,
            ),
    ];
  }

  /// Creates one `budget_pocket` row per active template for [allowanceId].
  ///
  /// Idempotent through `UNIQUE (allowance_id, template_id)` plus
  /// `insertOrIgnore`: calling it twice for the same period is harmless.
  Future<void> instantiatePeriod({
    required String allowanceId,
    required String userId,
    Map<String, Money> carriedIn = const {},
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    final templates = await (select(userPocketTemplates)
          ..where((t) => t.userId.equals(userId) & t.isActive.equals(true))
          ..orderBy([(t) => OrderingTerm.asc(t.displayOrder)]))
        .get();

    await batch((b) {
      for (final template in templates) {
        b.insert(
          budgetPockets,
          BudgetPocketsCompanion.insert(
            pocketId: _uuid.v4(),
            allowanceId: allowanceId,
            templateId: template.templateId,
            carriedInAmountCents:
                Value(carriedIn[template.templateId]?.cents ?? 0),
            updatedAt: timestamp,
          ),
          mode: InsertMode.insertOrIgnore,
        );
      }
    });
  }

  /// Writes a whole split at once.
  ///
  /// Validation is the caller's job — `validateAllocation` in the domain layer
  /// owns BR-01 and BR-09, and this method deliberately does not repeat those
  /// rules where they could fall out of step.
  Future<void> saveAllocations(Map<String, Money> byPocketId,
      {DateTime? now}) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    await batch((b) {
      for (final entry in byPocketId.entries) {
        b.update(
          budgetPockets,
          BudgetPocketsCompanion(
            allocatedAmountCents: Value(entry.value.cents),
            updatedAt: Value(timestamp),
          ),
          where: (p) => p.pocketId.equals(entry.key),
        );
      }
    });
  }

  /// Moves allocation between two pockets — the second step of an override.
  ///
  /// One transaction, so the money can never exist in both pockets or neither.
  Future<void> transferAllocation({
    required String fromPocketId,
    required String toPocketId,
    required Money amount,
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toIso8601String();
    await transaction(() async {
      await customUpdate(
        'UPDATE budget_pocket SET allocated_amount = allocated_amount - ?, '
        'updated_at = ? WHERE pocket_id = ?',
        variables: [
          Variable.withInt(amount.cents),
          Variable.withString(timestamp),
          Variable.withString(fromPocketId),
        ],
        updates: {budgetPockets},
      );
      await customUpdate(
        'UPDATE budget_pocket SET allocated_amount = allocated_amount + ?, '
        'updated_at = ? WHERE pocket_id = ?',
        variables: [
          Variable.withInt(amount.cents),
          Variable.withString(timestamp),
          Variable.withString(toPocketId),
        ],
        updates: {budgetPockets},
      );
    });
  }

  /// What the student allocated in the period before [beforePeriodStart].
  ///
  /// Backs the "Use last month" preset on the allocation screen. Keyed by
  /// template so a pocket that has been renamed or recoloured still matches.
  Future<Map<String, Money>> previousAllocations({
    required String userId,
    required String beforePeriodStart,
  }) async {
    final previous = await (select(allowances)
          ..where((a) =>
              a.userId.equals(userId) &
              a.periodStart.isSmallerThanValue(beforePeriodStart))
          ..orderBy([(a) => OrderingTerm.desc(a.periodStart)])
          ..limit(1))
        .getSingleOrNull();
    if (previous == null) return const {};

    final rows = await (select(budgetPockets)
          ..where((p) => p.allowanceId.equals(previous.allowanceId)))
        .get();
    return {
      for (final row in rows) row.templateId: Money(row.allocatedAmountCents),
    };
  }

  /// Applies a [PeriodCloseResult] to the database.
  ///
  /// Everything happens in one transaction: the rollover rows, the credits to
  /// savings goals, the next period's pockets, and `allowance.is_closed`. The
  /// flag going in with the rows is what makes a second run a no-op — the
  /// domain function reads it and returns [PeriodCloseResult.noOp], and
  /// `UNIQUE (from_pocket_id)` catches anything that somehow gets past that.
  ///
  /// [nextAllowanceId] may be null when the next period's allowance has not
  /// been created yet; the carried-in amounts are returned so the caller can
  /// pass them to [instantiatePeriod] when it is.
  Future<Map<String, Money>> applyPeriodClose({
    required String allowanceId,
    required String userId,
    required PeriodCloseResult result,
    String? nextAllowanceId,
    DateTime? now,
  }) async {
    if (result.wasAlreadyClosed) return const {};

    final timestamp = (now ?? DateTime.now()).toIso8601String();
    final carriedIn = <String, Money>{
      for (final pocket in result.nextPeriodPockets)
        if (pocket.carriedIn.isPositive) pocket.templateId: pocket.carriedIn,
    };

    await transaction(() async {
      // Re-read the flag inside the transaction. Two closes racing from two
      // isolates both saw `is_closed = 0` before they got here.
      final allowance = await (select(allowances)
            ..where((a) => a.allowanceId.equals(allowanceId)))
          .getSingleOrNull();
      if (allowance == null || allowance.isClosed) return;

      for (final rollover in result.rollovers) {
        await into(pocketRollovers).insert(
          PocketRolloversCompanion.insert(
            rolloverId: _uuid.v4(),
            fromPocketId: rollover.fromPocketId,
            goalId: Value(rollover.goalId),
            surplusAmountCents: rollover.surplus.cents,
            actionTaken: rollover.action,
            wasUserOverride: Value(rollover.wasUserOverride),
            appliedAt: timestamp,
          ),
          mode: InsertMode.insertOrIgnore, // UNIQUE (from_pocket_id)
        );
      }

      for (final credit in result.goalCredits) {
        await customUpdate(
          'UPDATE savings_goal SET saved_amount = saved_amount + ? '
          'WHERE goal_id = ?',
          variables: [
            Variable.withInt(credit.amount.cents),
            Variable.withString(credit.goalId),
          ],
          updates: {savingsGoals},
        );
      }

      if (nextAllowanceId != null) {
        for (final pocket in result.nextPeriodPockets) {
          await into(budgetPockets).insert(
            BudgetPocketsCompanion.insert(
              pocketId: _uuid.v4(),
              allowanceId: nextAllowanceId,
              templateId: pocket.templateId,
              carriedInAmountCents: Value(pocket.carriedIn.cents),
              updatedAt: timestamp,
            ),
            mode: InsertMode.insertOrIgnore,
          );
        }
      }

      await (update(allowances)..where((a) => a.allowanceId.equals(allowanceId)))
          .write(AllowancesCompanion(
        isClosed: const Value(true),
        closedAt: Value(timestamp),
        updatedAt: Value(timestamp),
      ));
    });

    return carriedIn;
  }

  /// The rollover history for a period — "where did my leftover grocery money
  /// go".
  Future<List<PocketRolloverRow>> rolloversFor(String allowanceId) async {
    final query = select(pocketRollovers).join([
      innerJoin(
        budgetPockets,
        budgetPockets.pocketId.equalsExp(pocketRollovers.fromPocketId),
      ),
    ])
      ..where(budgetPockets.allowanceId.equals(allowanceId));
    final rows = await query.get();
    return rows.map((r) => r.readTable(pocketRollovers)).toList(growable: false);
  }

  /// Decisions a student made at the review prompt, in the shape the domain
  /// function wants them.
  static List<PocketCloseDecision> decisionsFrom(
    Map<String, ({RolloverPolicy policy, String? goalId})> byTemplateId,
  ) =>
      [
        for (final entry in byTemplateId.entries)
          PocketCloseDecision(
            templateId: entry.key,
            policy: entry.value.policy,
            nominatedGoalId: entry.value.goalId,
          ),
      ];
}
