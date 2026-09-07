import 'dart:io';

import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/catalogue_loader.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/data/seed.dart';
import 'package:deep_pockets/main.dart';
import 'package:deep_pockets/providers/database_providers.dart';
import 'package:deep_pockets/providers/session_providers.dart';
import 'package:deep_pockets/domain/rules/product_search.dart';
import 'package:deep_pockets/providers/shop_controller.dart';
import 'package:deep_pockets/screens/shop_screen.dart';
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-377 .. T-388 — the Shop screen against the real catalogue (Step 7).
///
/// The pipeline is search, filter, rank, explain, and every stage but the first
/// is a pure function already tested on its own. These prove the screen is
/// wired to them rather than to a hardcoded list, and that the two things the
/// brief insists on actually reach the student: unit price as the headline, and
/// a reason on every card.
void main() {
  late DeepPocketsDatabase db;
  final asOf = DateTime(2025, 9, 20, 9, 30);

  setUp(() async {
    EditableText.debugDeterministicCursor = true;
    db = DeepPocketsDatabase(NativeDatabase.memory());
    await PocketCatalogueSeed.run(db);
    await CatalogueLoader(db).importFromJson(
      File(CatalogueLoader.assetPath).readAsStringSync(),
    );

    final userId = await db.userDao.createUser(
      displayName: 'Naledi',
      pinHash: 'a-hash',
      now: asOf,
    );
    await db.userDao.completeOnboarding(userId, now: asOf);
  });

  tearDown(() async {
    EditableText.debugDeterministicCursor = false;
    await db.close();
  });

  ProviderContainer container() {
    final c = ProviderContainer(
      overrides: [
        databaseProvider.overrideWithValue(db),
        nowProvider.overrideWithValue(() => asOf),
      ],
    );
    addTearDown(c.dispose);
    return c;
  }

  Future<void> boot(WidgetTester tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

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
    await tester.tap(find.text('Shop'));
    await tester.pumpAndSettle();
  }

  Future<void> disposeApp(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump(const Duration(milliseconds: 1));
  }

  group('the pipeline', () {
    test('T-377 an empty query returns nothing rather than everything',
        () async {
      final results = await container().read(shopResultsProvider.future);
      expect(results.isEmpty, isTrue);
      expect(results.matchedBeforeFilters, 0);
    });

    test('T-378 a search returns ranked offers with reasons', () async {
      final c = container();
      c.read(shopControllerProvider.notifier).setText('rice');
      final results = await c.read(shopResultsProvider.future);

      expect(results.results, isNotEmpty);
      for (final result in results.results) {
        expect(result.reason, isNotEmpty);
        // Every sentence is a sentence.
        expect(result.reason.endsWith('.'), isTrue, reason: result.reason);
      }
    });

    test('T-379 results are ordered by the ranking, cheapest per unit first',
        () async {
      final c = container();
      c.read(shopControllerProvider.notifier).setText('maize meal');
      final results = await c.read(shopResultsProvider.future);

      expect(results.results.length, greaterThan(1));
      final scores = results.results.map((r) => r.ranked.score).toList();
      for (var i = 1; i < scores.length; i++) {
        expect(scores[i], lessThanOrEqualTo(scores[i - 1]));
      }
    });

    test('T-380 a budget cap narrows the field and records what it removed',
        () async {
      final c = container();
      c.read(shopControllerProvider.notifier)
        ..setText('rice')
        ..setBudgetCap(Money.rands(40));
      final results = await c.read(shopResultsProvider.future);

      for (final result in results.results) {
        expect(result.offer.price <= Money.rands(40), isTrue);
      }
      expect(
        results.matchedBeforeFilters,
        greaterThan(results.results.length),
      );
    });

    test('T-381 an impossible filter names what blocked it', () async {
      final c = container();
      c.read(shopControllerProvider.notifier)
        ..setText('rice')
        ..setBudgetCap(Money.rands(1));
      final results = await c.read(shopResultsProvider.future);

      expect(results.isEmpty, isTrue);
      // Not "no results" — the screen can say what to loosen.
      expect(results.nothingMatched, isFalse);
      expect(results.blockingFilter, SearchFilter.budget);
    });

    test('T-382 a query matching nothing is told apart from a filtered-out one',
        () async {
      final c = container();
      c.read(shopControllerProvider.notifier).setText('zzzqqq nonexistent');
      final results = await c.read(shopResultsProvider.future);

      expect(results.isEmpty, isTrue);
      expect(results.nothingMatched, isTrue);
      expect(results.blockingFilter, isNull);
    });

    test('T-383 the synonym map reaches the screen', () async {
      final c = container();
      c.read(shopControllerProvider.notifier).setText('mielie meal');
      final results = await c.read(shopResultsProvider.future);

      expect(results.results, isNotEmpty);
      expect(
        results.results.any((r) => r.offer.name.contains('Maize Meal')),
        isTrue,
      );
    });

    test('T-384 a misspelling still finds the product', () async {
      final c = container();
      c.read(shopControllerProvider.notifier).setText('wahsing powder');
      final results = await c.read(shopResultsProvider.future);

      expect(results.results, isNotEmpty);
    });

    test('T-385 sponsored offers never lead', () async {
      final c = container();
      c.read(shopControllerProvider.notifier).setText('rice');
      final results = await c.read(shopResultsProvider.future);

      // FR-09. A sponsored listing may appear, but a demoted score cannot put
      // it above an equivalent honest one.
      final leader = results.results.first;
      if (leader.ranked.isSponsored) {
        final rivals = results.results.skip(1).where(
              (r) =>
                  !r.ranked.isSponsored &&
                  r.offer.hasComparableUnitPrice &&
                  leader.offer.hasComparableUnitPrice,
            );
        for (final rival in rivals) {
          expect(
            leader.offer.unitPrice!.amount < rival.offer.unitPrice!.amount,
            isTrue,
            reason: 'a sponsored leader must be genuinely cheaper per unit',
          );
        }
      }
    });
  });

  group('the screen', () {
    testWidgets('T-386 opens asking what you are buying', (tester) async {
      await boot(tester);

      expect(find.text('What are you buying?'), findsOneWidget);
      expect(find.byType(ShopResultCard), findsNothing);

      await disposeApp(tester);
    });

    testWidgets('T-387 a search shows cards led by the unit price',
        (tester) async {
      await boot(tester);

      await tester.enterText(find.byType(TextField).first, 'rice');
      await tester.pumpAndSettle();

      expect(find.byType(ShopResultCard), findsWidgets);
      // The headline is rand per kilogram, not the shelf price.
      expect(find.textContaining('per kg'), findsWidgets);
      expect(find.textContaining('sorted by price per unit'), findsOneWidget);

      await disposeApp(tester);
    });

    testWidgets('T-388 an over-tight filter names itself on screen',
        (tester) async {
      await boot(tester);

      await tester.enterText(find.byType(TextField).first, 'rice');
      await tester.pumpAndSettle();

      ProviderScope.containerOf(
        tester.element(find.byType(ShopScreen)),
      ).read(shopControllerProvider.notifier).setBudgetCap(Money.rands(1));
      await tester.pumpAndSettle();

      expect(find.text('Your filters ruled everything out'), findsOneWidget);
      // The actionable half: which filter, and what to do about it.
      expect(find.textContaining('budget cap'), findsOneWidget);
      expect(find.text('Clear filters'), findsOneWidget);

      await disposeApp(tester);
    });
  });
}
