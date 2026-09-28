/**
 * Summaries of timing samples, for the NFR figures.
 *
 * Median and 95th percentile rather than a mean: a phone that pauses for a
 * garbage collection once in twenty runs has a mean that describes no run at
 * all, and the p95 is the run a student actually notices. Nearest-rank
 * percentiles, so every reported figure is one that really happened.
 */

export interface Summary {
  readonly n: number;
  readonly median: number;
  readonly p95: number;
  readonly min: number;
  readonly max: number;
}

/** The nearest-rank percentile of already-sorted samples. */
function nearestRank(sorted: readonly number[], percentile: number): number {
  const rank = Math.ceil((percentile / 100) * sorted.length);
  return sorted[Math.min(sorted.length, Math.max(1, rank)) - 1];
}

export function summarise(samples: readonly number[]): Summary | null {
  if (samples.length === 0) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  return {
    n: sorted.length,
    median: nearestRank(sorted, 50),
    p95: nearestRank(sorted, 95),
    min: sorted[0],
    max: sorted[sorted.length - 1],
  };
}

/**
 * "84 ms (p95 120 ms, n 20)": whole milliseconds, except under ten, where one
 * decimal is kept — rounding a real 0.4 ms save to "0 ms" would report work
 * that did not happen.
 */
export function describe(summary: Summary | null): string {
  if (summary === null) return 'no samples';
  const ms = (value: number) => `${value < 10 ? value.toFixed(1) : Math.round(value)} ms`;
  return `${ms(summary.median)} (p95 ${ms(summary.p95)}, n ${summary.n})`;
}

/**
 * NFR2's targets, from the SFEN301 deck: search under 500 ms, local database
 * retrievals under 300 ms. Supplied 2026-09-28; until then the figures were
 * reported raw. Writes, migration and cold start have no target in the deck,
 * and get none here.
 */
export const NFR2_TARGETS_MS = { search: 500, localRead: 300 } as const;

/**
 * Against a target, by the p95 rather than the median: a figure most runs
 * beat is not the figure a student notices. Null with nothing to judge.
 */
export function verdictFor(p95: number | null, targetMs: number): 'under' | 'over' | null {
  if (p95 === null) return null;
  return p95 < targetMs ? 'under' : 'over';
}
