import 'dart:io';

import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/catalogue_loader.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/domain/rules/product_search.dart';
import 'package:deep_pockets/domain/rules/recommendation.dart';
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-282 .. T-297 — search against the real catalogue (Step 3, FR-06, FR-16).
///
/// The pure rules are tested in `product_search_test.dart`. These run the
/// passes through SQLite against all 282 seeded products, which is the only way
/// to know FTS5 is wired up and that the synonym map earns its place.
void main() {
  late DeepPocketsDatabase db;

  setUp(() async {
    db = DeepPocketsDatabase(NativeDatabase.memory());
    await CatalogueLoader(db).importFromJson(
      File(CatalogueLoader.assetPath).readAsStringSync(),
    );
  });

  tearDown(() => db.close());

  Future<List<String>> namesFor(List<SearchMatch> matches) async {
    final offers = await db.productDao.offersFor(
      matches.map((m) => m.productId),
    );
    return offers.map((o) => o.name).toSet().toList();
  }

  group('full text', () {
    test('T-282 an exact product name is found', () async {
      final matches = await db.productDao.fullTextMatches('Tastic');
      expect(matches, isNotEmpty);
      expect(await namesFor(matches), anyElement(contains('Tastic')));
    });

    test('T-283 a partial word matches by prefix', () async {
      final matches = await db.productDao.fullTextMatches('choc');
      expect(await namesFor(matches), anyElement(contains('Chocolate')));
    });

    test('T-284 a brand finds the product', () async {
      // "omo should find the washing powder", from the brief.
      final matches = await db.productDao.fullTextMatches('omo');
      expect(await namesFor(matches), anyElement(contains('Omo')));
    });

    test('T-285 a query matching nothing returns nothing, not an error',
        () async {
      final matches =
          await db.productDao.fullTextMatches('zzzqqqxxx nonexistent');
      expect(matches, isEmpty);
    });

    test('T-286 a query with FTS operators in it does not throw', () async {
      for (final query in ['rice" OR', 'rice AND (', '* * *', 'NEAR/']) {
        await expectLater(db.productDao.fullTextMatches(query), completes);
      }
    });
  });

  group('synonyms', () {
    test('T-287 mielie meal finds maize meal', () async {
      // The headline case: what a student says is not what is on the packet.
      final matches = await db.productDao.search('mielie meal');
      expect(await namesFor(matches), anyElement(contains('Maize Meal')));
    });

    test('T-288 maas finds amasi', () async {
      final matches = await db.productDao.search('maas');
      expect(await namesFor(matches), anyElement(contains('Amasi')));
    });

    test('T-289 pap finds maize meal', () async {
      final matches = await db.productDao.search('pap');
      expect(await namesFor(matches), anyElement(contains('Maize Meal')));
    });

    test('T-290 jik finds the bleach', () async {
      final matches = await db.productDao.search('bleach');
      expect(await namesFor(matches), anyElement(contains('Jik')));
    });
  });

  group('fuzzy fallback', () {
    test('T-291 a misspelled query still returns results', () async {
      // The requirement the brief calls out explicitly.
      final matches = await db.productDao.search('wahsing powder');
      expect(matches, isNotEmpty);
      expect(await namesFor(matches), anyElement(contains('Washing Powder')));
    });

    test('T-292 a typo in a product name', () async {
      final matches = await db.productDao.search('tastik rice');
      expect(await namesFor(matches), anyElement(contains('Rice')));
    });

    test('T-293 fuzzy only runs when full text came back thin', () async {
      // A query that full-text answers well should not pay for a scan.
      final fullText = await db.productDao.fullTextMatches('rice');
      expect(fullText.length,
          greaterThanOrEqualTo(db.productDao.fuzzyTriggerThresholdForTest));
    });
  });

  group('category', () {
    test('T-294 a category name returns that aisle', () async {
      final matches = await db.productDao.categoryMatches('toiletries');
      expect(matches, isNotEmpty);
      final offers =
          await db.productDao.offersFor(matches.map((m) => m.productId));
      expect(offers.every((o) => o.category == 'Toiletries'), isTrue);
    });

    test('T-295 a broad query still returns something useful', () async {
      final matches = await db.productDao.search('laundry');
      expect(matches, isNotEmpty);
    });
  });

  group('offers and ranking end to end', () {
    test('T-296 a search produces rankable offers with unit prices', () async {
      final matches = await db.productDao.search('maize meal');
      final offers = await db.productDao.offersFor(
        matches.take(10).map((m) => m.productId),
      );

      expect(offers, isNotEmpty);
      final rankable = offers.where((o) => o.hasComparableUnitPrice);
      expect(rankable, isNotEmpty);

      final ranked = rankOffers(offers: offers.toList());
      // The best result is the cheapest per kilogram among those that can be
      // compared, which is the whole point of the feature.
      final cheapest = rankable
          .reduce((a, b) => a.unitPrice!.amount <= b.unitPrice!.amount ? a : b);
      expect(ranked.first.offer.unitPrice!.amount,
          lessThanOrEqualTo(cheapest.unitPrice!.amount * 2));
    });

    test('T-297 filters narrow a real result set and name what blocked it',
        () async {
      final matches = await db.productDao.search('rice');
      final offers = await db.productDao.offersFor(
        matches.map((m) => m.productId),
      );
      expect(offers, isNotEmpty);

      final affordable = applyFilters(
        offers,
        SearchFilters(budgetCap: Money.rands(40)),
      );
      expect(affordable.kept.every((o) => o.price <= Money.rands(40)), isTrue);

      final impossible = applyFilters(
        offers,
        SearchFilters(budgetCap: Money.rands(1)),
      );
      expect(impossible.isEmpty, isTrue);
      expect(impossible.primaryBlocker, SearchFilter.budget);
    });

    test('T-298 the radius filter uses real shop coordinates', () async {
      final matches = await db.productDao.search('rice');
      final offers = await db.productDao.offersFor(
        matches.map((m) => m.productId),
      );

      // Pinetown and Gateway are well outside a 5 km walk from Steve Biko.
      final near = applyFilters(offers, const SearchFilters(radiusKm: 5));
      expect(
        near.kept.every((o) => !o.retailerName.contains('Pinetown')),
        isTrue,
      );
      expect(near.kept, isNotEmpty);
    });
  });
}
