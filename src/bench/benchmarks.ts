/**
 * The NFR benchmarks, run on the handset itself.
 *
 * Every figure here is measured on the phone that runs it, against a scratch
 * database made for the run and deleted after — never the student's own, so a
 * run cannot move a figure on their Home or queue a row for sync.
 *
 * # What is measured
 *
 * - **Migration** — a fresh database brought to the current schema by the
 *   migrator the app runs at startup: every migration in the journal, the
 *   catalogue's 415 rows included. What a first install costs.
 * - **Onboarding write** — the one transaction that turns onboarding's five
 *   steps into a month.
 * - **Allocation save** — `saveAllocation`, validation and write, as Allocate
 *   calls it, `ALLOCATION_RUNS` times with the split changing each time.
 * - **Local reads** — NFR2's "local database retrievals": Home's month, a
 *   pocket's lines, the Lists tab, the goals and the sync pill's recount.
 * - **Search, local path** — the synonym expansion and the three-pass
 *   catalogue search with ranking and reasons: what Shop does with no signal.
 * - **Search, AI path** — the same, after the `search-enrich` round trip: what
 *   Shop does online. Each query once, since each costs a model call. A query
 *   that came back from the fallback is counted separately rather than hidden
 *   in the figure, because it did not measure what it says.
 *
 * The work itself is `plan.ts`, shared with the development-machine run.
 *
 * Cold start is not run here — it cannot be, from inside a running app. It is
 * stamped on every launch (`startupTiming.ts`) and read off the same screen.
 */

import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import * as SQLite from 'expo-sqlite';

import { runShopSearch } from '@/components/shop/shopSearch';
import migrations from '@/db/migrations/migrations';
import { schema } from '@/db/schema';
import type { Database } from '@/db/types';
import { PIN_ITERATIONS, derivePinHash, matchesPinHash } from '@/lib/pinHash';
import { enrichSearch } from '@/lib/searchEnrich';
import { layout } from '@/theme';
import {
  BENCH_QUERIES,
  SCALE_SKUS,
  seedScaleCatalogue,
  timeAllocationSaves,
  timeLocalReads,
  timeLocalSearches,
  timeOnboarding,
  timeScaleSearches,
} from './plan';
import { summarise, type Summary } from './stats';

declare const nativePerformanceNow: (() => number) | undefined;

const now = (): number =>
  typeof nativePerformanceNow === 'function' ? nativePerformanceNow() : performance.now();

/** Shop's own result limit, so this runs exactly what Shop runs. */
const RESULT_LIMIT = layout.shopResultLimit;

export interface BenchResults {
  readonly ranAt: number;
  readonly migrationMs: number;
  readonly onboardingMs: number;
  readonly allocationSave: Summary | null;
  /** NFR2's local database retrievals: five kinds of read the screens make. */
  readonly localReads: Summary | null;
  readonly localSearch: Summary | null;
  readonly aiSearch: Summary | null;
  /** AI-path queries that fell back to local and so did not measure the AI path. */
  readonly aiFallbacks: number;
  /**
   * NFR4: one PIN check (salted PBKDF2 at `PIN_ITERATIONS`), which the lock
   * runs on every cold start. No target in the deck; this is what tunes the
   * iteration count.
   */
  readonly pinCheck: Summary | null;
  readonly pinIterations: number;
}

export async function runBenchmarks(onStep: (step: string) => void): Promise<BenchResults> {
  const name = `bench-${Date.now()}.db`;
  const client = SQLite.openDatabaseSync(name);
  try {
    client.execSync('PRAGMA foreign_keys = ON;');
    const db = drizzle(client, { schema }) as Database;

    onStep('Migrating a fresh database');
    const start = now();
    await migrate(db, migrations);
    const migrationMs = now() - start;

    onStep('Writing an onboarded month');
    const month = timeOnboarding(db, now);

    onStep('Saving allocations');
    const allocation = timeAllocationSaves(db, now, month);

    onStep('Reading the month back');
    const reads = timeLocalReads(db, now, 'bench-student');

    onStep('Searching with no signal');
    const local = timeLocalSearches(db, now, RESULT_LIMIT);

    onStep('Checking a PIN');
    const salt = new Uint8Array(16).fill(1);
    const stored = await derivePinHash('0000', salt);
    const pinChecks: number[] = [];
    for (let run = 0; run < 3; run += 1) {
      const started = now();
      await matchesPinHash('0000', stored);
      pinChecks.push(now() - started);
    }

    onStep('Searching with the AI step');
    const ai: number[] = [];
    let aiFallbacks = 0;
    for (const query of BENCH_QUERIES) {
      const started = now();
      const enrichment = await enrichSearch({ query, budgetCapCents: null });
      runShopSearch(db, { query, enrichment, capCents: null, limit: RESULT_LIMIT });
      const elapsed = now() - started;
      if (enrichment.source === 'edge') ai.push(elapsed);
      else aiFallbacks += 1;
    }

    return {
      ranAt: Date.now(),
      migrationMs,
      onboardingMs: month.ms,
      allocationSave: summarise(allocation),
      localReads: summarise(reads),
      localSearch: summarise(local),
      aiSearch: summarise(ai),
      aiFallbacks,
      pinCheck: summarise(pinChecks),
      pinIterations: PIN_ITERATIONS,
    };
  } finally {
    client.closeSync();
    try {
      SQLite.deleteDatabaseSync(name);
    } catch {
      // A scratch file left behind costs a little space and nothing else.
    }
  }
}

export interface ScaleResults {
  readonly ranAt: number;
  readonly skus: number;
  readonly seedMs: number;
  readonly queries: Summary | null;
  readonly typo: Summary | null;
  readonly noMatch: Summary | null;
}

/**
 * NFR7 on the phone: a scratch database with the catalogue grown to
 * `SCALE_SKUS` more products (the fuzzy pass's worst case), and Shop's local
 * search timed against it. Slow on purpose — building the catalogue takes a
 * while — so it is its own button. The scratch file is deleted after.
 */
export async function runScaleBenchmark(onStep: (step: string) => void): Promise<ScaleResults> {
  const name = `bench-scale-${Date.now()}.db`;
  const client = SQLite.openDatabaseSync(name);
  try {
    client.execSync('PRAGMA foreign_keys = ON;');
    const db = drizzle(client, { schema }) as Database;
    await migrate(db, migrations);

    onStep(`Building ${SCALE_SKUS.toLocaleString('en-ZA')} products`);
    // A frame for the label to draw before the long synchronous build.
    await new Promise((resolve) => setTimeout(resolve, 50));
    const start = now();
    seedScaleCatalogue(db);
    const seedMs = now() - start;

    onStep('Searching them');
    await new Promise((resolve) => setTimeout(resolve, 50));
    const timed = timeScaleSearches(db, now, RESULT_LIMIT);
    return {
      ranAt: Date.now(),
      skus: SCALE_SKUS,
      seedMs,
      queries: summarise(timed.queries),
      typo: summarise(timed.typo),
      noMatch: summarise(timed.noMatch),
    };
  } finally {
    client.closeSync();
    try {
      SQLite.deleteDatabaseSync(name);
    } catch {
      // A scratch file left behind costs space and nothing else.
    }
  }
}
