/// Finding a product a student half-remembers the name of.
///
/// Three passes, merged: full-text for the exact case, fuzzy for typos and
/// half-words, and category for a query too broad to name a product. There are
/// no vector embeddings here — they were scoped out and the `embedding` column
/// was dropped in revision 2 of the schema. "Hybrid" means these three, not a
/// model.
///
/// Everything in this file is pure. The database supplies candidates; the
/// scoring, the synonyms, the fuzzy matching and the filters are all testable
/// without one.
library;

import '../../core/money.dart';
import '../models/enums.dart';
import 'geo.dart';
import 'pack_size_parser.dart';

/// Which pass found a product. Kept on the result so a low-confidence fuzzy hit
/// can be told apart from an exact one when ranking.
enum MatchKind {
  /// FTS5 on `search_text`. Exact, fast, and right most of the time.
  fullText,

  /// Trigram similarity. Catches typos and partial words.
  fuzzy,

  /// The query named a category rather than a product.
  category,
}

/// One product matched by one pass.
class SearchMatch {
  final String productId;

  /// 0 to 1. Comparable across passes: a weak full-text hit and a strong fuzzy
  /// one should sort sensibly against each other.
  final double score;

  final MatchKind kind;

  const SearchMatch({
    required this.productId,
    required this.score,
    required this.kind,
  });

  @override
  String toString() =>
      'SearchMatch($productId, ${score.toStringAsFixed(2)}, ${kind.name})';
}

/// South African terms a plain index will miss.
///
/// A student types what they say. `mielie meal` is what is on the shelf at home
/// and `maize meal` is what is on the packet, and an index built from packets
/// will never match the first. Every entry here is a term where the everyday
/// word and the catalogue word genuinely differ — the map is not a general
/// thesaurus, because a wrong entry costs a wrong result.
///
/// Deliberately not used for product identity: merging two products because
/// their names are synonyms would corrupt the catalogue, where a missed search
/// result only costs a scroll. See `product_identity.dart`.
const Map<String, List<String>> searchSynonyms = {
  'mielie': ['maize', 'mealie'],
  'mielies': ['maize', 'mealie'],
  'mealie': ['maize', 'mielie'],
  'maize': ['mielie', 'mealie'],
  'pap': ['maize', 'meal', 'mielie'],
  'samp': ['stampmielies', 'stamp'],
  'stampmielies': ['samp'],
  'amasi': ['maas', 'sour', 'cultured'],
  'maas': ['amasi', 'cultured'],
  'polony': ['viennas', 'russians', 'cold', 'meat'],
  'boerewors': ['wors', 'sausage'],
  'wors': ['boerewors', 'sausage'],
  'vetkoek': ['fat', 'cake', 'amagwinya', 'flour'],
  'amagwinya': ['vetkoek', 'flour'],
  'rooibos': ['red', 'bush', 'tea'],
  'bunny': ['chow', 'bread', 'curry'],
  'chow': ['bunny', 'bread'],
  'jik': ['bleach'],
  'bleach': ['jik'],
  'washing': ['laundry', 'powder'],
  'paraffin': ['fuel'],
  'braai': ['grill', 'barbecue'],
  'juice': ['squash', 'cordial'],
  'squash': ['juice', 'cordial'],
  'nappies': ['diapers'],
  'airtime': ['voucher', 'recharge'],
  'data': ['bundle', 'gigabyte'],
};

/// Query words that carry no meaning for matching.
const Set<String> _stopWords = {
  'a', 'an', 'and', 'the', 'of', 'for', 'with', 'in', 'on', 'to',
  'under', 'below', 'cheap', 'cheapest', 'best', 'buy', 'me', 'my',
};

/// Splits a query into the terms worth matching on.
List<String> tokenise(String query) {
  return query
      .toLowerCase()
      .replaceAll(RegExp(r'[^a-z0-9\s]'), ' ')
      .split(RegExp(r'\s+'))
      .where((token) => token.isNotEmpty && !_stopWords.contains(token))
      .toList(growable: false);
}

/// The query plus everything it might also mean.
///
/// `mielie meal` becomes `{mielie, meal, maize, mealie}`, so the FTS pass finds
/// the packet that says maize.
Set<String> expandQuery(String query) {
  final tokens = tokenise(query);
  final expanded = <String>{...tokens};
  for (final token in tokens) {
    final synonyms = searchSynonyms[token];
    if (synonyms != null) expanded.addAll(synonyms);
  }
  return expanded;
}

/// The FTS5 MATCH expression for a query.
///
/// Terms are OR-ed rather than AND-ed: a student typing three words should get
/// the products matching two of them rather than nothing. Ranking sorts out
/// which is best. Each term is prefix-matched, so `choc` finds `chocolate`.
String ftsMatchExpression(String query) {
  final terms = expandQuery(query);
  if (terms.isEmpty) return '';
  // FTS5 treats several characters as operators; a bare term is quoted so a
  // query like `omo 2in1` cannot become a syntax error.
  return terms.map((t) => '"${t.replaceAll('"', '')}"*').join(' OR ');
}

// ── Fuzzy matching ──────────────────────────────────────────────────────────

/// The set of three-character sequences in a string.
///
/// Trigrams are what make `omo` match `Omo 2in1 Auto Washing Powder` and
/// `wahsing` match `washing`: two strings that share most of their trigrams are
/// nearly the same string, whatever order the letters went wrong in.
Set<String> trigrams(String input) {
  final padded = '  ${input.toLowerCase().replaceAll(RegExp(r'\s+'), ' ')} ';
  final result = <String>{};
  for (var i = 0; i + 3 <= padded.length; i++) {
    result.add(padded.substring(i, i + 3));
  }
  return result;
}

/// How alike two strings are, 0 to 1, by shared trigrams.
///
/// This is the Jaccard index over trigram sets. Symmetric, cheap, and it
/// degrades gracefully: a query that is a fragment of a long product name
/// scores low but non-zero, which is what a fallback pass wants.
double trigramSimilarity(String a, String b) {
  if (a.isEmpty || b.isEmpty) return 0;
  final left = trigrams(a);
  final right = trigrams(b);
  if (left.isEmpty || right.isEmpty) return 0;
  final shared = left.intersection(right).length;
  return shared / (left.length + right.length - shared);
}

/// How well a query term matches somewhere inside a product's text.
///
/// Takes the best score over the product's own words rather than over the whole
/// string, so a short query is not punished for the product name being long.
double bestTermSimilarity(String term, String searchText) {
  var best = 0.0;
  for (final word in searchText.toLowerCase().split(RegExp(r'\s+'))) {
    if (word.isEmpty) continue;
    if (word.startsWith(term) || term.startsWith(word)) {
      // A prefix match is a strong signal that trigrams alone understate on
      // short words: "omo" and "omo" share few trigrams with a long name.
      best = best < 0.9 ? 0.9 : best;
      continue;
    }
    final similarity = trigramSimilarity(term, word);
    if (similarity > best) best = similarity;
  }
  return best;
}

/// Edit distance, for the cases trigrams handle badly.
///
/// Trigrams are weak on very short strings — `rice` and `rise` share little.
/// Levenshtein is the check that catches those, and it is only ever run on
/// single words, where its cost does not matter.
int levenshtein(String a, String b) {
  if (a == b) return 0;
  if (a.isEmpty) return b.length;
  if (b.isEmpty) return a.length;

  var previous = List<int>.generate(b.length + 1, (i) => i);
  var current = List<int>.filled(b.length + 1, 0);

  for (var i = 0; i < a.length; i++) {
    current[0] = i + 1;
    for (var j = 0; j < b.length; j++) {
      final cost = a.codeUnitAt(i) == b.codeUnitAt(j) ? 0 : 1;
      current[j + 1] = [
        current[j] + 1,
        previous[j + 1] + 1,
        previous[j] + cost,
      ].reduce((x, y) => x < y ? x : y);
    }
    final swap = previous;
    previous = current;
    current = swap;
  }
  return previous[b.length];
}

/// A word is a plausible typo of another when it is close enough for its length.
///
/// One edit for a short word, two for a longer one. Any looser and `rice`
/// matches `race`, `rise` and `ride` and the results stop meaning anything.
bool isProbableTypo(String typed, String actual) {
  if (typed == actual) return true;
  final allowed = actual.length <= 4 ? 1 : 2;
  return levenshtein(typed, actual) <= allowed;
}

/// Scores one product's text against a query, for the fuzzy pass.
///
/// Returns null when nothing in the product is close enough to be worth
/// showing. A fuzzy pass that returns everything is not a fallback, it is noise.
double? fuzzyScore(String query, String searchText) {
  final terms = expandQuery(query);
  if (terms.isEmpty) return null;

  var total = 0.0;
  var matched = 0;
  for (final term in terms) {
    final similarity = bestTermSimilarity(term, searchText);
    if (similarity >= _fuzzyTermFloor) {
      total += similarity;
      matched++;
    }
  }
  if (matched == 0) return null;

  // Average over matched terms, then scaled by how much of the query was
  // matched at all — a query where one word in four landed is a weaker hit
  // than one where all four did.
  final average = total / matched;
  final coverage = matched / terms.length;
  return average * (0.5 + 0.5 * coverage);
}

/// Below this a term has not really matched.
const double _fuzzyTermFloor = 0.34;

/// A fuzzy hit below this is not worth showing at all.
const double fuzzyResultFloor = 0.30;

// ── Merging ─────────────────────────────────────────────────────────────────

/// Full-text hits are trusted above fuzzy ones, and a category hit is the
/// weakest of the three — it says the student is in the right aisle, not that
/// this is the right product.
const Map<MatchKind, double> matchKindWeight = {
  MatchKind.fullText: 1.0,
  MatchKind.fuzzy: 0.75,
  MatchKind.category: 0.55,
};

/// Combines the passes, keeping the best score per product.
///
/// A product found by two passes is not scored twice: the strongest evidence
/// wins. Adding them would let a mediocre match in three passes outrank an
/// exact one.
List<SearchMatch> mergeMatches(Iterable<SearchMatch> matches) {
  final best = <String, SearchMatch>{};
  for (final match in matches) {
    final weighted = SearchMatch(
      productId: match.productId,
      score: match.score * (matchKindWeight[match.kind] ?? 1),
      kind: match.kind,
    );
    final existing = best[match.productId];
    if (existing == null || weighted.score > existing.score) {
      best[match.productId] = weighted;
    }
  }
  final merged = best.values.toList()
    ..sort((a, b) => b.score.compareTo(a.score));
  return merged;
}

// ── Offers and filters ──────────────────────────────────────────────────────

/// One retailer's offer of one product: the row a result card is built from.
class ProductOffer {
  final String productId;
  final String priceId;
  final String name;
  final String? brand;
  final String? category;

  /// Null when the name had no parseable size, which also means no unit price.
  final PackSize? packSize;

  final Money price;
  final UnitPrice? unitPrice;

  final String retailerId;
  final String retailerName;
  final RetailerType retailerType;
  final GeoPoint location;

  final bool inStock;

  /// FR-09. Ranked down, never up.
  final bool isSponsored;

  final DateTime scrapedAt;

  const ProductOffer({
    required this.productId,
    required this.priceId,
    required this.name,
    this.brand,
    this.category,
    this.packSize,
    required this.price,
    this.unitPrice,
    required this.retailerId,
    required this.retailerName,
    required this.retailerType,
    required this.location,
    required this.inStock,
    required this.isSponsored,
    required this.scrapedAt,
  });

  /// True when this offer can be ranked on price per unit.
  bool get hasComparableUnitPrice =>
      unitPrice != null && (packSize?.isRankable ?? false);

  double distanceKmFrom(GeoPoint origin) => haversineKm(origin, location);
}

/// The filters a student can apply. All optional, all composable.
class SearchFilters {
  /// The headline filter: the student types what they have to spend.
  final Money? budgetCap;

  /// FR-16. Defaults to 25 km, which covers Durban from campus.
  final double radiusKm;

  final GeoPoint origin;
  final Set<String> retailerIds;
  final Set<String> categories;
  final bool inStockOnly;

  /// In base units — kilograms or litres — matching [PackSize].
  final double? minPackSize;
  final double? maxPackSize;

  const SearchFilters({
    this.budgetCap,
    this.radiusKm = defaultRadiusKm,
    this.origin = Campuses.defaultOrigin,
    this.retailerIds = const {},
    this.categories = const {},
    this.inStockOnly = true,
    this.minPackSize,
    this.maxPackSize,
  });

  /// FR-16's default.
  static const double defaultRadiusKm = 25;

  bool get isUnfiltered =>
      budgetCap == null &&
      retailerIds.isEmpty &&
      categories.isEmpty &&
      minPackSize == null &&
      maxPackSize == null &&
      radiusKm >= defaultRadiusKm;

  SearchFilters copyWith({
    Money? budgetCap,
    bool clearBudget = false,
    double? radiusKm,
    GeoPoint? origin,
    Set<String>? retailerIds,
    Set<String>? categories,
    bool? inStockOnly,
    double? minPackSize,
    double? maxPackSize,
  }) =>
      SearchFilters(
        budgetCap: clearBudget ? null : (budgetCap ?? this.budgetCap),
        radiusKm: radiusKm ?? this.radiusKm,
        origin: origin ?? this.origin,
        retailerIds: retailerIds ?? this.retailerIds,
        categories: categories ?? this.categories,
        inStockOnly: inStockOnly ?? this.inStockOnly,
        minPackSize: minPackSize ?? this.minPackSize,
        maxPackSize: maxPackSize ?? this.maxPackSize,
      );
}

/// Which filter removed an offer. Named, so an empty result can say what to
/// loosen rather than leaving the student to guess.
enum SearchFilter {
  budget('budget cap'),
  distance('distance'),
  retailer('retailer'),
  category('category'),
  stock('in stock only'),
  packSize('pack size');

  const SearchFilter(this.label);
  final String label;
}

/// What survived the filters, and what did not.
class FilterOutcome {
  final List<ProductOffer> kept;

  /// How many offers each filter removed. An offer is counted against the first
  /// filter that rejected it, so the totals add up rather than double-counting.
  final Map<SearchFilter, int> excludedBy;

  const FilterOutcome({required this.kept, required this.excludedBy});

  bool get isEmpty => kept.isEmpty;

  /// The filter that did most of the damage.
  ///
  /// This is what an empty state names: "Nothing under R120 within 2 km" is
  /// actionable, "no results" is not.
  SearchFilter? get primaryBlocker {
    if (excludedBy.isEmpty) return null;
    final sorted = excludedBy.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    return sorted.first.key;
  }
}

/// Applies the filters, recording which one rejected each offer.
FilterOutcome applyFilters(
  Iterable<ProductOffer> offers,
  SearchFilters filters,
) {
  final kept = <ProductOffer>[];
  final excluded = <SearchFilter, int>{};

  void reject(SearchFilter filter) =>
      excluded[filter] = (excluded[filter] ?? 0) + 1;

  for (final offer in offers) {
    // Order matters only for attribution. Stock first, because an out-of-stock
    // offer is not a real option however well it fits everything else.
    if (filters.inStockOnly && !offer.inStock) {
      reject(SearchFilter.stock);
      continue;
    }
    if (filters.retailerIds.isNotEmpty &&
        !filters.retailerIds.contains(offer.retailerId)) {
      reject(SearchFilter.retailer);
      continue;
    }
    if (filters.categories.isNotEmpty &&
        !filters.categories.contains(offer.category)) {
      reject(SearchFilter.category);
      continue;
    }
    if (offer.distanceKmFrom(filters.origin) > filters.radiusKm) {
      reject(SearchFilter.distance);
      continue;
    }
    final cap = filters.budgetCap;
    if (cap != null && offer.price > cap) {
      reject(SearchFilter.budget);
      continue;
    }
    final size = offer.packSize?.size;
    if (filters.minPackSize != null || filters.maxPackSize != null) {
      // A product with no parseable size cannot satisfy a size filter, and
      // guessing one would be worse than leaving it out.
      if (size == null ||
          (filters.minPackSize != null && size < filters.minPackSize!) ||
          (filters.maxPackSize != null && size > filters.maxPackSize!)) {
        reject(SearchFilter.packSize);
        continue;
      }
    }
    kept.add(offer);
  }

  return FilterOutcome(kept: kept, excludedBy: excluded);
}
