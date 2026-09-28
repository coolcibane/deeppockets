import { describe, expect, it } from 'vitest';

import { PackUnit } from '../domain/models/enums';
import { MatchKind } from '../domain/rules/productSearch';
import {
  catalogueCategories,
  catalogueSize,
  searchCatalogue,
} from './catalogue';
import { createTestDatabase } from './testing/nodeSqliteClient';

/**
 * The catalogue ships in a migration, so every one of these runs against the
 * rows a handset will actually have — not a fixture standing in for them.
 */
function open() {
  return createTestDatabase();
}

describe('the catalogue the migration ships', () => {
  it('is there before anyone has searched', () => {
    const { db, close } = open();
    // 75 since the Scientific Calculator was reconciled from the server's seed (0007).
    expect(catalogueSize(db)).toBe(75);
    close();
  });

  it('names the aisles a query can filter on', () => {
    const { db, close } = open();
    expect(catalogueCategories(db)).toEqual([
      'Bakery',
      'Beverages',
      'Cooking',
      'Dairy',
      'Produce',
      'Protein',
      'Staples',
      'Stationery',
      'Toiletries',
    ]);
    close();
  });

  it('prices one product at more than one shop', () => {
    const { db, close } = open();
    const { offers } = searchCatalogue(db, ['maize meal']);
    const tenKg = offers.filter((o) => o.name === 'Maize Meal 10kg');

    expect(tenKg.length).toBeGreaterThan(1);
    expect(new Set(tenKg.map((o) => o.retailerName)).size).toBe(tenKg.length);
    close();
  });
});

describe('what a search finds', () => {
  it('finds a product by its own words', () => {
    const { db, close } = open();
    const { offers, matches } = searchCatalogue(db, ['maize meal']);

    expect(offers.length).toBeGreaterThan(0);
    expect(offers.every((o) => o.name.toLowerCase().includes('maize'))).toBe(true);
    expect(matches[0].kind).toBe(MatchKind.fullText);
    close();
  });

  it('finds the packet when the student typed the everyday word', () => {
    // The whole point of the synonym table and of the enrichment above it:
    // nothing in the catalogue says "mielie".
    const { db, close } = open();
    const { offers } = searchCatalogue(db, ['mielie', 'maize']);

    expect(offers.some((o) => o.name.includes('Maize Meal'))).toBe(true);
    close();
  });

  it('falls through to fuzzy when the word was mistyped', () => {
    const { db, close } = open();
    const { offers, matches } = searchCatalogue(db, ['wahsing powder']);

    expect(offers.some((o) => o.name.includes('Washing Powder'))).toBe(true);
    expect(matches.some((m) => m.kind === MatchKind.fuzzy)).toBe(true);
    close();
  });

  it('finds an aisle by name through full text, not the category pass', () => {
    // `search_text` is name + brand + category, so an aisle's own name is
    // already in the index. The category pass would only re-find these rows
    // with weaker evidence.
    const { db, close } = open();
    const { offers, matches } = searchCatalogue(db, ['stationery']);

    expect(offers.length).toBeGreaterThan(0);
    expect(offers.every((o) => o.category === 'Stationery')).toBe(true);
    expect(matches.every((m) => m.kind === MatchKind.fullText)).toBe(true);
    close();
  });

  it('pours in an aisle the enrichment named when the words found little', () => {
    const { db, close } = open();
    const { offers, matches } = searchCatalogue(db, ['something to write with'], ['Stationery']);

    expect(matches.some((m) => m.kind === MatchKind.category)).toBe(true);
    expect(offers.some((o) => o.category === 'Stationery')).toBe(true);
    close();
  });

  it('leaves a precise query alone, however many aisles were named', () => {
    // The local path passes no categories at all; the enriched path passes
    // some, and a query that already found its product must not be widened.
    const { db, close } = open();
    const precise = searchCatalogue(db, ['maize meal'], ['Staples']);

    expect(precise.matches.every((m) => m.kind !== MatchKind.category)).toBe(true);
    close();
  });

  it('scores a product that matched every term above one that matched one', () => {
    const { db, close } = open();
    const { textScores } = searchCatalogue(db, ['maize', 'meal']);
    const maize = textScores['prd-maize-meal-10kg'];
    const soup = textScores['prd-soup-powder-50g'];

    expect(maize).toBeGreaterThan(0);
    if (soup !== undefined) expect(maize).toBeGreaterThan(soup);
    close();
  });

  it('is empty rather than everything when nothing matches', () => {
    const { db, close } = open();
    const { offers, matches } = searchCatalogue(db, ['xylophone']);

    expect(offers).toEqual([]);
    expect(matches).toEqual([]);
    close();
  });

  it('asks the database nothing when there are no terms', () => {
    const { db, close } = open();
    expect(searchCatalogue(db, []).offers).toEqual([]);
    expect(searchCatalogue(db, ['  ', '']).offers).toEqual([]);
    close();
  });

  it('does not let a wildcard in a term match everything', () => {
    const { db, close } = open();
    expect(searchCatalogue(db, ['%']).offers).toEqual([]);
    expect(searchCatalogue(db, ['_']).offers).toEqual([]);
    close();
  });
});

describe('an offer as the rules see it', () => {
  it('carries the unit price the whole feature exists to compute', () => {
    const { db, close } = open();
    const { offers } = searchCatalogue(db, ['maize meal']);
    const tenKg = offers.find((o) => o.name === 'Maize Meal 10kg')!;
    const small = offers.find((o) => o.name === 'Maize Meal 2.5kg')!;

    expect(tenKg.unitPrice!.unit).toBe(PackUnit.kg);
    expect(tenKg.hasComparableUnitPrice).toBe(true);

    // The seed's own check: the 10kg bag costs the most and is the cheapest
    // per kilogram. If this ever inverts, the feature is lying.
    expect(tenKg.price.gt(small.price)).toBe(true);
    expect(tenKg.unitPrice!.amount.lt(small.unitPrice!.amount)).toBe(true);
    close();
  });

  it('knows where the shop is, so distance can be scored', () => {
    const { db, close } = open();
    const { offers } = searchCatalogue(db, ['maize meal']);

    for (const offer of offers) {
      expect(Number.isFinite(offer.location.latitude)).toBe(true);
      expect(offer.distanceKmFrom(offer.location)).toBe(0);
    }
    close();
  });

  it('says what a catalogue with no stock data can honestly say: all in stock', () => {
    const { db, close } = open();
    const { offers } = searchCatalogue(db, ['rice']);

    expect(offers.every((o) => o.inStock)).toBe(true);
    close();
  });

  it('reads the sponsored flag: the three demo offers, and nothing else (FR9)', () => {
    const { db, close } = open();
    const { offers } = searchCatalogue(db, ['maize meal', 'bread', 'milk', 'rice']);
    const sponsored = offers.filter((o) => o.isSponsored).map((o) => o.priceId).sort();

    expect(sponsored).toEqual([
      'prc-full-cream-milk-1l-checkers-overport',
      'prc-maize-meal-5kg-pick-n-pay-musgrave',
      'prc-white-bread-loaf-700g-pick-n-pay-musgrave',
    ]);
    close();
  });
});
