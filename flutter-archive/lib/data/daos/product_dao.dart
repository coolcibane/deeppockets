import 'package:drift/drift.dart';

import '../../core/money.dart';
import '../../domain/models/enums.dart';
import '../../domain/rules/geo.dart';
import '../../domain/rules/pack_size_parser.dart';
import '../../domain/rules/product_search.dart';
import '../database.dart';
import '../tables/retail_tables.dart';

part 'product_dao.g.dart';

/// Reads for the shopping half.
///
/// The DAO runs the three search passes and hands plain domain objects back.
/// The scoring, merging and filtering all live in `domain/rules/` where they can
/// be tested without a database — this file is the part that has to know SQL.
@DriftAccessor(tables: [Products, ProductPrices, Retailers, PurchaseHistories])
class ProductDao extends DatabaseAccessor<DeepPocketsDatabase>
    with _$ProductDaoMixin {
  ProductDao(super.db);

  /// How many products the fuzzy pass will scan.
  ///
  /// Fuzzy is a fallback, and it reads names into memory. At catalogue scale
  /// that is a few hundred rows; the cap stops it becoming a table scan of a
  /// hundred thousand if the catalogue grows.
  static const int fuzzyCandidateLimit = 5000;

  /// Below this many full-text hits, the fuzzy pass is worth running.
  static const int fuzzyTriggerThreshold = 8;

  /// Exposed so a test can assert a well-answered query never pays for the
  /// fuzzy scan.
  int get fuzzyTriggerThresholdForTest => fuzzyTriggerThreshold;

  // ── Pass 1: full text ─────────────────────────────────────────────────────

  /// FTS5 on `product.search_text`.
  ///
  /// `bm25` is SQLite's relevance score and is *lower* for a better match, so
  /// it is mapped onto 0..1 the other way up before leaving this method.
  Future<List<SearchMatch>> fullTextMatches(String query, {int limit = 60}) async {
    final expression = ftsMatchExpression(query);
    if (expression.isEmpty) return const [];

    try {
      final rows = await customSelect(
        'SELECT p.product_id AS product_id, bm25(product_fts) AS rank '
        'FROM product_fts '
        'JOIN product p ON p.rowid = product_fts.rowid '
        'WHERE product_fts MATCH ? '
        'ORDER BY rank LIMIT ?',
        variables: [
          Variable.withString(expression),
          Variable.withInt(limit),
        ],
        readsFrom: {products},
      ).get();

      if (rows.isEmpty) return const [];

      // bm25 returns negative numbers, most relevant most negative. Normalise
      // against the best hit in this result set so the score is comparable with
      // the other passes rather than being an unbounded SQLite internal.
      final ranks = rows.map((r) => r.read<double>('rank')).toList();
      final best = ranks.reduce((a, b) => a < b ? a : b);

      return [
        for (var i = 0; i < rows.length; i++)
          SearchMatch(
            productId: rows[i].read<String>('product_id'),
            score: best == 0 ? 1 : (ranks[i] / best).clamp(0.0, 1.0),
            kind: MatchKind.fullText,
          ),
      ];
    } on Object {
      // A malformed MATCH expression is a bad query, not a broken app. The
      // fuzzy pass below will still find something.
      return const [];
    }
  }

  // ── Pass 2: fuzzy ─────────────────────────────────────────────────────────

  /// Trigram similarity over product text, for typos and half-words.
  ///
  /// Runs in Dart rather than SQL because SQLite has no trigram function
  /// without an extension, and shipping one would mean a custom build of the
  /// native library on both platforms.
  Future<List<SearchMatch>> fuzzyMatches(
    String query, {
    int limit = 40,
    int candidateLimit = fuzzyCandidateLimit,
  }) async {
    final rows = await customSelect(
      'SELECT product_id, search_text FROM product LIMIT ?',
      variables: [Variable.withInt(candidateLimit)],
      readsFrom: {products},
    ).get();

    final matches = <SearchMatch>[];
    for (final row in rows) {
      final score = fuzzyScore(query, row.read<String>('search_text'));
      if (score != null && score >= fuzzyResultFloor) {
        matches.add(SearchMatch(
          productId: row.read<String>('product_id'),
          score: score,
          kind: MatchKind.fuzzy,
        ));
      }
    }

    matches.sort((a, b) => b.score.compareTo(a.score));
    return matches.take(limit).toList(growable: false);
  }

  // ── Pass 3: category ──────────────────────────────────────────────────────

  /// Matches the query against category names, so `breakfast` or `cleaning`
  /// returns the aisle rather than nothing.
  Future<List<SearchMatch>> categoryMatches(String query, {int limit = 40}) async {
    final terms = expandQuery(query);
    if (terms.isEmpty) return const [];

    final categories = await customSelect(
      'SELECT DISTINCT category FROM product WHERE category IS NOT NULL',
      readsFrom: {products},
    ).get();

    final hits = <String, double>{};
    for (final row in categories) {
      final category = row.read<String>('category');
      var best = 0.0;
      for (final term in terms) {
        final similarity = bestTermSimilarity(term, category);
        if (similarity > best) best = similarity;
      }
      if (best >= 0.5) hits[category] = best;
    }
    if (hits.isEmpty) return const [];

    final rows = await customSelect(
      'SELECT product_id, category FROM product WHERE category IN '
      '(${List.filled(hits.length, '?').join(',')}) LIMIT ?',
      variables: [
        for (final category in hits.keys) Variable.withString(category),
        Variable.withInt(limit),
      ],
      readsFrom: {products},
    ).get();

    return [
      for (final row in rows)
        SearchMatch(
          productId: row.read<String>('product_id'),
          score: hits[row.read<String>('category')] ?? 0.5,
          kind: MatchKind.category,
        ),
    ];
  }

  /// All three passes, merged.
  ///
  /// Fuzzy only runs when full-text came back thin. It is a fallback, and
  /// running it on every query would cost a scan for no benefit on the queries
  /// that already worked.
  Future<List<SearchMatch>> search(String query, {int limit = 60}) async {
    final fullText = await fullTextMatches(query, limit: limit);
    final category = await categoryMatches(query);

    final fuzzy = fullText.length < fuzzyTriggerThreshold
        ? await fuzzyMatches(query)
        : const <SearchMatch>[];

    return mergeMatches([...fullText, ...fuzzy, ...category])
        .take(limit)
        .toList(growable: false);
  }

  // ── Offers ────────────────────────────────────────────────────────────────

  /// Every retailer's offer of the given products.
  ///
  /// One row per `product_price`, joined to the product and the retailer, in the
  /// shape the ranking and the result card both want.
  Future<List<ProductOffer>> offersFor(Iterable<String> productIds) async {
    final ids = productIds.toList(growable: false);
    if (ids.isEmpty) return const [];

    final rows = await customSelect(
      'SELECT pp.price_id, pp.product_id, pp.price, pp.unit_price, '
      '       pp.in_stock, pp.is_sponsored, pp.scraped_at, '
      '       p.name, p.brand, p.category, p.pack_size, p.pack_unit, '
      '       r.retailer_id, r.name AS retailer_name, r.retailer_type, '
      '       r.latitude, r.longitude '
      'FROM product_price pp '
      'JOIN product p ON p.product_id = pp.product_id '
      'JOIN retailer r ON r.retailer_id = pp.retailer_id '
      'WHERE pp.product_id IN (${List.filled(ids.length, '?').join(',')})',
      variables: [for (final id in ids) Variable.withString(id)],
      readsFrom: {productPrices, products, retailers},
    ).get();

    return rows.map(_toOffer).toList(growable: false);
  }

  /// Offers in one category, for finding a cheaper alternative to something the
  /// student is already looking at.
  Future<List<ProductOffer>> offersInCategory(String category,
      {int limit = 200}) async {
    final rows = await customSelect(
      'SELECT pp.price_id, pp.product_id, pp.price, pp.unit_price, '
      '       pp.in_stock, pp.is_sponsored, pp.scraped_at, '
      '       p.name, p.brand, p.category, p.pack_size, p.pack_unit, '
      '       r.retailer_id, r.name AS retailer_name, r.retailer_type, '
      '       r.latitude, r.longitude '
      'FROM product_price pp '
      'JOIN product p ON p.product_id = pp.product_id '
      'JOIN retailer r ON r.retailer_id = pp.retailer_id '
      'WHERE p.category = ? AND pp.in_stock = 1 '
      // FR-09: a sponsored row never leads, even here.
      'ORDER BY pp.is_sponsored ASC, pp.unit_price ASC '
      'LIMIT ?',
      variables: [Variable.withString(category), Variable.withInt(limit)],
      readsFrom: {productPrices, products, retailers},
    ).get();

    return rows.map(_toOffer).toList(growable: false);
  }

  /// What the student has bought before, for the modest history lift in ranking.
  Future<List<PurchaseHistoryRow>> purchaseHistory(String userId,
      {int limit = 200}) async {
    return (select(purchaseHistories)
          ..where((h) => h.userId.equals(userId))
          ..orderBy([(h) => OrderingTerm.desc(h.purchasedAt)])
          ..limit(limit))
        .get();
  }

  ProductOffer _toOffer(QueryRow row) {
    final packSizeValue = row.read<double?>('pack_size');
    final packUnitWire = row.read<String?>('pack_unit');

    final packSize = (packSizeValue == null || packUnitWire == null)
        ? null
        : PackSize(
            size: packSizeValue,
            unit: PackUnit.fromWire(packUnitWire),
            // The size came from the parser at ingest and was stored because it
            // parsed. Reading it back does not make it less certain.
            confidence: 0.95,
            matchedText: row.read<String>('name'),
          );

    final unitPriceRaw = row.read<int?>('unit_price');
    final unitPrice = (unitPriceRaw == null || packSize == null)
        ? null
        // Stored in ten-thousandths of a rand; Money holds cents.
        : UnitPrice(
            amount: Money((unitPriceRaw / 100).round()),
            unit: packSize.unit,
          );

    return ProductOffer(
      productId: row.read<String>('product_id'),
      priceId: row.read<String>('price_id'),
      name: row.read<String>('name'),
      brand: row.read<String?>('brand'),
      category: row.read<String?>('category'),
      packSize: packSize,
      price: Money(row.read<int>('price')),
      unitPrice: unitPrice,
      retailerId: row.read<String>('retailer_id'),
      retailerName: row.read<String>('retailer_name'),
      retailerType: RetailerType.fromWire(row.read<String>('retailer_type')),
      location: GeoPoint(
        row.read<double>('latitude'),
        row.read<double>('longitude'),
      ),
      inStock: row.read<int>('in_stock') == 1,
      isSponsored: row.read<int>('is_sponsored') == 1,
      scrapedAt: DateTime.parse(row.read<String>('scraped_at')),
    );
  }
}
