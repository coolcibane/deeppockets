import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/daos/allowance_dao.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/domain/models/pocket.dart';
import 'package:deep_pockets/domain/rules/period_close.dart';
import 'package:drift/drift.dart' show Value;
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-107 .. T-112 — the period close against a real database.
///
/// The pure function is tested in `period_close_test.dart`. These prove the
/// writes match it, and that idempotency holds where it actually matters: on
/// disk, where a second run could otherwise double a student's carry-over.
void main() {
  late DeepPocketsDatabase db;
  late String userId;
  late String septemberId;

  setUp(() async {
    db = DeepPocketsDatabase(NativeDatabase.memory());

    userId = await db.userDao.createUser(
      displayName: 'Naledi',
      pinHash: 'not-a-real-hash',
      now: DateTime(2025, 9, 5),
    );

    await db.into(db.savingsGoals).insert(
          SavingsGoalsCompanion.insert(
            goalId: 'goal-laptop',
            userId: userId,
            name: 'Laptop',
            targetAmountCents: Money.rands(8000).cents,
            isDefaultSweep: const Value(true),
            createdAt: '2025-09-05T00:00:00.000',
          ),
        );

    septemberId = await db.allowanceDao.createAllowance(
      userId: userId,
      total: Money.rands(6400),
      asOf: DateTime(2025, 9, 5),
    );

    await db.pocketTemplateDao.createTemplate(
      userId: userId,
      name: 'Groceries',
      isEssential: true,
      colourIndex: 1,
      displayOrder: 0,
      now: DateTime(2025, 9, 5),
    );
    await db.pocketTemplateDao.createTemplate(
      userId: userId,
      name: 'Toiletries',
      isEssential: true,
      colourIndex: 5,
      displayOrder: 1,
      rolloverPolicy: RolloverPolicy.sweepToSavings,
      now: DateTime(2025, 9, 5),
    );
    await db.pocketTemplateDao.createTemplate(
      userId: userId,
      name: 'Takeaways',
      isEssential: false,
      colourIndex: 6,
      displayOrder: 2,
      rolloverPolicy: RolloverPolicy.reset,
      now: DateTime(2025, 9, 5),
    );

    await db.budgetPocketDao.instantiatePeriod(
      allowanceId: septemberId,
      userId: userId,
      now: DateTime(2025, 9, 5),
    );

    final pockets = await db.budgetPocketDao.pocketsFor(septemberId);
    await db.budgetPocketDao.saveAllocations({
      for (final pocket in pockets)
        pocket.pocketId!: switch (pocket.name) {
          'Groceries' => Money.rands(1400),
          'Toiletries' => Money.rands(300),
          _ => Money.rands(500),
        },
    }, now: DateTime(2025, 9, 5));

    // Spend some of each, leaving R520, R92 and R173.
    for (final (name, amount) in [
      ('Groceries', 880),
      ('Toiletries', 208),
      ('Takeaways', 327),
    ]) {
      final pocket = pockets.firstWhere((p) => p.name == name);
      await db.transactionDao.recordSpend(
        userId: userId,
        pocketId: pocket.pocketId!,
        amount: Money.rands(amount),
        occurredAt: DateTime(2025, 9, 20),
      );
    }
  });

  tearDown(() => db.close());

  /// Builds the close input the way the app does: the period's pockets, the
  /// active templates, and the student's goals.
  Future<PeriodCloseResult> computeClose() async {
    final allowance = await db.allowanceDao.byId(septemberId);
    final goals = await db.userDao.goalsOf(userId);

    return closePeriod(
      pockets: await db.budgetPocketDao.pocketsFor(septemberId),
      activeTemplates: await db.budgetPocketDao.templatePocketsFor(
        userId: userId,
        allowanceId: septemberId,
      ),
      goals: [for (final row in goals) _goalFrom(row)],
      isAlreadyClosed: allowance!.isClosed,
    );
  }

  test('T-107 the close writes one rollover row per pocket', () async {
    await db.budgetPocketDao.applyPeriodClose(
      allowanceId: septemberId,
      userId: userId,
      result: await computeClose(),
      now: DateTime(2025, 10, 3),
    );

    final rollovers = await db.budgetPocketDao.rolloversFor(septemberId);
    expect(rollovers, hasLength(3));
    expect(
      rollovers.map((r) => r.actionTaken).toSet(),
      {
        RolloverAction.carryOver,
        RolloverAction.sweepToSavings,
        RolloverAction.reset,
      },
    );
  });

  test('T-108 the close sets is_closed and stamps closed_at', () async {
    await db.budgetPocketDao.applyPeriodClose(
      allowanceId: septemberId,
      userId: userId,
      result: await computeClose(),
      now: DateTime(2025, 10, 3),
    );

    final allowance = await db.allowanceDao.byId(septemberId);
    expect(allowance!.isClosed, isTrue);
    expect(allowance.closedAt, isNotNull);
  });

  test('T-109 the sweep credits the default goal on disk', () async {
    await db.budgetPocketDao.applyPeriodClose(
      allowanceId: septemberId,
      userId: userId,
      result: await computeClose(),
      now: DateTime(2025, 10, 3),
    );

    final goals = await db.userDao.goalsOf(userId);
    expect(goals.single.savedAmountCents, Money.rands(92).cents);
  });

  test('T-110 running the close twice changes nothing', () async {
    final october = await db.allowanceDao.createAllowance(
      userId: userId,
      total: Money.rands(6400),
      asOf: DateTime(2025, 10, 3),
    );

    await db.budgetPocketDao.applyPeriodClose(
      allowanceId: septemberId,
      userId: userId,
      result: await computeClose(),
      nextAllowanceId: october,
      now: DateTime(2025, 10, 3),
    );

    final rolloversAfterFirst =
        await db.budgetPocketDao.rolloversFor(septemberId);
    final octoberAfterFirst = await db.budgetPocketDao.pocketsFor(october);
    final goalAfterFirst = (await db.userDao.goalsOf(userId)).single;

    // Second run. The domain function sees is_closed and returns a no-op; the
    // DAO would refuse anyway.
    await db.budgetPocketDao.applyPeriodClose(
      allowanceId: septemberId,
      userId: userId,
      result: await computeClose(),
      nextAllowanceId: october,
      now: DateTime(2025, 10, 3),
    );

    final rolloversAfterSecond =
        await db.budgetPocketDao.rolloversFor(septemberId);
    final octoberAfterSecond = await db.budgetPocketDao.pocketsFor(october);
    final goalAfterSecond = (await db.userDao.goalsOf(userId)).single;

    expect(rolloversAfterSecond.length, rolloversAfterFirst.length);
    expect(goalAfterSecond.savedAmountCents, goalAfterFirst.savedAmountCents,
        reason: 'a second close must not credit the goal twice');
    expect(
      octoberAfterSecond.map((p) => p.carriedIn.cents).toList(),
      octoberAfterFirst.map((p) => p.carriedIn.cents).toList(),
      reason: 'a second close must not double the carry-over',
    );
  });

  test('T-111 the carry-over lands on next period pocket for same template',
      () async {
    final october = await db.allowanceDao.createAllowance(
      userId: userId,
      total: Money.rands(6400),
      asOf: DateTime(2025, 10, 3),
    );

    await db.budgetPocketDao.applyPeriodClose(
      allowanceId: septemberId,
      userId: userId,
      result: await computeClose(),
      nextAllowanceId: october,
      now: DateTime(2025, 10, 3),
    );

    final pockets = await db.budgetPocketDao.pocketsFor(october);
    final groceries = pockets.firstWhere((p) => p.name == 'Groceries');
    final toiletries = pockets.firstWhere((p) => p.name == 'Toiletries');
    final takeaways = pockets.firstWhere((p) => p.name == 'Takeaways');

    expect(groceries.carriedIn, Money.rands(520)); // CARRY_OVER
    expect(toiletries.carriedIn, Money.zero); // swept to the goal
    expect(takeaways.carriedIn, Money.zero); // RESET
    // Allocation starts fresh; the student divides October themselves.
    expect(pockets.every((p) => p.allocated.isZero), isTrue);
  });

  test('T-112 the period stored on the allowance is the real 28-to-35 day one',
      () async {
    final allowance = await db.allowanceDao.byId(septemberId);
    final period = AllowanceDao.periodOf(allowance!);

    expect(period.start, DateTime(2025, 9, 5));
    expect(period.end, DateTime(2025, 10, 2));
    expect(period.lengthInDays, 28);
  });
}

/// Lifts a `savings_goal` row into the plain model the rules use.
SavingsGoal _goalFrom(SavingsGoalRow row) => SavingsGoal(
      goalId: row.goalId,
      name: row.name,
      target: Money(row.targetAmountCents),
      saved: Money(row.savedAmountCents),
      isDefaultSweep: row.isDefaultSweep,
    );
