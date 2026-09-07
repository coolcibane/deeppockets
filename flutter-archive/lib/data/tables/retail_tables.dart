import 'package:drift/drift.dart';

import 'converters.dart';
import 'identity_tables.dart';

/// `retailer` — reference data. FR-06, FR-07, FR-16.
///
/// Marked [B] in the schema; cached locally so a price comparison survives a
/// dropped connection (NFR-03). Search and scraping are out of scope for this
/// session — the tables exist so the domain does not have to change when they
/// arrive.
@DataClassName('RetailerRow')
@TableIndex(name: 'idx_retailer_geo', columns: {#latitude, #longitude})
class Retailers extends Table {
  @override
  String get tableName => 'retailer';

  TextColumn get retailerId => text().named('retailer_id')();
  TextColumn get name => text().named('name')();
  TextColumn get retailerType =>
      text().named('retailer_type').map(retailerTypeConverter)();

  /// FR-16 radius filter.
  RealColumn get latitude => real().named('latitude')();
  RealColumn get longitude => real().named('longitude')();

  @override
  Set<Column> get primaryKey => {retailerId};

  @override
  List<String> get customConstraints => [
        "CHECK (retailer_type IN ('CHAIN','TUCKSHOP'))",
      ];
}

/// `product` — the item itself, independent of who sells it.
///
/// This split is what makes FR-06 possible: in revision 1 the same tin of beans
/// at two retailers was two unrelated rows.
///
/// `pack_size` and `pack_unit` are parsed from the product string at ingest.
/// Where parsing fails both are null and the item is excluded from unit-price
/// ranking rather than ranked on a guess.
@DataClassName('ProductRow')
@TableIndex(name: 'idx_product_category', columns: {#category})
class Products extends Table {
  @override
  String get tableName => 'product';

  TextColumn get productId => text().named('product_id')();
  TextColumn get name => text().named('name')();
  TextColumn get brand => text().named('brand').nullable()();
  TextColumn get category => text().named('category').nullable()();

  RealColumn get packSize => real().named('pack_size').nullable()();

  TextColumn get packUnit =>
      text().named('pack_unit').nullable().map(packUnitConverter)();

  /// FR-16 filter.
  TextColumn get colour => text().named('colour').nullable()();

  /// FR-16 filter.
  TextColumn get sizeLabel => text().named('size_label').nullable()();

  /// Lowercased name, brand and category concatenated. Backs the FTS index,
  /// which is created in raw SQL — drift has no annotation for `fts5`.
  TextColumn get searchText => text().named('search_text')();

  TextColumn get createdAt => text().named('created_at')();

  @override
  Set<Column> get primaryKey => {productId};

  @override
  List<String> get customConstraints => [
        'CHECK (pack_size > 0)',
        "CHECK (pack_unit IN ('KG','L','UNIT'))",
      ];
}

/// `product_price` — what one retailer charges for one product right now.
///
/// `unit_price` is derived at ingest (BR-07): price divided by pack size, in
/// rand per KG, per L or per UNIT. Null when the pack size could not be parsed.
///
/// Money mapping, per the note in `identity_tables.dart`: `price` is
/// `NUMERIC(10,2)` and stored as cents; `unit_price` is `NUMERIC(10,4)` and
/// stored as an integer of **ten-thousandths of a rand** — a price per kilogram
/// needs the extra two places or two products rank equal when they are not.
@DataClassName('ProductPriceRow')
@TableIndex(name: 'idx_price_retailer', columns: {#retailerId})
@TableIndex(name: 'idx_price_product', columns: {#productId, #unitPriceTenThousandths})
class ProductPrices extends Table {
  @override
  String get tableName => 'product_price';

  TextColumn get priceId => text().named('price_id')();
  TextColumn get productId => text()
      .named('product_id')
      .references(Products, #productId, onDelete: KeyAction.cascade)();
  TextColumn get retailerId => text()
      .named('retailer_id')
      .references(Retailers, #retailerId, onDelete: KeyAction.cascade)();

  IntColumn get priceCents => integer().named('price')();

  IntColumn get unitPriceTenThousandths =>
      integer().named('unit_price').nullable()();

  /// FR-16 filter.
  IntColumn get shippingCostCents =>
      integer().named('shipping_cost').withDefault(const Constant(0))();

  BoolColumn get inStock =>
      boolean().named('in_stock').withDefault(const Constant(true))();

  /// FR-09. Demoted in ranking.
  BoolColumn get isSponsored =>
      boolean().named('is_sponsored').withDefault(const Constant(false))();

  TextColumn get scrapedAt => text().named('scraped_at')();

  @override
  Set<Column> get primaryKey => {priceId};

  @override
  List<String> get customConstraints => [
        'UNIQUE (product_id, retailer_id)',
        'CHECK (price >= 0)',
      ];
}

/// `purchase_history` — [L+B]. FR-15. BR-08: the student may delete any row.
///
/// Deliberately denormalised. `price_paid` is a snapshot, not a join to
/// [ProductPrices] — otherwise past purchases would silently rewrite themselves
/// every time a price changed.
@DataClassName('PurchaseHistoryRow')
class PurchaseHistories extends Table {
  @override
  String get tableName => 'purchase_history';

  TextColumn get purchaseId => text().named('purchase_id')();
  TextColumn get userId =>
      text().named('user_id').references(AppUsers, #userId, onDelete: KeyAction.cascade)();
  TextColumn get productId => text()
      .named('product_id')
      .nullable()
      .references(Products, #productId, onDelete: KeyAction.setNull)();
  TextColumn get retailerId => text()
      .named('retailer_id')
      .nullable()
      .references(Retailers, #retailerId, onDelete: KeyAction.setNull)();

  /// Snapshot. Survives deletion of the product row.
  TextColumn get productName => text().named('product_name')();
  TextColumn get category => text().named('category').nullable()();
  IntColumn get pricePaidCents => integer().named('price_paid')();
  IntColumn get unitPricePaidTenThousandths =>
      integer().named('unit_price_paid').nullable()();
  TextColumn get purchasedAt => text().named('purchased_at')();

  @override
  Set<Column> get primaryKey => {purchaseId};
}
