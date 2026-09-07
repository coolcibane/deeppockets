import 'dart:io';

import 'package:deep_pockets/data/catalogue_loader.dart';
import 'package:deep_pockets/data/database.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/domain/rules/product_identity.dart';
import 'package:drift/drift.dart' show Variable;
import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-197 .. T-210 — the seed catalogue and its import (Session 2, Step 1).
///
/// These run against the real `assets/catalogue_seed.json`, not a fixture. The
/// catalogue is the thing search and ranking are built on, so its shape is
/// worth asserting: a seed that quietly loses the retailer spread, or that
/// resolves two spellings of one item into two products, produces a comparison
/// feature that looks like it works and does not.
void main() {
  late DeepPocketsDatabase db;
  late String seedJson;

  setUpAll(() {
    seedJson = File(CatalogueLoader.assetPath).readAsStringSync();
  });

  setUp(() => db = DeepPocketsDatabase(NativeDatabase.memory()));
  tearDown(() => db.close());

  Future<CatalogueImportResult> import() =>
      CatalogueLoader(db).importFromJson(seedJson);

  test('T-197 the catalogue imports six retailers', () async {
    final result = await import();

    expect(result.retailers, 6);
    final rows = await db.select(db.retailers).get();
    expect(rows, hasLength(6));
    // A campus tuckshop and five chains — the schema's two retailer types.
    expect(
      rows.where((r) => r.retailerType == RetailerType.tuckshop),
      hasLength(1),
    );
  });

  test('T-198 at least 250 distinct products', () async {
    final result = await import();

    expect(result.products, greaterThanOrEqualTo(250),
        reason: 'the brief asks for at least 250 distinct products');
    final rows = await db.select(db.products).get();
    expect(rows, hasLength(result.products));
  });

  test('T-199 every product is carried by three to six retailers', () async {
    await import();

    final rows = await db.customSelect(
      'SELECT product_id, COUNT(*) AS n FROM product_price '
      'GROUP BY product_id',
    ).get();

    expect(rows, isNotEmpty);
    for (final row in rows) {
      final count = row.read<int>('n');
      expect(count, inInclusiveRange(3, 6),
          reason: 'a catalogue where everything exists everywhere makes the '
              'comparison feature look trivial');
    }
  });

  test('T-200 the same item under two spellings is one product', () async {
    await import();

    // The exact case from the brief.
    const spellingA = 'White Star Super Maize Meal 5kg';
    const spellingB = 'White Star Maize Meal Super 5 kg';
    expect(canonicalProductKey(spellingA), canonicalProductKey(spellingB));

    // And it holds in the database: one product row, several prices.
    final maizeMeal = await db.customSelect(
      "SELECT p.product_id, COUNT(pp.price_id) AS n FROM product p "
      "JOIN product_price pp ON pp.product_id = p.product_id "
      "WHERE p.search_text LIKE '%white star%' AND p.name LIKE '%5%' "
      "GROUP BY p.product_id",
    ).get();

    // The 5 kg bag exists once, not twice.
    expect(maizeMeal.where((r) => r.read<int>('n') >= 3), isNotEmpty);
  });

  test('T-201 prices vary between retailers by 5% to 25%', () async {
    await import();

    final rows = await db.customSelect(
      'SELECT product_id, MIN(price) AS lo, MAX(price) AS hi '
      'FROM product_price GROUP BY product_id HAVING COUNT(*) > 1',
    ).get();

    expect(rows, isNotEmpty);
    for (final row in rows) {
      final lo = row.read<int>('lo');
      final hi = row.read<int>('hi');
      final spread = hi / lo;
      // Rounding to retail price points moves the ratio a little, hence the
      // tolerance either side.
      expect(spread, inInclusiveRange(1.02, 1.30),
          reason: 'product ${row.read<String>('product_id')} spread $spread');
    }
  });

  test('T-202 roughly 8% sponsored and 10% out of stock', () async {
    await import();

    final row = await db.customSelect(
      'SELECT COUNT(*) AS total, '
      '       SUM(is_sponsored) AS sponsored, '
      '       SUM(CASE WHEN in_stock = 0 THEN 1 ELSE 0 END) AS oos '
      'FROM product_price',
    ).getSingle();

    final total = row.read<int>('total');
    expect(row.read<int>('sponsored') / total, closeTo(0.08, 0.03));
    expect(row.read<int>('oos') / total, closeTo(0.10, 0.03));
  });

  test('T-203 pack sizes are derived at ingest, not shipped in the seed',
      () async {
    // BR-07. The seed carries strings; the sizes come from the parser.
    expect(seedJson.contains('"pack_size"'), isFalse);
    expect(seedJson.contains('"unit_price"'), isFalse);

    await import();
    final withSize = await db.customSelect(
      'SELECT COUNT(*) AS n FROM product WHERE pack_size IS NOT NULL',
    ).getSingle();
    expect(withSize.read<int>('n'), greaterThan(200));
  });

  test('T-204 the parser handles most of the real catalogue', () async {
    final result = await import();

    // Not 100%, and it should not be: fresh produce and airtime have no
    // meaningful pack size.
    expect(result.parseRate, greaterThan(0.90));
    expect(result.unparseableSizes, greaterThan(0),
        reason: 'a catalogue with no unparseable sizes would not be testing '
            'the null path the brief asks for');
  });

  test('T-205 the unparseable products are the ones that should be', () async {
    await import();

    final rows = await db.customSelect(
      'SELECT name FROM product WHERE pack_size IS NULL ORDER BY name',
    ).get();
    final names = rows.map((r) => r.read<String>('name')).toList();

    expect(names, isNotEmpty);
    for (final name in names) {
      final isExpected = name.contains('Bunch') ||
          name.contains('Each') ||
          name.contains('Assorted') ||
          name.contains('Airtime Voucher') ||
          name.contains('Data Bundle');
      expect(isExpected, isTrue,
          reason: '"$name" has no pack size and is not one of the shapes that '
              'should be unparseable — the parser has a gap');
    }
  });

  test('T-206 a product with no pack size has no unit price either', () async {
    await import();

    final row = await db.customSelect(
      'SELECT COUNT(*) AS n FROM product_price pp '
      'JOIN product p ON p.product_id = pp.product_id '
      'WHERE p.pack_size IS NULL AND pp.unit_price IS NOT NULL',
    ).getSingle();

    expect(row.read<int>('n'), 0,
        reason: 'no size, no unit price — ranking on a guess is worse than '
            'not ranking');
  });

  test('T-207 unit prices are stored at four decimal places', () async {
    await import();

    final row = await db.customSelect(
      'SELECT pp.price, pp.unit_price, p.pack_size FROM product_price pp '
      'JOIN product p ON p.product_id = pp.product_id '
      'WHERE p.pack_size IS NOT NULL LIMIT 1',
    ).getSingle();

    final price = row.read<int>('price');
    final packSize = row.read<double>('pack_size');
    final stored = row.read<int>('unit_price');

    // Ten-thousandths of a rand, per the mapping note in identity_tables.dart.
    expect(stored, (price * 100 / packSize).round());
  });

  test('T-208 the full-text index is populated', () async {
    await import();

    final row = await db.customSelect(
      "SELECT COUNT(*) AS n FROM product_fts WHERE product_fts MATCH 'maize'",
    ).getSingle();

    expect(row.read<int>('n'), greaterThan(0),
        reason: 'FTS5 with content=product does not populate itself');
  });

  test('T-209 importing twice does not duplicate the catalogue', () async {
    final first = await import();
    final second = await import();

    expect(second.products, first.products);
    final products = await db.select(db.products).get();
    final prices = await db.select(db.productPrices).get();
    expect(products, hasLength(first.products));
    expect(prices, hasLength(first.prices));
  });

  test('T-210 loadIfEmpty skips a catalogue that is already there', () async {
    await import();
    final result = await CatalogueLoader(db).loadIfEmpty();

    expect(result.wasSkipped, isTrue);
  });

  test('T-211 the awkward strings survive the round trip', () async {
    await import();

    // Each shape the brief calls out, read back from the database.
    Future<void> expectStored(String like, double size, PackUnit unit) async {
      // Bound, not interpolated: "18's" would close the SQL string literal.
      final rows = await db.customSelect(
        'SELECT name, pack_size, pack_unit FROM product '
        'WHERE name LIKE ? LIMIT 1',
        variables: [Variable.withString(like)],
      ).get();
      expect(rows, isNotEmpty, reason: 'no product matching $like');
      expect(rows.first.read<double?>('pack_size'), closeTo(size, 1e-9),
          reason: rows.first.read<String>('name'));
      expect(rows.first.read<String?>('pack_unit'), unit.wire);
    }

    await expectStored('%6 x 330ml%', 1.98, PackUnit.litre); // multipack
    await expectStored('%18\'s%', 18, PackUnit.unit); // count pack
    await expectStored('%1,5L%', 1.5, PackUnit.litre); // comma decimal
    await expectStored('%Bulk 10kg%', 10, PackUnit.kg); // marketing prefix
    await expectStored('%2in1%3kg%', 3, PackUnit.kg); // two numbers
  });
}
