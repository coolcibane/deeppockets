@Tags(['golden'])
library;

import 'dart:io';

import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/data/catalogue_loader.dart';
import 'package:deep_pockets/data/seed.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/main.dart';
import 'package:deep_pockets/providers/database_providers.dart';
import 'package:deep_pockets/providers/session_providers.dart';
import 'package:drift/native.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

/// Renders the app at handset size so the translation from the approved mockup
/// can be checked by eye, not just asserted.
///
/// Run with `flutter test test/goldens --update-goldens` to regenerate the
/// images in `test/goldens/`. Excluded from the default run — see
/// `dart_test.yaml` — because a golden is sensitive to the host's font
/// rendering and would fail on a different machine for reasons that have
/// nothing to do with the code.
void main() {
  late DeepPocketsDatabase db;
  final asOf = DateTime(2025, 9, 20, 9, 30);

  setUpAll(() async {
    // Without this the golden renders in the test framework's placeholder font
    // and every glyph is a black box.
    for (final weight in ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold']) {
      final loader = FontLoader('Inter');
      loader.addFont(
        File('assets/fonts/Inter-$weight.ttf')
            .readAsBytes()
            .then((bytes) => ByteData.view(Uint8List.fromList(bytes).buffer)),
      );
      await loader.load();
    }
  });

  setUp(() async {
    EditableText.debugDeterministicCursor = true;
    db = DeepPocketsDatabase(NativeDatabase.memory());
    await PocketCatalogueSeed.run(db);
    // The Shop screen needs the product catalogue to have anything to show.
    await CatalogueLoader(db).importFromJson(
      File(CatalogueLoader.assetPath).readAsStringSync(),
    );
    await _seedRealisticMonth(db, asOf);
  });

  tearDown(() async {
    EditableText.debugDeterministicCursor = false;
    await db.close();
  });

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
  }

  Future<void> dispose(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox.shrink());
    await tester.pump(const Duration(milliseconds: 1));
  }

  testWidgets('01 Home', (tester) async {
    await boot(tester);
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('01_home.png'),
    );
    await dispose(tester);
  });

  testWidgets('02 Pocket detail', (tester) async {
    await boot(tester);
    await tester.tap(find.text('Data & airtime'));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('02_pocket_detail.png'),
    );
    await dispose(tester);
  });

  testWidgets('03 Allocate', (tester) async {
    await boot(tester);
    await tester.tap(find.text('Adjust split'));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('03_allocate.png'),
    );
    await dispose(tester);
  });

  testWidgets('04 Log a spend', (tester) async {
    await boot(tester);
    await tester.tap(find.bySemanticsLabel('Log a spend'));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('04_log_spend.png'),
    );
    await dispose(tester);
  });

  testWidgets('05 Shop', (tester) async {
    await boot(tester);
    await tester.tap(find.text('Shop'));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('05_shop.png'),
    );

    // And with a search run against the real catalogue.
    await tester.enterText(find.byType(TextField).first, 'rice');
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('11_shop_results.png'),
    );
    await dispose(tester);
  });

  testWidgets('06 Profile', (tester) async {
    await boot(tester);
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('06_profile.png'),
    );
    await dispose(tester);
  });

  testWidgets('07 Manage pockets', (tester) async {
    await boot(tester);
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Manage'));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('07_manage_pockets.png'),
    );
    await dispose(tester);
  });

  testWidgets('08 Manage pockets, selecting', (tester) async {
    await boot(tester);
    await tester.tap(find.text('Profile'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Manage'));
    await tester.pumpAndSettle();
    await tester.longPress(find.text('Groceries'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Transport'));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('08_manage_pockets_selected.png'),
    );
    await dispose(tester);
  });

  testWidgets('09 Onboarding, the number pad', (tester) async {
    // A fresh database, so the app opens at onboarding rather than Home.
    final fresh = DeepPocketsDatabase(NativeDatabase.memory());
    await PocketCatalogueSeed.run(fresh);

    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1.0;
    addTearDown(tester.view.reset);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          databaseProvider.overrideWithValue(fresh),
          nowProvider.overrideWithValue(() => asOf),
        ],
        child: const DeepPocketsApp(),
      ),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField).first, 'Naledi');
    await tester.pumpAndSettle();
    for (final digit in ['1', '2', '3']) {
      await tester.tap(find.text(digit));
      await tester.pumpAndSettle();
    }
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('09_onboarding_pin.png'),
    );

    await tester.tap(find.text('4'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Continue'));
    await tester.pumpAndSettle();
    for (final key in ['6', '4', '00']) {
      await tester.tap(find.text(key));
      await tester.pumpAndSettle();
    }
    await expectLater(
      find.byType(DeepPocketsApp),
      matchesGoldenFile('10_onboarding_amount.png'),
    );

    await dispose(tester);
    await fresh.close();
  });
}

/// The month from the approved mockup, so the render can be held up against it.
Future<void> _seedRealisticMonth(DeepPocketsDatabase db, DateTime asOf) async {
  final userId = await db.userDao.createUser(
    displayName: 'Naledi Khumalo',
    pinHash: 'a-hash',
    now: asOf,
  );
  await db.userDao.completeOnboarding(userId, now: asOf);

  final allowanceId = await db.allowanceDao.createAllowance(
    userId: userId,
    total: Money.rands(6400),
    asOf: asOf,
  );

  const pockets = [
    ('Rent & res', true, 0, 2800, 2800),
    ('Groceries', true, 1, 1400, 880),
    ('Transport', true, 2, 600, 465),
    ('Data & airtime', true, 3, 350, 330),
    ('Printing & books', false, 4, 450, 150),
    ('Toiletries', false, 5, 300, 208),
    ('Takeaways & fun', false, 6, 500, 327),
  ];

  for (var i = 0; i < pockets.length; i++) {
    final (name, essential, colour, _, _) = pockets[i];
    await db.pocketTemplateDao.createTemplate(
      userId: userId,
      name: name,
      isEssential: essential,
      colourIndex: colour,
      displayOrder: i,
      now: asOf,
    );
  }

  await db.budgetPocketDao.instantiatePeriod(
    allowanceId: allowanceId,
    userId: userId,
    now: asOf,
  );

  final rows = await db.budgetPocketDao.pocketsFor(allowanceId);
  await db.budgetPocketDao.saveAllocations({
    for (final row in rows)
      row.pocketId!: Money.rands(
        pockets.firstWhere((p) => p.$1 == row.name).$4,
      ),
  }, now: asOf);

  for (final row in rows) {
    final spent = pockets.firstWhere((p) => p.$1 == row.name).$5;
    if (spent == 0) continue;
    await db.transactionDao.recordSpend(
      userId: userId,
      pocketId: row.pocketId!,
      amount: Money.rands(spent),
      description: 'Earlier this month',
      occurredAt: asOf.subtract(const Duration(days: 3)),
      entryMethod: EntryMethod.manual,
      now: asOf,
    );
  }
}
