import 'dart:convert';

import 'package:drift/drift.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:uuid/uuid.dart';

import '../core/money.dart';
import '../domain/models/enums.dart';
import '../domain/rules/pack_size_parser.dart';
import '../domain/rules/product_identity.dart';
import 'database.dart';

/// Imports `assets/catalogue_seed.json` into the local database.
///
/// # What happens at ingest, and why
///
/// The seed file holds retailer *listings* — a shop, a product string, a price.
/// It deliberately does not hold pack sizes or unit prices. Those are derived
/// here (BR-07), which means:
///
/// * the parser is exercised on the awkward strings the catalogue exists to
///   provide, rather than on figures a generator already worked out;
/// * a fix to `parsePackSize` improves the catalogue on the next import without
///   the seed file being regenerated;
/// * an unparseable size stays unparseable. `pack_size` and `pack_unit` are left
///   null and `unit_price` with them, so the product is excluded from
///   unit-price ranking rather than ranked on a guess.
///
/// Listings that name the same physical item resolve to one `product_id` via
/// [canonicalProductKey]. That is what turns six shops' listings into one
/// product with six prices to compare.
class CatalogueLoader {
  CatalogueLoader(this._db);

  final DeepPocketsDatabase _db;
  static const _uuid = Uuid();

  static const String assetPath = 'assets/catalogue_seed.json';

  /// A fixed namespace, so ids are derived rather than drawn.
  ///
  /// `product_id` is a UUID v5 of the canonical product key and `price_id` a
  /// v5 of the product and retailer together. Both are therefore stable across
  /// imports, which is what makes a re-import replace the catalogue instead of
  /// doubling it — a v4 would mint new ids every time and `insertOrReplace`
  /// would have nothing to replace.
  static const String _namespace = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

  static String productIdFor(String canonicalKey) =>
      _uuid.v5(_namespace, 'product:$canonicalKey');

  static String priceIdFor(String productId, String retailerId) =>
      _uuid.v5(_namespace, 'price:$productId:$retailerId');

  /// Imports the bundled catalogue, unless one is already loaded.
  ///
  /// Called at boot. Cheap when there is nothing to do: it counts products
  /// first and returns without touching the asset if any exist.
  Future<CatalogueImportResult> loadIfEmpty() async {
    if (!await isEmpty()) {
      return const CatalogueImportResult.skipped();
    }
    final raw = await rootBundle.loadString(assetPath);
    return importFromJson(raw);
  }

  Future<bool> isEmpty() async {
    final row = await (_db.selectOnly(_db.products)
          ..addColumns([_db.products.productId.count()]))
        .getSingle();
    return (row.read(_db.products.productId.count()) ?? 0) == 0;
  }

  /// Imports a catalogue from its JSON text.
  ///
  /// Everything happens in one database transaction: a half-imported catalogue
  /// would rank products against prices that were never loaded.
  Future<CatalogueImportResult> importFromJson(String rawJson) async {
    final payload = jsonDecode(rawJson) as Map<String, dynamic>;
    final retailers = (payload['retailers'] as List).cast<Map<String, dynamic>>();
    final listings = (payload['listings'] as List).cast<Map<String, dynamic>>();

    // product_id per canonical key, so every listing of the same item joins the
    // same product row.
    final productIds = <String, String>{};
    var unparseableSizes = 0;
    var priceRows = 0;

    await _db.transaction(() async {
      await _db.batch((batch) {
        for (final retailer in retailers) {
          batch.insert(
            _db.retailers,
            RetailersCompanion.insert(
              retailerId: retailer['retailer_id'] as String,
              name: retailer['name'] as String,
              retailerType: RetailerType.fromWire(
                retailer['retailer_type'] as String,
              ),
              latitude: (retailer['latitude'] as num).toDouble(),
              longitude: (retailer['longitude'] as num).toDouble(),
            ),
            mode: InsertMode.insertOrReplace,
          );
        }
      });

      // First pass: one product row per distinct physical item.
      //
      // The canonical name is whichever listing is seen first. A retailer's own
      // word order is as good as any other, and the key is what identity rests
      // on, not the display string.
      final products = <String, _ProductDraft>{};
      for (final listing in listings) {
        final rawName = listing['raw_name'] as String;
        final key = canonicalProductKey(rawName);
        products.putIfAbsent(
          key,
          () => _ProductDraft(
            id: productIdFor(key),
            name: rawName,
            brand: listing['brand'] as String?,
            category: listing['category'] as String?,
          ),
        );
      }

      final now = DateTime.now().toIso8601String();
      await _db.batch((batch) {
        for (final entry in products.entries) {
          final draft = entry.value;
          productIds[entry.key] = draft.id;

          final size = parsePackSize(draft.name);
          if (size == null) unparseableSizes++;

          batch.insert(
            _db.products,
            ProductsCompanion.insert(
              productId: draft.id,
              name: draft.name,
              brand: Value(draft.brand),
              category: Value(draft.category),
              // Null where the size could not be parsed. The schema note is
              // explicit: such an item is excluded from unit-price ranking
              // rather than ranked on a guess.
              packSize: Value(size?.size),
              packUnit: Value(size?.unit),
              searchText: buildSearchText(
                name: draft.name,
                brand: draft.brand,
                category: draft.category,
              ),
              createdAt: now,
            ),
            mode: InsertMode.insertOrReplace,
          );
        }
      });

      // Second pass: one price row per listing, with the unit price derived.
      await _db.batch((batch) {
        for (final listing in listings) {
          final key = canonicalProductKey(listing['raw_name'] as String);
          final productId = productIds[key];
          if (productId == null) continue;

          final price = Money(listing['price_cents'] as int);
          final size = parsePackSize(listing['raw_name'] as String);

          batch.insert(
            _db.productPrices,
            ProductPricesCompanion.insert(
              priceId: priceIdFor(productId, listing['retailer_id'] as String),
              productId: productId,
              retailerId: listing['retailer_id'] as String,
              priceCents: price.cents,
              unitPriceTenThousandths: Value(
                size == null ? null : unitPriceInTenThousandths(price, size),
              ),
              inStock: Value(listing['in_stock'] as bool? ?? true),
              isSponsored: Value(listing['is_sponsored'] as bool? ?? false),
              scrapedAt: listing['scraped_at'] as String,
            ),
            // UNIQUE (product_id, retailer_id): a shop lists an item once, and
            // a re-import replaces the price rather than duplicating it.
            mode: InsertMode.insertOrReplace,
          );
          priceRows++;
        }
      });

      // Keep the full-text index in step with what was just written. FTS5 with
      // `content=product` is an external-content table, so it does not populate
      // itself.
      await _db.customStatement("INSERT INTO product_fts(product_fts) "
          "VALUES('rebuild')");
    });

    return CatalogueImportResult(
      retailers: retailers.length,
      products: productIds.length,
      prices: priceRows,
      unparseableSizes: unparseableSizes,
    );
  }
}

class _ProductDraft {
  final String id;
  final String name;
  final String? brand;
  final String? category;

  const _ProductDraft({
    required this.id,
    required this.name,
    this.brand,
    this.category,
  });
}

/// What an import did. Surfaced so a boot log can say whether the catalogue
/// arrived, and so a test can assert on the parse rate rather than guessing.
class CatalogueImportResult {
  final int retailers;
  final int products;
  final int prices;

  /// Products whose pack size could not be read. Not an error — these are the
  /// `Bunch`, `Each` and `Assorted` lines, plus airtime denominations. They are
  /// simply excluded from unit-price ranking.
  final int unparseableSizes;

  final bool wasSkipped;

  const CatalogueImportResult({
    required this.retailers,
    required this.products,
    required this.prices,
    required this.unparseableSizes,
  }) : wasSkipped = false;

  const CatalogueImportResult.skipped()
      : retailers = 0,
        products = 0,
        prices = 0,
        unparseableSizes = 0,
        wasSkipped = true;

  /// The share of products carrying a usable pack size.
  double get parseRate =>
      products == 0 ? 0 : (products - unparseableSizes) / products;

  @override
  String toString() => wasSkipped
      ? 'CatalogueImportResult(skipped, already loaded)'
      : 'CatalogueImportResult($products products, $prices prices, '
          '$retailers retailers, '
          '${(parseRate * 100).toStringAsFixed(1)}% with a pack size)';
}
