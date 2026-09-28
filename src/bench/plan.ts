/**
 * What the benchmarks run — one plan, two harnesses.
 *
 * `benchmarks.ts` runs it on the handset over expo-sqlite;
 * `local.bench.test.ts` runs it on a development machine over node:sqlite.
 * Both call these, so a handset figure and a desk figure are the same work on
 * different hardware and can be read side by side. Kept free of expo and theme
 * imports for that reason: vitest has to be able to load it.
 */

import { runShopSearch } from '../components/shop/shopSearch';
import { saveAllocation } from '../db/budget';
import { goalViewsFor } from '../db/goals';
import { liveLinesFor } from '../db/ledger';
import { listsFor } from '../db/lists';
import { currentAllowanceFor, pocketsIn } from '../db/pockets';
import { outboxCounts } from '../db/syncOutbox';
import { writeOnboarding, type OnboardingResult } from '../db/onboarding';
import { product, productPrice, retailer } from '../db/schema';
import type { Database } from '../db/types';
import { Money } from '../domain/money';
import { localEnrichment } from '../lib/searchEnrich';

export { NFR2_TARGETS_MS, verdictFor } from './stats';

/** A monotonic clock in milliseconds. */
export type Clock = () => number;

/** Enough runs for a p95 that is not just the slowest run. */
export const ALLOCATION_RUNS = 20;

/** Queries a student in res actually types, the demo query first. */
export const BENCH_QUERIES = [
  'mielie meal',
  'bread',
  'amasi',
  'rice',
  'washing powder',
  'polony',
  'eggs',
  'sugar',
] as const;

/** Each query this many times on the local path, which costs nothing to repeat. */
export const LOCAL_SEARCH_REPEATS = 3;

/** Each kind of local read this many times. */
export const LOCAL_READ_RUNS = 20;

/** The month onboarding writes: the five pockets onboarding suggests, R3 000. */
function onboardBench(db: Database, userId: string): OnboardingResult {
  return writeOnboarding(db, {
    userId,
    displayName: 'Bench',
    pinHash: 'bench',
    biometricEnabled: false,
    pockets: [
      { name: 'Groceries', iconKey: 'shopping-basket', colourIndex: 0, essential: true },
      { name: 'Transport', iconKey: 'bus', colourIndex: 3, essential: true },
      { name: 'Data', iconKey: 'signal', colourIndex: 1, essential: false },
      { name: 'Toiletries', iconKey: 'spray-can', colourIndex: 7, essential: false },
      { name: 'Savings', iconKey: 'piggy-bank', colourIndex: 6, essential: false },
    ],
    amount: Money.rands(3000),
  });
}

/** The onboarding transaction, timed, and the month it wrote. */
export function timeOnboarding(
  db: Database,
  now: Clock,
  userId = 'bench-student'
): OnboardingResult & { ms: number } {
  const start = now();
  const month = onboardBench(db, userId);
  return { ...month, ms: now() - start };
}

/** `saveAllocation` as Allocate calls it, `ALLOCATION_RUNS` times. */
export function timeAllocationSaves(db: Database, now: Clock, month: OnboardingResult): number[] {
  const { allowanceId, templateIds } = month;
  const samples: number[] = [];
  for (let run = 0; run < ALLOCATION_RUNS; run += 1) {
    // A real change each time: R50 moved round the pockets, as a stepper
    // press moves it, so no run is a write of what is already there.
    const shift = (run % templateIds.length) * 5000;
    const entries = templateIds.map((templateId, index) => ({
      templateId,
      amount: new Money(
        60000 + (index === 0 ? shift : 0) - (index === templateIds.length - 1 ? shift : 0)
      ),
    }));
    const start = now();
    saveAllocation(db, { allowanceId, entries });
    samples.push(now() - start);
  }
  return samples;
}

/** What Shop does with no signal, every query `LOCAL_SEARCH_REPEATS` times. */
export function timeLocalSearches(db: Database, now: Clock, resultLimit: number): number[] {
  const samples: number[] = [];
  for (let repeat = 0; repeat < LOCAL_SEARCH_REPEATS; repeat += 1) {
    for (const query of BENCH_QUERIES) {
      const start = now();
      runShopSearch(db, {
        query,
        enrichment: localEnrichment(query),
        capCents: null,
        limit: resultLimit,
      });
      samples.push(now() - start);
    }
  }
  return samples;
}

/**
 * NFR2's local database retrievals: the reads the screens make, each
 * `LOCAL_READ_RUNS` times — Home's month and pockets, a pocket's lines, the
 * Lists tab, the goals, and the sync pill's recount — as one set of samples.
 */
export function timeLocalReads(db: Database, now: Clock, userId: string, asOf: Date = new Date()): number[] {
  const samples: number[] = [];
  const time = (read: () => unknown) => {
    const start = now();
    read();
    samples.push(now() - start);
  };
  const month = currentAllowanceFor(db, userId, asOf);
  const firstPocket = month === null ? null : (pocketsIn(db, month.allowanceId)[0]?.pocketId ?? null);
  for (let run = 0; run < LOCAL_READ_RUNS; run += 1) {
    time(() => {
      const current = currentAllowanceFor(db, userId, asOf);
      if (current !== null) pocketsIn(db, current.allowanceId);
    });
    if (firstPocket !== null) time(() => liveLinesFor(db, firstPocket));
    time(() => listsFor(db, userId, asOf));
    time(() => goalViewsFor(db, userId));
    time(() => outboxCounts(db, userId));
  }
  return samples;
}

/** NFR7: the deck's "100 000+ SKUs", as a scale test. */
export const SCALE_SKUS = 100_000;

const SCALE_WORDS = [
  'rice', 'maize meal', 'bread', 'sugar', 'milk', 'eggs', 'soap', 'polony', 'amasi', 'beans',
  'cooking oil', 'cake flour', 'tea', 'coffee', 'pasta', 'juice', 'washing powder',
  'peanut butter', 'tinned fish', 'chicken',
] as const;
const SCALE_AISLES = ['Staples', 'Bakery', 'Dairy', 'Household', 'Meat', 'Pantry', 'Drinks'] as const;

/**
 * Fills a scratch database's catalogue to `count` more products, one current
 * price each at the shops it already has. The worst case for the fuzzy pass:
 * every product carries a word no other product has, so remembering a word's
 * score across products (`fuzzyScorer`) buys nothing and the scan does all
 * its work. Never run against the student's own database.
 */
export function seedScaleCatalogue(db: Database, count: number = SCALE_SKUS): void {
  const shops = db.select({ id: retailer.retailerId }).from(retailer).all().map((row) => row.id);
  if (shops.length === 0) throw new Error('the scratch catalogue has no shops to price at');
  db.transaction((tx) => {
    for (let from = 0; from < count; from += 500) {
      const products = [];
      const prices = [];
      for (let i = from; i < Math.min(count, from + 500); i += 1) {
        const size = 1 + (i % 10);
        const aisle = SCALE_AISLES[i % SCALE_AISLES.length];
        const unique = `${(i * 7919).toString(36)}x${(i % 31).toString(36)}q`;
        const name = `Brand${i % 997} ${SCALE_WORDS[i % SCALE_WORDS.length]} ${unique} ${size}kg`;
        products.push({
          productId: `scale-${i}`,
          name,
          brand: `Brand${i % 997}`,
          category: aisle,
          packSize: size,
          packUnit: 'KG',
          searchText: `${name} ${aisle}`.toLowerCase(),
          canonicalKey: `scale-${i}`,
        });
        prices.push({
          priceId: `scale-price-${i}`,
          productId: `scale-${i}`,
          retailerId: shops[i % shops.length],
          priceCents: 1000 + (i % 5000),
          observedAt: 0,
          isCurrent: true,
        });
      }
      tx.insert(product).values(products).run();
      tx.insert(productPrice).values(prices).run();
    }
  });
}

/** The misspelling the scale test times: the demo query, typed wrong. */
export const SCALE_TYPO = 'mielie meel';
/** A query nothing matches, which makes the fuzzy pass read every product. */
export const SCALE_NO_MATCH = 'xylophone';

/**
 * NFR7's search times against the scaled catalogue: the bench queries once
 * each, then a misspelling and a query that matches nothing, three times each.
 */
export function timeScaleSearches(
  db: Database,
  now: Clock,
  resultLimit: number
): { queries: number[]; typo: number[]; noMatch: number[] } {
  const time = (query: string) => {
    const start = now();
    runShopSearch(db, { query, enrichment: localEnrichment(query), capCents: null, limit: resultLimit });
    return now() - start;
  };
  return {
    queries: BENCH_QUERIES.map(time),
    typo: [0, 1, 2].map(() => time(SCALE_TYPO)),
    noMatch: [0, 1, 2].map(() => time(SCALE_NO_MATCH)),
  };
}
