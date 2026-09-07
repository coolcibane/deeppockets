import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/data/seed.dart';
import 'package:deep_pockets/main.dart';
import 'package:deep_pockets/providers/database_providers.dart';
import 'package:deep_pockets/providers/session_providers.dart';
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-149 .. T-152 — the isolation rule, driven through the real UI.
///
/// The rule is proven as pure logic in
/// `test/domain/spend_authorisation_test.dart`. These prove a student cannot
/// get around it by tapping: a locked essential pocket refuses the spend, the
/// refusal names where the money could come from, and only after the second
/// deliberate step does the ledger get written — with `was_override` set.
void main() {
  late DeepPocketsDatabase db;
  late String userId;
  late String lockedPocketId;

  final asOf = DateTime(2025, 9, 20, 9, 30);

  setUp(() async {
    EditableText.debugDeterministicCursor = true;
    db = DeepPocketsDatabase(NativeDatabase.memory());
    await PocketCatalogueSeed.run(db);

    userId = await db.userDao.createUser(
      displayName: 'Naledi',
      pinHash: 'a-hash',
      now: asOf,
    );
    await db.userDao.completeOnboarding(userId, now: asOf);

    final allowanceId = await db.allowanceDao.createAllowance(
      userId: userId,
      total: Money.rands(6400),
      asOf: asOf,
    );

    // Data & airtime is essential and down to R20 of R350 — under a tenth, so
    // acute, so locked. Groceries has R520 spare to fund an override.
    const setup = [
      ('Data & airtime', true, 3, 350, 330),
      ('Groceries', true, 1, 1400, 880),
      ('Transport', true, 2, 600, 465),
    ];

    for (var i = 0; i < setup.length; i++) {
      await db.pocketTemplateDao.createTemplate(
        userId: userId,
        name: setup[i].$1,
        isEssential: setup[i].$2,
        colourIndex: setup[i].$3,
        displayOrder: i,
        now: asOf,
      );
    }

    await db.budgetPocketDao.instantiatePeriod(
      allowanceId: allowanceId,
      userId: userId,
      now: asOf,
    );

    final pockets = await db.budgetPocketDao.pocketsFor(allowanceId);
    await db.budgetPocketDao.saveAllocations({
      for (final p in pockets)
        p.pocketId!: Money.rands(setup.firstWhere((s) => s.$1 == p.name).$4),
    }, now: asOf);

    for (final p in pockets) {
      await db.transactionDao.recordSpend(
        userId: userId,
        pocketId: p.pocketId!,
        amount: Money.rands(setup.firstWhere((s) => s.$1 == p.name).$5),
        occurredAt: asOf.subtract(const Duration(days: 3)),
        now: asOf,
      );
    }

    lockedPocketId =
        pockets.firstWhere((p) => p.name == 'Data & airtime').pocketId!;
  });

  tearDown(() async {
    EditableText.debugDeterministicCursor = false;
    await db.close();
  });

  Future<void> boot(WidgetTester tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          databaseProvider.overrideWithValue(db),
          nowProvider.overrideWithValue(() => asOf),
        ],
        child: const DeepPocketsApp(),
      ),
    );
    await tester.pumpAndSettle();
  }

  Future<void> disposeApp(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump(const Duration(milliseconds: 1));
  }

  /// Opens the log-spend sheet and enters a R80 line against the locked pocket.
  Future<void> enterLockedSpend(WidgetTester tester) async {
    await tester.tap(find.bySemanticsLabel('Log a spend'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField).last, '80');
    await tester.pumpAndSettle();

    await tester.tap(find.text('Choose a pocket'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Data & airtime').last);
    await tester.pumpAndSettle();
  }

  testWidgets('T-149 a locked pocket refuses the spend and writes nothing',
      (tester) async {
    await boot(tester);
    await enterLockedSpend(tester);

    await tester.tap(find.text('Confirm and split'));
    await tester.pumpAndSettle();

    // Step one: the refusal, on screen, naming the shortfall.
    expect(find.text('Step 2 — take it from another pocket'), findsOneWidget);
    expect(
      find.textContaining('Data & airtime is R60,00 short'),
      findsOneWidget,
    );

    // And nothing has been written.
    expect(await db.transactionDao.storedSpendFor(lockedPocketId),
        Money.rands(330),
        reason: 'a refused spend must not reach the ledger');

    await disposeApp(tester);
  });

  testWidgets('T-150 the refusal offers only pockets with a real surplus',
      (tester) async {
    await boot(tester);
    await enterLockedSpend(tester);
    await tester.tap(find.text('Confirm and split'));
    await tester.pumpAndSettle();

    // A source chip is labelled "Name · amount". Groceries has R520 spare.
    expect(find.textContaining('Groceries · R520'), findsOneWidget);
    // Transport is at R135 of R600 — moderate, so taking from it would only
    // move the problem. Matched on the chip's own format, because the Home
    // screen behind the sheet is still in the tree and names it too.
    expect(find.textContaining('Transport · '), findsNothing);

    await disposeApp(tester);
  });

  testWidgets('T-151 confirming is refused until a source is nominated',
      (tester) async {
    await boot(tester);
    await enterLockedSpend(tester);
    await tester.tap(find.text('Confirm and split'));
    await tester.pumpAndSettle();

    expect(find.text('Choose a pocket first'), findsOneWidget);
    expect(find.textContaining('and unlock'), findsNothing,
        reason: 'the second step is not available until a source is chosen');

    await disposeApp(tester);
  });

  testWidgets('T-152 the second step moves the money and flags the ledger row',
      (tester) async {
    await boot(tester);
    await enterLockedSpend(tester);
    await tester.tap(find.text('Confirm and split'));
    await tester.pumpAndSettle();

    await tester.tap(find.textContaining('Groceries · R520'));
    await tester.pumpAndSettle();

    expect(find.text('Move R60 and unlock'), findsOneWidget);
    await tester.tap(find.text('Move R60 and unlock'));
    await tester.pumpAndSettle();

    final pockets = await db.budgetPocketDao.pocketsFor(
      (await db.allowanceDao.allowanceFor(userId, asOf))!.allowanceId,
    );
    final data = pockets.firstWhere((p) => p.name == 'Data & airtime');
    final groceries = pockets.firstWhere((p) => p.name == 'Groceries');

    // Allocation moved — the ledger stays a record of what was bought, the
    // budget a record of what was planned.
    expect(data.allocated, Money.rands(410));
    expect(groceries.allocated, Money.rands(1340));
    // Conserved: nothing was created.
    expect(data.allocated + groceries.allocated, Money.rands(1750));

    // The spend landed, and it is on the record as an override.
    expect(data.spent, Money.rands(410));
    final overrides = await db.transactionDao.overridesFor(userId);
    expect(overrides, hasLength(1));
    expect(overrides.single.amountCents, Money.rands(80).cents);

    await disposeApp(tester);
  });
}
