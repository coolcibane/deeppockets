import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/data/seed.dart';
import 'package:deep_pockets/domain/rules/pocket_calculations.dart';
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-94 .. T-104 — the critical integrity rule (Step 4).
///
/// `budget_pocket.spent_amount` is derived from `transaction_record`. It is
/// stored for read performance only, and it must be recomputed inside the same
/// database transaction that writes the ledger row. These tests prove the two
/// cannot diverge across an insert, a void and an edit.
void main() {
  late DeepPocketsDatabase db;
  late String userId;
  late String allowanceId;
  late String pocketId;
  late String otherPocketId;

  /// Fails unless every pocket's stored `spent_amount` equals the sum of its
  /// live ledger lines. Called after every write below.
  Future<void> expectLedgerAndStoredAgree(List<String> pocketIds) async {
    for (final id in pocketIds) {
      final stored = await db.transactionDao.storedSpendFor(id);
      final ledger = await db.transactionDao.ledgerSpendFor(id);
      expect(stored, ledger,
          reason: 'spent_amount for $id has drifted from the ledger');
    }
  }

  setUp(() async {
    db = DeepPocketsDatabase(NativeDatabase.memory());
    await PocketCatalogueSeed.run(db);

    userId = await db.userDao.createUser(
      displayName: 'Naledi',
      pinHash: 'not-a-real-hash',
      now: DateTime(2025, 9, 5),
    );

    allowanceId = await db.allowanceDao.createAllowance(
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
      name: 'Transport',
      isEssential: true,
      colourIndex: 2,
      displayOrder: 1,
      now: DateTime(2025, 9, 5),
    );
    await db.pocketTemplateDao.createTemplate(
      userId: userId,
      name: 'Takeaways',
      isEssential: false,
      colourIndex: 6,
      displayOrder: 2,
      now: DateTime(2025, 9, 5),
    );

    await db.budgetPocketDao.instantiatePeriod(
      allowanceId: allowanceId,
      userId: userId,
      now: DateTime(2025, 9, 5),
    );

    final pockets = await db.budgetPocketDao.pocketsFor(allowanceId);
    pocketId = pockets.firstWhere((p) => p.name == 'Groceries').pocketId!;
    otherPocketId = pockets.firstWhere((p) => p.name == 'Transport').pocketId!;

    await db.budgetPocketDao.saveAllocations({
      pocketId: Money.rands(1400),
      otherPocketId: Money.rands(600),
    }, now: DateTime(2025, 9, 5));
  });

  tearDown(() => db.close());

  test('T-94 a fresh pocket has zero spend, and the two agree', () async {
    expect(await db.transactionDao.storedSpendFor(pocketId), Money.zero);
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);
  });

  test('T-95 an insert updates spent_amount in the same transaction', () async {
    await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.fromRands(36.99),
      description: 'Tastic parboiled rice 2 kg',
      occurredAt: DateTime(2025, 9, 8),
    );

    expect(await db.transactionDao.storedSpendFor(pocketId), Money(3699));
    await expectLedgerAndStoredAgree([pocketId]);
  });

  test('T-96 many inserts stay exact to the cent', () async {
    // Amounts chosen so a floating-point implementation would drift.
    const amounts = [36.99, 32.99, 28.00, 29.00, 64.50, 0.01, 0.02, 19.95];
    for (final amount in amounts) {
      await db.transactionDao.recordSpend(
        userId: userId,
        pocketId: pocketId,
        amount: Money.fromRands(amount),
        occurredAt: DateTime(2025, 9, 8),
      );
    }

    expect(await db.transactionDao.storedSpendFor(pocketId), Money(21146));
    await expectLedgerAndStoredAgree([pocketId]);
  });

  test('T-97 a void is a soft delete that recomputes the pocket', () async {
    final first = await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(200),
      occurredAt: DateTime(2025, 9, 8),
    );
    await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(150),
      occurredAt: DateTime(2025, 9, 9),
    );
    expect(await db.transactionDao.storedSpendFor(pocketId), Money.rands(350));

    await db.transactionDao.voidTransaction(first);

    expect(await db.transactionDao.storedSpendFor(pocketId), Money.rands(150));
    await expectLedgerAndStoredAgree([pocketId]);

    // The row is still there — the audit trail survives.
    final all = await db.transactionDao.allForPocket(pocketId);
    expect(all, hasLength(2));
    expect(all.firstWhere((t) => t.transactionId == first).voidedAt, isNotNull);
    // But it is out of the live list.
    expect(await db.transactionDao.forPocket(pocketId), hasLength(1));
  });

  test('T-98 voiding the last line leaves zero, not null', () async {
    final id = await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(200),
      occurredAt: DateTime(2025, 9, 8),
    );
    await db.transactionDao.voidTransaction(id);

    expect(await db.transactionDao.storedSpendFor(pocketId), Money.zero);
    await expectLedgerAndStoredAgree([pocketId]);
  });

  test('T-99 voiding twice is harmless', () async {
    final id = await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(200),
      occurredAt: DateTime(2025, 9, 8),
    );
    await db.transactionDao.voidTransaction(id);
    await db.transactionDao.voidTransaction(id);

    expect(await db.transactionDao.storedSpendFor(pocketId), Money.zero);
    await expectLedgerAndStoredAgree([pocketId]);
  });

  test('T-100 an edit to the amount recomputes the pocket', () async {
    // The receipt line printed as "ND 4113 PROMO" and the student fixes it.
    final id = await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.fromRands(64.50),
      description: 'ND 4113 PROMO',
      occurredAt: DateTime(2025, 9, 8),
    );

    await db.transactionDao.editTransaction(
      transactionId: id,
      amount: Money.fromRands(46.50),
      description: 'Washing powder 2 kg',
    );

    expect(await db.transactionDao.storedSpendFor(pocketId), Money(4650));
    await expectLedgerAndStoredAgree([pocketId]);
  });

  test('T-101 moving a line to another pocket recomputes both', () async {
    final id = await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(120),
      occurredAt: DateTime(2025, 9, 8),
    );
    expect(await db.transactionDao.storedSpendFor(pocketId), Money.rands(120));
    expect(await db.transactionDao.storedSpendFor(otherPocketId), Money.zero);

    await db.transactionDao.editTransaction(
      transactionId: id,
      pocketId: otherPocketId,
    );

    expect(await db.transactionDao.storedSpendFor(pocketId), Money.zero);
    expect(
        await db.transactionDao.storedSpendFor(otherPocketId), Money.rands(120));
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);
  });

  test('T-102 a receipt across several pockets lands whole', () async {
    await db.transactionDao.recordReceipt(
      userId: userId,
      occurredAt: DateTime(2025, 9, 8, 17, 42),
      ocrConfidence: 0.91,
      lines: [
        (pocketId: pocketId, amount: Money.fromRands(36.99), description: 'Rice 2 kg'),
        (pocketId: pocketId, amount: Money.fromRands(28.00), description: 'Bread x2'),
        (
          pocketId: otherPocketId,
          amount: Money.fromRands(29.00),
          description: 'Taxi fare'
        ),
      ],
    );

    expect(await db.transactionDao.storedSpendFor(pocketId), Money(6499));
    expect(await db.transactionDao.storedSpendFor(otherPocketId), Money(2900));
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);
  });

  test('T-103 the full insert, void and edit sequence never diverges', () async {
    // The sequence the brief asks for, checked after every single step.
    final a = await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.fromRands(36.99),
      occurredAt: DateTime(2025, 9, 8),
    );
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);

    final b = await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.fromRands(64.50),
      occurredAt: DateTime(2025, 9, 9),
    );
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);

    await db.transactionDao.voidTransaction(a);
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);

    await db.transactionDao.editTransaction(
      transactionId: b,
      amount: Money.fromRands(46.50),
    );
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);

    await db.transactionDao.editTransaction(
      transactionId: b,
      pocketId: otherPocketId,
    );
    await expectLedgerAndStoredAgree([pocketId, otherPocketId]);

    expect(await db.transactionDao.storedSpendFor(pocketId), Money.zero);
    expect(await db.transactionDao.storedSpendFor(otherPocketId), Money(4650));
  });

  test('T-104 the derived state a screen reads matches the ledger', () async {
    // The point of keeping spent_amount honest: the health state a student is
    // shown is computed from it.
    await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(1300),
      occurredAt: DateTime(2025, 9, 8),
    );

    final pockets = await db.budgetPocketDao.pocketsFor(allowanceId);
    final groceries = pockets.firstWhere((p) => p.name == 'Groceries');

    expect(groceries.spent, Money.rands(1300));
    expect(remainingIn(groceries), Money.rands(100));
    // R100 of R1 400 is 7,1% — acute, and the pocket is essential, so locked.
    expect(healthOf(groceries).name, 'acute');
    expect(isLocked(groceries), isTrue);
  });

  test('T-105 a ledger line must be a positive amount', () async {
    expect(
      () => db.transactionDao.recordSpend(
        userId: userId,
        pocketId: pocketId,
        amount: Money.rands(-50),
        occurredAt: DateTime(2025, 9, 8),
      ),
      throwsArgumentError,
    );
    expect(
      () => db.transactionDao.recordSpend(
        userId: userId,
        pocketId: pocketId,
        amount: Money.zero,
        occurredAt: DateTime(2025, 9, 8),
      ),
      throwsArgumentError,
    );
  });

  test('T-106 an override spend is flagged and retrievable', () async {
    await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(80),
      occurredAt: DateTime(2025, 9, 8),
      wasOverride: true,
    );
    await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: pocketId,
      amount: Money.rands(40),
      occurredAt: DateTime(2025, 9, 9),
    );

    final overrides = await db.transactionDao.overridesFor(userId);
    expect(overrides, hasLength(1));
    expect(overrides.single.amountCents, 8000);
    await expectLedgerAndStoredAgree([pocketId]);
  });
}
