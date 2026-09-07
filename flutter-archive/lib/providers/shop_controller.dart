import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/money.dart';
import '../data/services/groq_rewriter.dart';
import '../data/services/reason_service.dart';
import '../domain/models/pocket.dart';
import '../domain/rules/product_search.dart';
import '../domain/rules/recommendation.dart';
import 'database_providers.dart';
import 'session_providers.dart';

/// One row on the shop results list: an offer, its rank, and its sentence.
///
/// The sentence is built here rather than in the widget so that the number a
/// student reads and the number that did the ranking are the same number.
@immutable
class ShopResult {
  final RankedOffer ranked;
  final String reason;

  const ShopResult({required this.ranked, required this.reason});

  ProductOffer get offer => ranked.offer;
}

/// What the student has asked for.
@immutable
class ShopQuery {
  final String text;
  final SearchFilters filters;

  const ShopQuery({this.text = '', this.filters = const SearchFilters()});

  bool get isEmpty => text.trim().isEmpty;

  ShopQuery copyWith({String? text, SearchFilters? filters}) =>
      ShopQuery(text: text ?? this.text, filters: filters ?? this.filters);
}

/// What came back, including why it might be empty.
@immutable
class ShopResults {
  final List<ShopResult> results;

  /// How many offers each filter removed, so an empty list can say what to
  /// loosen instead of leaving the student to guess.
  final FilterOutcome outcome;

  /// Offers found before filtering. Distinguishes "nothing matches that word"
  /// from "your filters excluded everything".
  final int matchedBeforeFilters;

  const ShopResults({
    required this.results,
    required this.outcome,
    required this.matchedBeforeFilters,
  });

  static const ShopResults none = ShopResults(
    results: [],
    outcome: FilterOutcome(kept: [], excludedBy: {}),
    matchedBeforeFilters: 0,
  );

  bool get isEmpty => results.isEmpty;

  /// True when the search itself found nothing, as opposed to the filters
  /// having thrown everything away.
  bool get nothingMatched => matchedBeforeFilters == 0;

  SearchFilter? get blockingFilter => outcome.primaryBlocker;
}

/// Holds the query while the student types and adjusts filters.
class ShopController extends Notifier<ShopQuery> {
  @override
  ShopQuery build() => const ShopQuery();

  void setText(String text) => state = state.copyWith(text: text);

  void setBudgetCap(Money? cap) => state = state.copyWith(
        filters: cap == null
            ? state.filters.copyWith(clearBudget: true)
            : state.filters.copyWith(budgetCap: cap),
      );

  void setRadius(double km) =>
      state = state.copyWith(filters: state.filters.copyWith(radiusKm: km));

  void toggleRetailer(String retailerId) {
    final next = {...state.filters.retailerIds};
    if (!next.remove(retailerId)) next.add(retailerId);
    state = state.copyWith(filters: state.filters.copyWith(retailerIds: next));
  }

  void toggleCategory(String category) {
    final next = {...state.filters.categories};
    if (!next.remove(category)) next.add(category);
    state = state.copyWith(filters: state.filters.copyWith(categories: next));
  }

  void setInStockOnly(bool value) => state =
      state.copyWith(filters: state.filters.copyWith(inStockOnly: value));

  void clearFilters() =>
      state = ShopQuery(text: state.text, filters: const SearchFilters());
}

final shopControllerProvider =
    NotifierProvider<ShopController, ShopQuery>(ShopController.new);

/// The reason writer.
///
/// Groq is optional enrichment: [GroqReasonRewriter.fromEnv] returns null when
/// no key is configured, which is the expected state of a fresh checkout, and
/// the service then answers from templates alone.
final reasonServiceProvider = Provider<ReasonService>(
  (ref) => ReasonService(rewriter: GroqReasonRewriter.fromEnv()),
);

/// The retailers in the catalogue, for the filter row.
final retailersProvider = FutureProvider<List<({String id, String name})>>(
  (ref) async {
    final db = ref.watch(databaseProvider);
    final rows = await db
        .customSelect('SELECT retailer_id, name FROM retailer ORDER BY name')
        .get();
    return [
      for (final row in rows)
        (id: row.read<String>('retailer_id'), name: row.read<String>('name')),
    ];
  },
);

/// Search, filter, rank, explain.
///
/// The whole pipeline in one provider, in the order the brief lays it out. Each
/// stage is a pure function from `domain/rules/` except the first, which is the
/// only part that needs the database.
final shopResultsProvider = FutureProvider<ShopResults>((ref) async {
  final query = ref.watch(shopControllerProvider);
  if (query.isEmpty) return ShopResults.none;

  final dao = ref.watch(productDaoProvider);

  // 1. Find candidate products: full text, fuzzy, category, merged.
  final matches = await dao.search(query.text);
  if (matches.isEmpty) return ShopResults.none;

  // 2. Every retailer's offer of those products.
  final offers = await dao.offersFor(matches.map((m) => m.productId));

  // 3. Filters, recording which one rejected what.
  final outcome = applyFilters(offers, query.filters);

  // 4. Rank. The pocket, where there is one, ties the shopping half to the
  //    budgeting half: what is left in Groceries decides what ranks here.
  final pocket = await _groceryPocket(ref);
  final ranked = rankOffers(
    offers: outcome.kept,
    pocket: pocket,
    origin: query.filters.origin,
    textScores: {for (final match in matches) match.productId: match.score},
  );

  // 5. One sentence each, built from the numbers that did the ranking.
  final reasons = ref.watch(reasonServiceProvider);
  return ShopResults(
    results: [
      for (final offer in ranked)
        ShopResult(
          ranked: offer,
          // The card's headline is already the unit price, so the sentence
          // does not open by repeating it.
          reason: reasons.reasonFor(
            offer,
            field: ranked,
            pocket: pocket,
            includeUnitPrice: false,
          ),
        ),
    ],
    outcome: outcome,
    matchedBeforeFilters: offers.length,
  );
});

/// The pocket a grocery shop most likely comes out of.
///
/// A guess, and a shallow one: the first pocket whose name looks like food.
/// Good enough to make the budget term mean something, and wrong in a way that
/// only costs a slightly different ordering — never a wrong figure, because the
/// reason sentence names whichever pocket it used.
Future<Pocket?> _groceryPocket(Ref ref) async {
  final pockets = await ref.watch(pocketsProvider.future);
  if (pockets.isEmpty) return null;

  const foodWords = ['grocer', 'food', 'kos', 'eat'];
  for (final pocket in pockets) {
    final name = pocket.name.toLowerCase();
    if (foodWords.any(name.contains)) return pocket;
  }
  return null;
}
