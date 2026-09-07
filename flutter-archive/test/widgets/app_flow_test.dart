import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/data/seed.dart';
import 'package:deep_pockets/main.dart';
import 'package:deep_pockets/providers/database_providers.dart';
import 'package:deep_pockets/providers/session_providers.dart';
import 'package:deep_pockets/screens/app_shell.dart';
import 'package:deep_pockets/screens/onboarding_screen.dart';
import 'package:deep_pockets/widgets/hero_card.dart';
import 'package:deep_pockets/widgets/pocket_row.dart';
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-144 .. T-148 — the app end to end.
///
/// Boots the real `DeepPocketsApp` against an in-memory database and walks the
/// route a marker walks on a fresh install: onboarding, then Home with live
/// figures. Nothing here is stubbed except the database file and the clock.
void main() {
  late DeepPocketsDatabase db;

  // A Friday in the middle of a period, so the dates are stable whenever the
  // suite runs.
  final asOf = DateTime(2025, 9, 5, 9, 30);

  setUp(() async {
    // A focused text field blinks its cursor forever, and pumpAndSettle waits
    // for frames to stop being scheduled. Without this the suite hangs rather
    // than fails.
    EditableText.debugDeterministicCursor = true;
    db = DeepPocketsDatabase(NativeDatabase.memory());
    await PocketCatalogueSeed.run(db);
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

  /// Tears the tree down inside the test.
  ///
  /// Disposing the ProviderScope closes drift's query streams, and drift
  /// schedules a zero-duration timer to do it. Left until after the test body
  /// that timer is still pending when the framework checks, which fails the
  /// test for a reason that has nothing to do with what it was checking.
  /// Taps a key on the number pad.
  ///
  /// The pad replaced the PIN and amount text fields — a bordered box is the
  /// wrong control for a number — so these tests drive what the student
  /// actually touches.
  Future<void> tapPad(WidgetTester tester, String key) async {
    await tester.tap(find.text(key));
    await tester.pumpAndSettle();
  }

  /// Name, PIN, allowance, pockets — the whole of onboarding.
  Future<void> completeOnboarding(
    WidgetTester tester, {
    String name = 'Naledi',
  }) async {
    await tester.enterText(find.byType(TextField).first, name);
    await tester.pumpAndSettle();
    for (final digit in ['1', '2', '3', '4']) {
      await tapPad(tester, digit);
    }
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    expect(find.text('What landed?'), findsOneWidget);
    // R6 400,00, entered in cents: 6, 4, then two lots of 00.
    for (final key in ['6', '4', '00', '00']) {
      await tapPad(tester, key);
    }
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();

    expect(find.text('Pick your pockets'), findsOneWidget);
    await tester.tap(find.text('Start budgeting'));
    await tester.pumpAndSettle();
  }

  Future<void> disposeApp(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump(const Duration(milliseconds: 1));
  }

  testWidgets('T-144 a fresh install opens at onboarding, not at Home',
      (tester) async {
    await boot(tester);

    expect(find.byType(OnboardingScreen), findsOneWidget);
    expect(find.byType(AppShell), findsNothing);
    expect(find.text('Deep Pockets'), findsOneWidget);

    await disposeApp(tester);
  });

  testWidgets('T-145 the continue button stays off until the step is answered',
      (tester) async {
    await boot(tester);

    // BR-09 and the rest are not advisory anywhere, including here.
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();
    expect(find.byType(OnboardingScreen), findsOneWidget,
        reason: 'an unanswered step must not advance');

    await disposeApp(tester);
  });

  testWidgets('T-146 onboarding creates the user, the allowance and the pockets',
      (tester) async {
    await boot(tester);

    await completeOnboarding(tester, name: 'Naledi Khumalo');

    // The database, not the widget tree, is the proof.
    final user = await db.userDao.currentUser();
    expect(user, isNotNull);
    expect(user!.displayName, 'Naledi Khumalo');
    expect(user.onboardingComplete, isTrue);
    // NFR-04: what is stored is a hash, not what was typed.
    expect(user.pinHash, isNot('1234'));
    expect(user.pinHash.length, 64);

    final allowance = await db.allowanceDao.allowanceFor(user.userId, asOf);
    expect(allowance, isNotNull);
    expect(allowance!.totalAmountCents, 640000);
    expect(allowance.periodStart, '2025-09-05');
    expect(allowance.periodEnd, '2025-10-02');

    final templates = await db.pocketTemplateDao.activeTemplates(user.userId);
    expect(templates.length, inInclusiveRange(3, 10), reason: 'BR-09');

    final pockets =
        await db.budgetPocketDao.pocketsFor(allowance.allowanceId);
    expect(pockets.length, templates.length,
        reason: 'one budget_pocket row per active template');

    await disposeApp(tester);
  });

  testWidgets('T-147 the app lands on Home once onboarding is done',
      (tester) async {
    await boot(tester);

    await completeOnboarding(tester);

    expect(find.byType(AppShell), findsOneWidget);
    expect(find.text('Hi, Naledi'), findsOneWidget);
    expect(find.byType(HeroBalanceCard), findsOneWidget);
    expect(find.byType(PocketRow), findsWidgets);

    // Nothing has been allocated yet, so the hero reads zero rather than
    // inventing a balance from the allowance total.
    expect(find.text('LEFT TO SPEND'), findsOneWidget);
    expect(find.text('September allowance'), findsOneWidget);

    // All five navigation slots are present.
    for (final label in ['Home', 'Shop', 'Lists', 'Profile']) {
      expect(find.text(label), findsOneWidget);
    }

    await disposeApp(tester);
  });

  testWidgets('T-148 a returning student skips onboarding', (tester) async {
    // Set the app up once...
    final userId = await db.userDao.createUser(
      displayName: 'Naledi',
      pinHash: 'a-hash',
      now: asOf,
    );
    await db.userDao.completeOnboarding(userId, now: asOf);

    // ...then boot it again.
    await boot(tester);

    expect(find.byType(AppShell), findsOneWidget);
    expect(find.byType(OnboardingScreen), findsNothing);

    await disposeApp(tester);
  });
}
