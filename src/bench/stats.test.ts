import { describe as group, expect, it } from 'vitest';

import { describe, summarise, verdictFor } from './stats';

group('summarise', () => {
  it('is null with nothing to summarise', () => {
    expect(summarise([])).toBeNull();
    expect(describe(null)).toBe('no samples');
  });

  it('reports nearest-rank median and p95, which are always real samples', () => {
    const samples = Array.from({ length: 20 }, (_, i) => i + 1); // 1..20
    expect(summarise(samples)).toEqual({ n: 20, median: 10, p95: 19, min: 1, max: 20 });
  });

  it('is not moved by the order samples arrive in', () => {
    expect(summarise([30, 10, 20])).toEqual(summarise([10, 20, 30]));
    expect(summarise([30, 10, 20])!.median).toBe(20);
  });

  it('lets one slow run show in the p95 without dragging the median', () => {
    const summary = summarise([...Array(19).fill(50), 900])!;
    expect(summary.median).toBe(50);
    expect(summary.p95).toBe(50);
    expect(summary.max).toBe(900);
    expect(describe(summary)).toBe('50 ms (p95 50 ms, n 20)');
  });

  it('keeps a decimal under ten milliseconds rather than rounding to zero', () => {
    expect(describe(summarise([0.42, 0.5, 12.6]))).toBe('0.5 ms (p95 13 ms, n 3)');
  });
});

group('NFR2 verdicts', () => {
  it('judge by the p95, strictly under the target', () => {
    expect(verdictFor(499, 500)).toBe('under');
    expect(verdictFor(500, 500)).toBe('over');
    expect(verdictFor(null, 500)).toBeNull();
  });
});
