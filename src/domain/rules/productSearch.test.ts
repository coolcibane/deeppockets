import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { OfferBuilder } from '../testing/offerFixtures';
import { Campuses } from './geo';
import {
  MatchKind,
  ProductOffer,
  SearchFilter,
  SearchFilters,
  SearchMatch,
  applyFilters,
  bestTermSimilarity,
  expandQuery,
  ftsMatchExpression,
  fuzzyResultFloor,
  fuzzyScore,
  fuzzyScorer,
  isProbableTypo,
  levenshtein,
  mergeMatches,
  searchFilterLabel,
  tokenise,
  trigramSimilarity,
} from './productSearch';

/**
 * T-221 .. T-255 — search terms, fuzzy matching and filters (Step 3, FR-06,
 * FR-16).
 */

describe('tokenising and synonyms', () => {
  it('T-221 a query is split into meaningful words', () => {
    expect(tokenise('Tastic rice 2kg')).toEqual(['tastic', 'rice', '2kg']);
    // Words that carry no matching signal are dropped.
    expect(tokenise('the cheapest rice under R120')).toEqual(['rice', 'r120']);
  });

  it('T-222 mielie meal finds maize meal', () => {
    // The everyday word and the word on the packet genuinely differ, which is
    // exactly what the synonym map is for.
    const expanded = expandQuery('mielie meal');
    expect(expanded).toContain('maize');
    expect(expanded).toContain('meal');
    expect(expanded).toContain('mielie');
  });

  it('T-223 the South African terms the brief names', () => {
    expect(expandQuery('amasi')).toContain('maas');
    expect(expandQuery('maas')).toContain('amasi');
    expect(expandQuery('samp')).toContain('stampmielies');
    expect(expandQuery('boerewors')).toContain('wors');
    expect(expandQuery('vetkoek')).toContain('amagwinya');
    expect(expandQuery('rooibos')).toContain('tea');
    expect(expandQuery('bunny chow')).toContain('bread');
    expect(expandQuery('polony')).toContain('viennas');
  });

  it('T-224 an unknown word expands to itself', () => {
    expect(expandQuery('tastic')).toEqual(new Set(['tastic']));
  });

  it('T-225 an empty query expands to nothing', () => {
    expect(expandQuery('').size).toBe(0);
    expect(expandQuery('   the and of  ').size).toBe(0);
  });
});

describe('the FTS expression', () => {
  it('T-226 terms are OR-ed and prefix matched', () => {
    const expression = ftsMatchExpression('rice');
    expect(expression).toBe('"rice"*');
  });

  it('T-227 a multi-word query includes its synonyms', () => {
    const expression = ftsMatchExpression('mielie meal');
    expect(expression).toContain('"maize"*');
    expect(expression).toContain(' OR ');
  });

  it('T-228 quotes in a query cannot break the expression', () => {
    // A stray quote would otherwise be an FTS5 syntax error.
    expect(ftsMatchExpression('rice" OR x')).not.toContain('""');
  });

  it('T-229 an empty query produces no expression', () => {
    expect(ftsMatchExpression('')).toBe('');
  });
});

describe('fuzzy matching', () => {
  it('T-230 trigram similarity is 1 for identical strings', () => {
    expect(trigramSimilarity('maize', 'maize')).toBe(1.0);
  });

  it('T-231 a typo still scores high', () => {
    expect(trigramSimilarity('washing', 'wahsing')).toBeGreaterThan(0.3);
    expect(trigramSimilarity('maize', 'maize meal')).toBeGreaterThan(0.3);
  });

  it('T-232 unrelated words score near zero', () => {
    expect(trigramSimilarity('maize', 'toothpaste')).toBeLessThan(0.1);
  });

  it('T-233 similarity is symmetric', () => {
    expect(
      Math.abs(
        trigramSimilarity('rooibos', 'rooibus') -
          trigramSimilarity('rooibus', 'rooibos')
      )
    ).toBeLessThanOrEqual(1e-9);
  });

  it('T-234 levenshtein counts edits', () => {
    expect(levenshtein('rice', 'rice')).toBe(0);
    expect(levenshtein('rice', 'rise')).toBe(1);
    expect(levenshtein('maize', 'maze')).toBe(1);
    expect(levenshtein('', 'rice')).toBe(4);
  });

  it('T-235 a probable typo is close for its length', () => {
    expect(isProbableTypo('rise', 'rice')).toBe(true);
    expect(isProbableTypo('washng', 'washing')).toBe(true);
    // Any looser and "rice" would match "race", "ride" and "rise" at once.
    expect(isProbableTypo('bread', 'rice')).toBe(false);
  });

  it('T-236 omo finds the washing powder', () => {
    const score = fuzzyScore(
      'omo',
      'omo 2in1 auto washing powder 3kg omo laundry'
    );
    expect(score).not.toBeNull();
    expect(score!).toBeGreaterThan(fuzzyResultFloor);
  });

  it('T-237 a misspelled query still matches', () => {
    const score = fuzzyScore(
      'wahsing powder',
      'omo 2in1 auto washing powder 3kg omo laundry'
    );
    expect(score).not.toBeNull();
    expect(score!).toBeGreaterThan(fuzzyResultFloor);
  });

  it('T-238 an unrelated query does not match', () => {
    const score = fuzzyScore(
      'toothpaste',
      'white star super maize meal 5kg staples'
    );
    expect(score === null || score < fuzzyResultFloor).toBe(true);
  });

  it('T-239 matching every word beats matching one', () => {
    const both = fuzzyScore('maize meal', 'white star super maize meal 5kg')!;
    const one = fuzzyScore(
      'maize toothpaste',
      'white star super maize meal 5kg'
    )!;
    expect(both).toBeGreaterThan(one);
  });
});

describe('merging the passes', () => {
  it('T-240 the best score per product survives', () => {
    const merged = mergeMatches([
      new SearchMatch({ productId: 'a', score: 0.4, kind: MatchKind.fuzzy }),
      new SearchMatch({ productId: 'a', score: 0.9, kind: MatchKind.fullText }),
      new SearchMatch({ productId: 'b', score: 0.5, kind: MatchKind.category }),
    ]);

    expect(merged).toHaveLength(2);
    expect(merged[0].productId).toBe('a');
    expect(merged[0].kind).toBe(MatchKind.fullText);
  });

  it('T-241 a full-text hit outranks the same score fuzzy', () => {
    const merged = mergeMatches([
      new SearchMatch({ productId: 'a', score: 0.8, kind: MatchKind.fullText }),
      new SearchMatch({ productId: 'b', score: 0.8, kind: MatchKind.fuzzy }),
    ]);

    expect(merged[0].productId).toBe('a');
  });

  it('T-242 finding a product three times does not treble its score', () => {
    // Adding the passes would let a mediocre match everywhere outrank an
    // exact match once.
    const merged = mergeMatches([
      new SearchMatch({ productId: 'a', score: 0.5, kind: MatchKind.fullText }),
      new SearchMatch({ productId: 'a', score: 0.5, kind: MatchKind.fuzzy }),
      new SearchMatch({ productId: 'a', score: 0.5, kind: MatchKind.category }),
      new SearchMatch({ productId: 'b', score: 0.9, kind: MatchKind.fullText }),
    ]);

    expect(merged[0].productId).toBe('b');
    expect(merged[merged.length - 1].score).toBeLessThanOrEqual(0.5);
  });

  it('T-243 merging nothing returns nothing', () => {
    expect(mergeMatches([])).toEqual([]);
  });
});

describe('filters', () => {
  function offers(): ProductOffer[] {
    return [
      OfferBuilder.named('Tastic Parboiled Rice 2kg', { productId: 'a' })
        .rands(36.8)
        .kmFromCampus(0.6)
        .build(),
      OfferBuilder.named('Spekko Long Grain Rice 5kg', { productId: 'b' })
        .rands(99.99)
        .kmFromCampus(1.2)
        .build(),
      OfferBuilder.named('Bulk Rice 10kg', { productId: 'c' })
        .rands(185.0)
        .kmFromCampus(21.0)
        .at('ret-spar-pinetown')
        .build(),
      OfferBuilder.named('Old Rice 2kg', { productId: 'd' })
        .rands(30.0)
        .kmFromCampus(0.5)
        .outOfStock()
        .build(),
    ];
  }

  it('T-244 the budget cap is the headline filter', () => {
    const outcome = applyFilters(
      offers(),
      new SearchFilters({ budgetCap: Money.rands(120) })
    );

    expect(outcome.kept.map((o) => o.productId)).toEqual(['a', 'b']);
    expect(outcome.excludedBy.get(SearchFilter.budget)).toBe(1);
  });

  it('T-245 the budget cap is inclusive at the boundary', () => {
    const outcome = applyFilters(
      offers(),
      new SearchFilters({ budgetCap: Money.fromRands(36.8) })
    );

    // Exactly on the cap is affordable.
    expect(outcome.kept.map((o) => o.productId)).toContain('a');
  });

  it('T-246 the radius defaults to 25 km and can be tightened', () => {
    expect(SearchFilters.defaultRadiusKm).toBe(25);

    const wide = applyFilters(offers(), new SearchFilters());
    expect(wide.kept.map((o) => o.productId)).toContain('c');

    const near = applyFilters(offers(), new SearchFilters({ radiusKm: 2 }));
    expect(near.kept.map((o) => o.productId)).not.toContain('c');
    expect(near.excludedBy.get(SearchFilter.distance)).toBe(1);
  });

  it('T-247 out of stock is excluded by default', () => {
    const outcome = applyFilters(offers(), new SearchFilters());

    expect(outcome.kept.map((o) => o.productId)).not.toContain('d');
    expect(outcome.excludedBy.get(SearchFilter.stock)).toBe(1);

    const including = applyFilters(
      offers(),
      new SearchFilters({ inStockOnly: false })
    );
    expect(including.kept.map((o) => o.productId)).toContain('d');
  });

  it('T-248 filters compose', () => {
    const outcome = applyFilters(
      offers(),
      new SearchFilters({ budgetCap: Money.rands(120), radiusKm: 1 })
    );

    expect(outcome.kept.map((o) => o.productId)).toEqual(['a']);
  });

  it('T-249 a pack size filter excludes unparseable sizes', () => {
    const withUnparseable = [
      ...offers(),
      OfferBuilder.named('Fresh Bananas Bunch', { productId: 'e' })
        .rands(32)
        .kmFromCampus(0.3)
        .build(),
    ];

    const outcome = applyFilters(
      withUnparseable,
      new SearchFilters({ minPackSize: 2 })
    );

    // No size, no way to satisfy a size filter — and guessing one would be
    // worse than leaving it out.
    expect(outcome.kept.map((o) => o.productId)).not.toContain('e');
    expect(outcome.excludedBy.get(SearchFilter.packSize)).toBeDefined();
  });

  it('T-250 an empty result names the filter that caused it', () => {
    const outcome = applyFilters(
      offers(),
      new SearchFilters({ budgetCap: Money.rands(5) })
    );

    expect(outcome.isEmpty).toBe(true);
    // "Nothing under R5" is actionable; "no results" is not.
    expect(outcome.primaryBlocker).toBe(SearchFilter.budget);
    expect(searchFilterLabel[outcome.primaryBlocker!]).toBe('budget cap');
  });

  it('T-251 nothing filtered means nothing excluded', () => {
    const outcome = applyFilters(
      offers().filter((o) => o.inStock),
      new SearchFilters()
    );

    expect(outcome.kept).toHaveLength(3);
    expect(outcome.excludedBy.size).toBe(0);
    expect(outcome.primaryBlocker).toBeNull();
  });

  it('T-252 the default filter set is recognisably unfiltered', () => {
    expect(new SearchFilters().isUnfiltered).toBe(true);
    expect(
      new SearchFilters({ budgetCap: Money.rands(120) }).isUnfiltered
    ).toBe(false);
  });
});

describe('offers', () => {
  it('T-253 an offer without a parseable size cannot be ranked on it', () => {
    const banana = OfferBuilder.named('Fresh Bananas Bunch').rands(32).build();
    expect(banana.packSize).toBeNull();
    expect(banana.unitPrice).toBeNull();
    expect(banana.hasComparableUnitPrice).toBe(false);
  });

  it('T-254 an offer with a size carries its unit price', () => {
    const rice = OfferBuilder.named('Tastic Parboiled Rice 2kg')
      .rands(36.8)
      .build();
    expect(rice.hasComparableUnitPrice).toBe(true);
    expect(rice.unitPrice!.label).toBe('R18,40 per kg');
  });

  it('T-255 distance is measured from the given origin', () => {
    const offer = OfferBuilder.named('Rice 2kg').kmFromCampus(5).build();
    expect(
      Math.abs(offer.distanceKmFrom(Campuses.steveBiko) - 5)
    ).toBeLessThanOrEqual(0.1);
  });
});

describe('fuzzyScorer (NFR7) scores exactly as before, faster', () => {
  /** The per-product algorithm as it was, kept here as the reference. */
  function reference(query: string, searchText: string): number | null {
    const terms = expandQuery(query);
    if (terms.size === 0) return null;
    let total = 0;
    let matched = 0;
    for (const term of terms) {
      const similarity = bestTermSimilarity(term, searchText);
      if (similarity >= 0.34) {
        total += similarity;
        matched++;
      }
    }
    if (matched === 0) return null;
    return (total / matched) * (0.5 + 0.5 * (matched / terms.size));
  }

  const texts = [
    'iwisa maize meal 10kg staples',
    'white star super maize meal 2.5kg',
    'albany white bread loaf 700g bakery',
    'clover full cream milk 1l dairy',
    'omo 2in1 auto washing powder 2kg household',
    'tastic long grain rice 2kg',
    'm mi mie a 2 b',
    'xylitol gum',
    '',
  ];
  const queries = ['mielie meel', 'wahsing powdr', 'rice', 'rise', 'omo', 'bred', 'xylophone', 'amasi', 'a', 'maize meal'];

  it('gives the reference score for every query against every text', () => {
    for (const query of queries) {
      const score = fuzzyScorer(query);
      for (const text of texts) {
        expect(score(text)).toBe(reference(query, text));
        expect(fuzzyScore(query, text)).toBe(reference(query, text));
      }
    }
  });
});
