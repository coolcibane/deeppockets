import { describe, expect, it } from 'vitest';

import { createTestDatabase } from '../../db/testing/nodeSqliteClient';
import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { expandQuery } from '../../domain/rules/productSearch';
import { DegradedReason, localEnrichment, type SearchEnrichment } from '../../lib/searchEnrich';
import { defaultPayingPocket, runShopSearch } from './shopSearch';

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
