/**
 * The handset benchmarks, on a development machine. Opt-in, so the suite
 * stays quick:
 *
 *   BENCH=1 npx vitest run src/bench/local.bench.test.ts
 *
 * Runs `plan.ts` — the same work the phone runs — over the real data layer
 * and the real migrations on `node:sqlite` (`db/testing/nodeSqliteClient.ts`).
 * That is as close as a desk gets to a handset and is not a handset: a
 * laptop's CPU and storage are several times an entry-level Android's. These
 * figures are a floor and a regression check, never the NFR evidence, which is
 * Settings → Measure performance on the phone.
 *
 * Migration here is the harness's own migrator applying the journal's SQL,
 * not drizzle's expo migrator; the SQL, the catalogue's rows included, is the
 * same. The AI search path is not here: it is a network round trip, measured
 * from a phone's own connection.
 */

import { describe, expect, it, vi } from 'vitest';

vi.mock('../db/client', () => ({ newId: () => crypto.randomUUID(), DATABASE_NAME: 'bench.db' }));

import { createTestDatabase } from '../db/testing/nodeSqliteClient';
import { describe as describeSamples, summarise } from './stats';

const {
  ALLOCATION_RUNS,
  NFR2_TARGETS_MS,
  seedScaleCatalogue,
  timeScaleSearches,
  timeAllocationSaves,
  timeLocalReads,
  timeLocalSearches,
  timeOnboarding,
  verdictFor,
} = await import('./plan');

/**
 * `layout.shopResultLimit` in `theme/derived.ts`, repeated because the theme
 * pulls in reanimated and cannot load under vitest.
 */
const RESULT_LIMIT = 20;

/** Fresh installs and onboardings timed, so each has a median like the rest. */
const REPEATS = 10;

const now = () => performance.now();

describe.skipIf(!process.env.BENCH)('benchmarks on a development machine', () => {
  it('runs the handset plan', () => {
    const migration: number[] = [];
    for (let run = 0; run < REPEATS; run += 1) {
      const start = now();
      const fresh = createTestDatabase();
      migration.push(now() - start);
      fresh.close();
    }

    const bench = createTestDatabase();
    const onboarding: number[] = [];
    let month = timeOnboarding(bench.db, now);
    onboarding.push(month.ms);
    for (let run = 1; run < REPEATS; run += 1) {
      month = timeOnboarding(bench.db, now, `bench-student-${run}`);
      onboarding.push(month.ms);
    }
    const allocation = timeAllocationSaves(bench.db, now, month);
    const reads = timeLocalReads(bench.db, now, `bench-student-${REPEATS - 1}`);
    const local = timeLocalSearches(bench.db, now, RESULT_LIMIT);
    bench.close();
    const judged = (samples: number[], target: number) => {
      const summary = summarise(samples);
      return `${describeSamples(summary)} · ${verdictFor(summary?.p95 ?? null, target)} ${target} ms`;
    };

    console.log(
      [
        `Migration, fresh install: ${describeSamples(summarise(migration))}`,
        `Onboarding write: ${describeSamples(summarise(onboarding))}`,
        `Allocation save: ${describeSamples(summarise(allocation))}`,
        `Local reads: ${judged(reads, NFR2_TARGETS_MS.localRead)}`,
        `Search, local path: ${judged(local, NFR2_TARGETS_MS.search)}`,
      ].join('\n')
    );
    expect(allocation).toHaveLength(ALLOCATION_RUNS);
  });
});

/** NFR7, the same scale run as the phone's: `BENCH_SCALE=1`, since it takes seconds. */
describe.skipIf(!process.env.BENCH_SCALE)('at 100 000 products on a development machine', () => {
  it('runs the handset scale test', () => {
    const bench = createTestDatabase();
    const start = now();
    seedScaleCatalogue(bench.db);
    const seedMs = now() - start;
    const timed = timeScaleSearches(bench.db, now, RESULT_LIMIT);
    bench.close();
    const judged = (samples: number[]) => {
      const summary = summarise(samples);
      return `${describeSamples(summary)} · ${verdictFor(summary?.p95 ?? null, NFR2_TARGETS_MS.search)} ${NFR2_TARGETS_MS.search} ms`;
    };
    console.log(
      [
        `Scale catalogue built in ${Math.round(seedMs)} ms`,
        `Scale search, local path: ${judged(timed.queries)}`,
        `Scale search, misspelt: ${judged(timed.typo)}`,
        `Scale search, matching nothing: ${judged(timed.noMatch)}`,
      ].join('\n')
    );
    expect(timed.noMatch).toHaveLength(3);
  });
});
