import { describe, expect, it } from 'vitest';

import { createTestDatabase } from '../../db/testing/nodeSqliteClient';
import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { SearchFilter, expandQuery } from '../../domain/rules/productSearch';
import { DegradedReason, localEnrichment, type SearchEnrichment } from '../../lib/searchEnrich';
import {
  NO_FILTERS,
  PackBand,
  ShopSort,
  activeFilterCount,
  defaultPayingPocket,
  runShopSearch,
  type ShopFilters,
} from './shopSearch';

/** What the Edge Function answers for "mielie meal" when it is reachable. */
const enriched: SearchEnrichment = {
  terms: ['mielie meal', 'maize meal', 'iwisa', 'ace'],
  categories: ['Staples'],
  note: 'Mielie meal is the South African name for maize meal.',
  source: 'edge',
  degradedReason: null,
};

/** What the app answers for itself when it is not. */
const degraded = localEnrichment('mielie meal', DegradedReason.offline);

/** Roomier than any query below needs, so a limit never hides a failure. */
const ROOM = 50;

function search(
  enrichment: SearchEnrichment,
  capCents: number | null = null,
  limit = ROOM
) {
  const { db, close } = createTestDatabase();
  try {
    return runShopSearch(db, { query: 'mielie meal', enrichment, capCents, limit });
  } finally {
    close();
  }
}

describe('a search that reached the function', () => {
  it('returns rows, cheapest per unit first', () => {
    const { results } = search(enriched);

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].ranked.offer.name).toContain('Maize Meal');
    // FR-06, the whole feature: the 10kg bag costs the most and wins.
    expect(results[0].ranked.offer.name).toBe('Maize Meal 10kg');
    expect(results[0].reason).toMatch(/^Cheapest per kg within /);
  });

  it('gives every row a reason', () => {
    const { results } = search(enriched);
    expect(results.every((r) => r.reason !== '')).toBe(true);
  });

  it('gives the caller no more rows than it asked for', () => {
    const everything: SearchEnrichment = {
      ...enriched,
      terms: ['maize', 'rice', 'milk', 'bread', 'sugar', 'oil', 'soap'],
    };

    // More matches than room, so the limit is doing something.
    expect(search(everything).results.length).toBeGreaterThan(5);
    expect(search(everything, null, 5).results.length).toBe(5);
  });

  it('keeps the best rows when it has to cut, not the first it found', () => {
    const everything: SearchEnrichment = {
      ...enriched,
      terms: ['maize', 'rice', 'milk', 'bread'],
    };
    const full = search(everything);
    const cut = search(everything, null, 3);

    expect(cut.results.map((r) => r.ranked.offer.priceId)).toEqual(
      full.results.slice(0, 3).map((r) => r.ranked.offer.priceId)
    );
  });
});

describe('a search that fell back to the local table', () => {
  it('still finds the maize, with no model involved', () => {
    // The catalogue says "Maize"; the student typed "mielie". The synonym
    // table is what bridges that, and it is in the bundle.
    expect([...expandQuery('mielie meal')]).toContain('maize');

    const { results, enrichment } = search(degraded);

    expect(enrichment.source).toBe('local');
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.ranked.offer.name.includes('Maize Meal'))).toBe(true);
  });

  it('ranks the same way the enriched search does', () => {
    // Fewer words in, same rules over them. The top answer does not depend on
    // whether the network was there.
    expect(search(degraded).results[0].ranked.offer.name).toBe(
      search(enriched).results[0].ranked.offer.name
    );
  });

  it('is never a dead end', () => {
    const { results, matchedNothing } = search(degraded);
    expect(matchedNothing).toBe(false);
    expect(results.length).toBeGreaterThan(0);
  });
});

describe('the cap', () => {
  const cap = Money.rands(50).cents;

  it('does not hide a row above it', () => {
    // §7.19: "the cap sorts and explains; it never blocks or hides a result."
    const withCap = search(enriched, cap);
    const without = search(enriched);

    expect(withCap.results.length).toBe(without.results.length);
    expect(withCap.results.some((r) => r.overCap)).toBe(true);
  });

  it('marks the rows above it and says how far over', () => {
    const { results } = search(enriched, cap);
    const over = results.filter((r) => r.overCap);

    expect(over.length).toBeGreaterThan(0);
    for (const row of over) {
      expect(row.ranked.offer.price.cents).toBeGreaterThan(cap);
      expect(row.reason).toMatch(/over your cap/);
    }
  });

  it('leaves the rows under it comparing on unit price', () => {
    const { results } = search(enriched, cap);
    const under = results.filter((r) => !r.overCap);

    for (const row of under) expect(row.reason).not.toMatch(/over your cap/);
  });

  it('sorts what fits above what does not', () => {
    // §7.19: "the cap sorts and explains". Without this the top row of a
    // capped search is the R119,99 bag — the best buy, and not one the
    // student can make today.
    const { results } = search(enriched, cap);
    const firstOver = results.findIndex((r) => r.overCap);
    const lastUnder = results.map((r) => r.overCap).lastIndexOf(false);

    expect(firstOver).toBeGreaterThan(-1);
    expect(lastUnder).toBeLessThan(firstOver);
    expect(results[0].overCap).toBe(false);
  });

  it('does not re-rank inside either group', () => {
    // The cap decides which half a row is in, never which row wins its half.
    const without = search(enriched).results.map((r) => r.ranked.offer.priceId);
    const withCap = search(enriched, cap).results;

    for (const group of [true, false]) {
      const ids = withCap.filter((r) => r.overCap === group).map((r) => r.ranked.offer.priceId);
      const expected = without.filter((id) => ids.includes(id));
      expect(ids).toEqual(expected);
    }
  });
});

describe('a search that matched nothing', () => {
  it('says so, rather than returning an empty list that looks like a failure', () => {
    const nothing = localEnrichment('xylophone', DegradedReason.offline);
    const { results, matchedNothing } = search(nothing);

    expect(matchedNothing).toBe(true);
    expect(results).toEqual([]);
  });
});

describe('ranking against a pocket (FR8, "Paying from")', () => {
  // A Groceries pocket with R60 left: the 10kg bag costs more than that, so
  // the budget-fit term — dead code until Shop passed a pocket — now moves it.
  const groceries = new Pocket({
    pocketId: 'pocket-groc',
    templateId: 'tpl-groc',
    name: 'Groceries',
    isEssential: true,
    colourIndex: 0,
    displayOrder: 0,
    allocated: Money.rands(1000),
    spent: Money.rands(940),
  });

  function searchFrom(pocket: Pocket | null) {
    const { db, close } = createTestDatabase();
    try {
      return runShopSearch(db, { query: 'mielie meal', enrichment: enriched, capCents: null, pocket, limit: ROOM });
    } finally {
      close();
    }
  }

  it('moves what the pocket cannot pay for below what it can', () => {
    const plain = searchFrom(null).results;
    const paying = searchFrom(groceries).results;

    expect(plain[0].ranked.offer.name).toBe('Maize Meal 10kg');
    // The bag is more than twice what Groceries has left, so it stops
    // winning. (A pack a few rand over can still lead: the budget term treats
    // up to a fifth over as a near miss, not a refusal.)
    const bag = paying.findIndex((r) => r.ranked.offer.name === 'Maize Meal 10kg');
    expect(bag).toBeGreaterThan(0);
    expect(paying[0].ranked.offer.price.cents).toBeLessThan(paying[bag].ranked.offer.price.cents);
  });

  it('says so in the row, naming the pocket (NFR9)', () => {
    const paying = searchFrom(groceries).results;
    const bag = paying.find((r) => r.ranked.offer.name === 'Maize Meal 10kg')!;

    expect(bag.ranked.exceedsPocket).toBe(true);
    expect(bag.reason).toMatch(/^More than Groceries has left · /);
  });
});

describe('defaultPayingPocket', () => {
  const pocket = (templateId: string, name: string, displayOrder: number, isEssential = false) =>
    new Pocket({ pocketId: null, templateId, name, isEssential, colourIndex: 0, displayOrder });
  const month = [pocket('tpl-fun', 'Takeaways', 0), pocket('tpl-groc', 'Groceries', 1, true), pocket('tpl-bus', 'Transport', 2, true)];

  it('is the one chosen last, while it is still in the month', () => {
    expect(defaultPayingPocket(month, 'tpl-bus')?.name).toBe('Transport');
  });

  it('falls back to the first essential pocket, then the first pocket', () => {
    expect(defaultPayingPocket(month, null)?.name).toBe('Groceries');
    expect(defaultPayingPocket(month, 'tpl-gone')?.name).toBe('Groceries');
    expect(defaultPayingPocket([pocket('tpl-fun', 'Takeaways', 0)], null)?.name).toBe('Takeaways');
    expect(defaultPayingPocket([], null)).toBeNull();
  });
});

describe('sponsored offers (FR9)', () => {
  it('are labelled first and ranked below an equal unpaid offer', () => {
    const { results } = search(enriched);
    const sponsored = results.find((r) => r.ranked.offer.priceId === 'prc-maize-meal-5kg-pick-n-pay-musgrave')!;
    const unpaid = results.find((r) => r.ranked.offer.priceId === 'prc-maize-meal-5kg-checkers-overport')!;

    expect(sponsored.reason).toMatch(/^Sponsored · /);
    expect(unpaid.reason).not.toMatch(/Sponsored/);
    // The demotion is ×0.55 on the final score, last and unconditional.
    expect(results.indexOf(sponsored)).toBeGreaterThan(results.indexOf(unpaid));
  });
});

describe('filters and sort (FR16)', () => {
  function searchWith(filters: Partial<ShopFilters>, enrichment: SearchEnrichment = enriched) {
    const { db, close } = createTestDatabase();
    try {
      return runShopSearch(db, {
        query: 'mielie meal',
        enrichment,
        capCents: null,
        filters: { ...NO_FILTERS, ...filters },
        limit: ROOM,
      });
    } finally {
      close();
    }
  }

  it('keeps only shops within the radius, measured from campus', () => {
    // Shoprite 1,2 km, Pick n Pay 1,3, the tuckshop 1,0; Checkers 2,1,
    // the spaza 2,2 and Boxer 2,4 are past 2 km.
    const { results } = searchWith({ radiusKm: 2 });
    const shops = new Set(results.map((r) => r.ranked.offer.retailerName));

    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.ranked.distanceKm <= 2)).toBe(true);
    expect(shops.has('Boxer Superstores CBD')).toBe(false);
    expect(shops.has('Shoprite Berea')).toBe(true);
  });

  it('keeps only the shops and aisles chosen', () => {
    const atShoprite = searchWith({ retailerIds: new Set(['ret-shoprite-berea']) }).results;
    expect(atShoprite.every((r) => r.ranked.offer.retailerId === 'ret-shoprite-berea')).toBe(true);

    const staples = searchWith({ categories: new Set(['Staples']) }).results;
    expect(staples.length).toBeGreaterThan(0);
    expect(staples.every((r) => r.ranked.offer.category === 'Staples')).toBe(true);
  });

  it('bands pack sizes: under 1, 1 to 5 inclusive, over 5', () => {
    const medium = searchWith({ packBand: PackBand.medium }).results.map((r) => r.ranked.offer.name);
    const large = searchWith({ packBand: PackBand.large }).results.map((r) => r.ranked.offer.name);

    expect(new Set(medium)).toEqual(new Set(['Maize Meal 2.5kg', 'Maize Meal 5kg']));
    expect(new Set(large)).toEqual(new Set(['Maize Meal 10kg']));
  });

  it('sorts by distance or shelf price when asked, and by value otherwise', () => {
    const nearest = searchWith({ sort: ShopSort.nearest }).results.map((r) => r.ranked.distanceKm);
    const cheapest = searchWith({ sort: ShopSort.price }).results.map((r) => r.ranked.offer.price.cents);

    expect(nearest).toEqual([...nearest].sort((a, b) => a - b));
    expect(cheapest).toEqual([...cheapest].sort((a, b) => a - b));
    expect(searchWith({}).results[0].ranked.offer.name).toBe('Maize Meal 10kg');
  });

  it('says which filter emptied the results, rather than that nothing matched', () => {
    const small = searchWith({ packBand: PackBand.small });
    expect(small.results).toEqual([]);
    expect(small.matchedNothing).toBe(false);
    expect(small.filteredOutBy).toBe(SearchFilter.packSize);

    const far = searchWith({ radiusKm: 2, retailerIds: new Set(['ret-boxer-superstores-cbd']) });
    expect(far.filteredOutBy).not.toBeNull();
  });

  it('counts the groups that narrow, not the sort', () => {
    expect(activeFilterCount(NO_FILTERS)).toBe(0);
    expect(activeFilterCount({ ...NO_FILTERS, sort: ShopSort.price })).toBe(0);
    expect(activeFilterCount({ ...NO_FILTERS, radiusKm: 5, packBand: PackBand.large })).toBe(2);
  });
});

describe('word matches, then Related', () => {
  /** What the function answered for "noodles" on the handset: the word, and its aisle. */
  const noodles: SearchEnrichment = {
    terms: ['noodles'],
    categories: ['Staples'],
    note: 'Noodles are a quick, versatile staple.',
    source: 'edge',
    degradedReason: null,
  };

  function searchFor(query: string, enrichment: SearchEnrichment) {
    const { db, close } = createTestDatabase();
    try {
      return runShopSearch(db, { query, enrichment, capCents: null, limit: ROOM });
    } finally {
      close();
    }
  }

  it('never puts maize meal above anything "noodles" matched', () => {
    const { results } = searchFor('noodles', noodles);
    const words = results.filter((r) => !r.related);
    const maize = results.filter((r) => r.ranked.offer.name.startsWith('Maize Meal'));

    expect(words.length).toBeGreaterThan(0);
    expect(words.every((r) => r.ranked.offer.name.startsWith('Instant Noodles'))).toBe(true);
    expect(maize.length).toBeGreaterThan(0);
    expect(maize.every((r) => r.related)).toBe(true);
    const lastWord = results.findLastIndex((r) => !r.related);
    const firstMaize = results.findIndex((r) => r.ranked.offer.name.startsWith('Maize Meal'));
    expect(firstMaize).toBeGreaterThan(lastWord);
  });

  it('brings the aisle in when the words found fewer than three products, as the lower tier', () => {
    const { results } = searchFor('noodles', noodles);
    const firstRelated = results.findIndex((r) => r.related);

    expect(new Set(results.filter((r) => !r.related).map((r) => r.ranked.offer.productId)).size).toBeLessThan(3);
    expect(firstRelated).toBeGreaterThan(0);
    // One boundary: every word match, then every aisle row.
    expect(results.slice(firstRelated).every((r) => r.related)).toBe(true);
  });

  it('leaves the aisle out when the words found enough', () => {
    // Maize meal comes in three sizes: three products, so the aisle pass does not run.
    expect(search(enriched).results.some((r) => r.related)).toBe(false);
  });

  it('compares "cheapest" among the word matches only, and gives aisle rows no comparison', () => {
    const { results } = searchFor('noodles', noodles);
    const words = results.filter((r) => !r.related);
    const perKg = (r: (typeof results)[number]) => r.ranked.offer.unitPrice!.amount.cents;
    const cheapestWord = Math.min(...words.map(perKg));

    // Maize meal is far cheaper per kg than any noodles, and does not count:
    // every word row is measured against the cheapest noodles.
    for (const row of words) {
      expect(row.reason).toMatch(
        perKg(row) === cheapestWord
          ? /^Cheapest per kg within /
          : new RegExp(`^${new Money(perKg(row) - cheapestWord).format()} per kg more than the cheapest · `)
      );
    }
    expect(results.filter((r) => r.related).every((r) => !/cheapest/i.test(r.reason))).toBe(true);
    const maize10 = results.find((r) => r.ranked.offer.name === 'Maize Meal 10kg');
    expect(maize10?.reason.startsWith(`${Money.rands(12).format()} per kg · `)).toBe(true);
  });

  it('still answers "mielie meal" with the 10kg bag at Boxer CBD, R12,00 a kg, first', () => {
    for (const enrichment of [enriched, degraded]) {
      const [first] = search(enrichment).results;
      expect(first.related).toBe(false);
      expect(first.ranked.offer.name).toBe('Maize Meal 10kg');
      expect(first.ranked.offer.retailerName).toBe('Boxer Superstores CBD');
      expect(first.ranked.offer.unitPrice?.amount).toEqual(Money.rands(12));
      expect(first.ranked.offer.unitPrice?.unit).toBe('KG');
    }
  });
});
