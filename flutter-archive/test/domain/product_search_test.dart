import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/rules/geo.dart';
import 'package:deep_pockets/domain/rules/product_search.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/offer_fixtures.dart';

/// T-221 .. T-248 — search terms, fuzzy matching and filters (Step 3, FR-06,
/// FR-16).
void main() {
  group('tokenising and synonyms', () {
    test('T-221 a query is split into meaningful words', () {
      expect(tokenise('Tastic rice 2kg'), ['tastic', 'rice', '2kg']);
      // Words that carry no matching signal are dropped.
      expect(tokenise('the cheapest rice under R120'), ['rice', 'r120']);
    });

    test('T-222 mielie meal finds maize meal', () {
      // The everyday word and the word on the packet genuinely differ, which is
      // exactly what the synonym map is for.
      final expanded = expandQuery('mielie meal');
      expect(expanded, contains('maize'));
      expect(expanded, contains('meal'));
      expect(expanded, contains('mielie'));
    });

    test('T-223 the South African terms the brief names', () {
      expect(expandQuery('amasi'), contains('maas'));
      expect(expandQuery('maas'), contains('amasi'));
      expect(expandQuery('samp'), contains('stampmielies'));
      expect(expandQuery('boerewors'), contains('wors'));
      expect(expandQuery('vetkoek'), contains('amagwinya'));
      expect(expandQuery('rooibos'), contains('tea'));
      expect(expandQuery('bunny chow'), contains('bread'));
      expect(expandQuery('polony'), contains('viennas'));
    });

    test('T-224 an unknown word expands to itself', () {
      expect(expandQuery('tastic'), {'tastic'});
    });

    test('T-225 an empty query expands to nothing', () {
      expect(expandQuery(''), isEmpty);
      expect(expandQuery('   the and of  '), isEmpty);
    });
  });

  group('the FTS expression', () {
    test('T-226 terms are OR-ed and prefix matched', () {
      final expression = ftsMatchExpression('rice');
      expect(expression, '"rice"*');
    });

    test('T-227 a multi-word query includes its synonyms', () {
      final expression = ftsMatchExpression('mielie meal');
      expect(expression, contains('"maize"*'));
      expect(expression, contains(' OR '));
    });

    test('T-228 quotes in a query cannot break the expression', () {
      // A stray quote would otherwise be an FTS5 syntax error.
      expect(ftsMatchExpression('rice" OR x'), isNot(contains('""')));
    });

    test('T-229 an empty query produces no expression', () {
      expect(ftsMatchExpression(''), '');
    });
  });

  group('fuzzy matching', () {
    test('T-230 trigram similarity is 1 for identical strings', () {
      expect(trigramSimilarity('maize', 'maize'), 1.0);
    });

    test('T-231 a typo still scores high', () {
      expect(trigramSimilarity('washing', 'wahsing'), greaterThan(0.3));
      expect(trigramSimilarity('maize', 'maize meal'), greaterThan(0.3));
    });

    test('T-232 unrelated words score near zero', () {
      expect(trigramSimilarity('maize', 'toothpaste'), lessThan(0.1));
    });

    test('T-233 similarity is symmetric', () {
      expect(
        trigramSimilarity('rooibos', 'rooibus'),
        closeTo(trigramSimilarity('rooibus', 'rooibos'), 1e-9),
      );
    });

    test('T-234 levenshtein counts edits', () {
      expect(levenshtein('rice', 'rice'), 0);
      expect(levenshtein('rice', 'rise'), 1);
      expect(levenshtein('maize', 'maze'), 1);
      expect(levenshtein('', 'rice'), 4);
    });

    test('T-235 a probable typo is close for its length', () {
      expect(isProbableTypo('rise', 'rice'), isTrue);
      expect(isProbableTypo('washng', 'washing'), isTrue);
      // Any looser and "rice" would match "race", "ride" and "rise" at once.
      expect(isProbableTypo('bread', 'rice'), isFalse);
    });

    test('T-236 omo finds the washing powder', () {
      final score = fuzzyScore('omo', 'omo 2in1 auto washing powder 3kg omo laundry');
      expect(score, isNotNull);
      expect(score!, greaterThan(fuzzyResultFloor));
    });

    test('T-237 a misspelled query still matches', () {
      final score = fuzzyScore(
        'wahsing powder',
        'omo 2in1 auto washing powder 3kg omo laundry',
      );
      expect(score, isNotNull);
      expect(score!, greaterThan(fuzzyResultFloor));
    });

    test('T-238 an unrelated query does not match', () {
      expect(
        fuzzyScore('toothpaste', 'white star super maize meal 5kg staples'),
        anyOf(isNull, lessThan(fuzzyResultFloor)),
      );
    });

    test('T-239 matching every word beats matching one', () {
      final both = fuzzyScore('maize meal', 'white star super maize meal 5kg')!;
      final one = fuzzyScore('maize toothpaste', 'white star super maize meal 5kg')!;
      expect(both, greaterThan(one));
    });
  });

  group('merging the passes', () {
    test('T-240 the best score per product survives', () {
      final merged = mergeMatches(const [
        SearchMatch(productId: 'a', score: 0.4, kind: MatchKind.fuzzy),
        SearchMatch(productId: 'a', score: 0.9, kind: MatchKind.fullText),
        SearchMatch(productId: 'b', score: 0.5, kind: MatchKind.category),
      ]);

      expect(merged, hasLength(2));
      expect(merged.first.productId, 'a');
      expect(merged.first.kind, MatchKind.fullText);
    });

    test('T-241 a full-text hit outranks the same score fuzzy', () {
      final merged = mergeMatches(const [
        SearchMatch(productId: 'a', score: 0.8, kind: MatchKind.fullText),
        SearchMatch(productId: 'b', score: 0.8, kind: MatchKind.fuzzy),
      ]);

      expect(merged.first.productId, 'a');
    });

    test('T-242 finding a product three times does not treble its score', () {
      // Adding the passes would let a mediocre match everywhere outrank an
      // exact match once.
      final merged = mergeMatches(const [
        SearchMatch(productId: 'a', score: 0.5, kind: MatchKind.fullText),
        SearchMatch(productId: 'a', score: 0.5, kind: MatchKind.fuzzy),
        SearchMatch(productId: 'a', score: 0.5, kind: MatchKind.category),
        SearchMatch(productId: 'b', score: 0.9, kind: MatchKind.fullText),
      ]);

      expect(merged.first.productId, 'b');
      expect(merged.last.score, lessThanOrEqualTo(0.5));
    });

    test('T-243 merging nothing returns nothing', () {
      expect(mergeMatches(const []), isEmpty);
    });
  });

  group('filters', () {
    List<ProductOffer> offers() => [
          OfferBuilder.named('Tastic Parboiled Rice 2kg', productId: 'a')
              .rands(36.80)
              .kmFromCampus(0.6)
              .build(),
          OfferBuilder.named('Spekko Long Grain Rice 5kg', productId: 'b')
              .rands(99.99)
              .kmFromCampus(1.2)
              .build(),
          OfferBuilder.named('Bulk Rice 10kg', productId: 'c')
              .rands(185.00)
              .kmFromCampus(21.0)
              .at('ret-spar-pinetown')
              .build(),
          OfferBuilder.named('Old Rice 2kg', productId: 'd')
              .rands(30.00)
              .kmFromCampus(0.5)
              .outOfStock()
              .build(),
        ];

    test('T-244 the budget cap is the headline filter', () {
      final outcome = applyFilters(
        offers(),
        SearchFilters(budgetCap: Money.rands(120)),
      );

      expect(outcome.kept.map((o) => o.productId), ['a', 'b']);
      expect(outcome.excludedBy[SearchFilter.budget], 1);
    });

    test('T-245 the budget cap is inclusive at the boundary', () {
      final outcome = applyFilters(
        offers(),
        SearchFilters(budgetCap: Money.fromRands(36.80)),
      );

      // Exactly on the cap is affordable.
      expect(outcome.kept.map((o) => o.productId), contains('a'));
    });

    test('T-246 the radius defaults to 25 km and can be tightened', () {
      expect(SearchFilters.defaultRadiusKm, 25);

      final wide = applyFilters(offers(), const SearchFilters());
      expect(wide.kept.map((o) => o.productId), contains('c'));

      final near = applyFilters(offers(), const SearchFilters(radiusKm: 2));
      expect(near.kept.map((o) => o.productId), isNot(contains('c')));
      expect(near.excludedBy[SearchFilter.distance], 1);
    });

    test('T-247 out of stock is excluded by default', () {
      final outcome = applyFilters(offers(), const SearchFilters());

      expect(outcome.kept.map((o) => o.productId), isNot(contains('d')));
      expect(outcome.excludedBy[SearchFilter.stock], 1);

      final including =
          applyFilters(offers(), const SearchFilters(inStockOnly: false));
      expect(including.kept.map((o) => o.productId), contains('d'));
    });

    test('T-248 filters compose', () {
      final outcome = applyFilters(
        offers(),
        SearchFilters(budgetCap: Money.rands(120), radiusKm: 1),
      );

      expect(outcome.kept.map((o) => o.productId), ['a']);
    });

    test('T-249 a pack size filter excludes unparseable sizes', () {
      final withUnparseable = [
        ...offers(),
        OfferBuilder.named('Fresh Bananas Bunch', productId: 'e')
            .rands(32)
            .kmFromCampus(0.3)
            .build(),
      ];

      final outcome = applyFilters(
        withUnparseable,
        const SearchFilters(minPackSize: 2),
      );

      // No size, no way to satisfy a size filter — and guessing one would be
      // worse than leaving it out.
      expect(outcome.kept.map((o) => o.productId), isNot(contains('e')));
      expect(outcome.excludedBy[SearchFilter.packSize], isNotNull);
    });

    test('T-250 an empty result names the filter that caused it', () {
      final outcome = applyFilters(
        offers(),
        SearchFilters(budgetCap: Money.rands(5)),
      );

      expect(outcome.isEmpty, isTrue);
      // "Nothing under R5" is actionable; "no results" is not.
      expect(outcome.primaryBlocker, SearchFilter.budget);
      expect(outcome.primaryBlocker!.label, 'budget cap');
    });

    test('T-251 nothing filtered means nothing excluded', () {
      final outcome = applyFilters(
        offers().where((o) => o.inStock).toList(),
        const SearchFilters(),
      );

      expect(outcome.kept, hasLength(3));
      expect(outcome.excludedBy, isEmpty);
      expect(outcome.primaryBlocker, isNull);
    });

    test('T-252 the default filter set is recognisably unfiltered', () {
      expect(const SearchFilters().isUnfiltered, isTrue);
      expect(
        SearchFilters(budgetCap: Money.rands(120)).isUnfiltered,
        isFalse,
      );
    });
  });

  group('offers', () {
    test('T-253 an offer without a parseable size cannot be ranked on it', () {
      final banana =
          OfferBuilder.named('Fresh Bananas Bunch').rands(32).build();
      expect(banana.packSize, isNull);
      expect(banana.unitPrice, isNull);
      expect(banana.hasComparableUnitPrice, isFalse);
    });

    test('T-254 an offer with a size carries its unit price', () {
      final rice =
          OfferBuilder.named('Tastic Parboiled Rice 2kg').rands(36.80).build();
      expect(rice.hasComparableUnitPrice, isTrue);
      expect(rice.unitPrice!.label, 'R18,40 per kg');
    });

    test('T-255 distance is measured from the given origin', () {
      final offer = OfferBuilder.named('Rice 2kg').kmFromCampus(5).build();
      expect(offer.distanceKmFrom(Campuses.steveBiko), closeTo(5, 0.1));
    });
  });
}
