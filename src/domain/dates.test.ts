import { describe, it, expect } from 'vitest';
import {
  AllowancePeriod,
  currentPeriodFor,
  dateOnly,
  daysBetween,
  daysElapsedIn,
  daysRemainingIn,
  daysUntil,
  firstFridayOf,
  nextPeriodAfter,
  periodDays,
} from './dates';

/** Local-midnight date. `month` is 1-based here, matching firstFridayOf. */
const d = (y: number, m: number, day: number) => new Date(y, m - 1, day);

describe('firstFridayOf', () => {
  it('returns the 1st when the month opens on a Friday', () => {
    // 1 May 2026 is a Friday
    expect(firstFridayOf(2026, 5)).toEqual(d(2026, 5, 1));
  });

  it('returns the 7th when the month opens on a Saturday', () => {
    // 1 August 2026 is a Saturday — the worst case
    expect(firstFridayOf(2026, 8)).toEqual(d(2026, 8, 7));
  });

  it('handles a month opening on a Sunday', () => {
    // 1 February 2026 is a Sunday
    expect(firstFridayOf(2026, 2)).toEqual(d(2026, 2, 6));
  });

  it('finds September 2026', () => {
    // 1 September 2026 is a Tuesday, so the first Friday is the 4th
    expect(firstFridayOf(2026, 9)).toEqual(d(2026, 9, 4));
  });

  it('always lands on a Friday, for every month across three years', () => {
    for (let year = 2025; year <= 2027; year++) {
      for (let month = 1; month <= 12; month++) {
        const friday = firstFridayOf(year, month);
        expect(friday.getDay()).toBe(5);
        expect(friday.getDate()).toBeGreaterThanOrEqual(1);
        expect(friday.getDate()).toBeLessThanOrEqual(7);
      }
    }
  });
});

describe('currentPeriodFor', () => {
  it('assigns a date after the first Friday to this month', () => {
    const period = currentPeriodFor(d(2026, 9, 20));
    expect(period.start).toEqual(d(2026, 9, 4));
    expect(period.end).toEqual(d(2026, 10, 1));
  });

  it('assigns a date before the first Friday to the previous month', () => {
    // 2 September 2026 is still August's money
    const period = currentPeriodFor(d(2026, 9, 2));
    expect(period.start).toEqual(d(2026, 8, 7));
    expect(period.end).toEqual(d(2026, 9, 3));
  });

  it('includes the payout day itself in the new period', () => {
    const period = currentPeriodFor(d(2026, 9, 4));
    expect(period.start).toEqual(d(2026, 9, 4));
  });

  it('crosses the year boundary backwards', () => {
    // 1 January 2026 is a Thursday, so January's first Friday is the 2nd
    const period = currentPeriodFor(d(2026, 1, 1));
    expect(period.start).toEqual(d(2025, 12, 5));
  });

  it('ignores the time of day', () => {
    const late = new Date(2026, 8, 20, 23, 50);
    const early = new Date(2026, 8, 20, 0, 10);
    expect(currentPeriodFor(late).equals(currentPeriodFor(early))).toBe(true);
  });
});

describe('period length', () => {
  it('is never assumed to be 30 days', () => {
    const lengths = new Set<number>();
    for (let month = 1; month <= 12; month++) {
      lengths.add(currentPeriodFor(firstFridayOf(2026, month)).lengthInDays);
    }
    for (const length of lengths) {
      expect(length).toBeGreaterThanOrEqual(28);
      expect(length).toBeLessThanOrEqual(35);
    }
    // more than one distinct length exists across a year
    expect(lengths.size).toBeGreaterThan(1);
  });

  it('counts a Friday-to-Thursday period inclusively as 28', () => {
    const period = new AllowancePeriod(d(2026, 5, 1), d(2026, 5, 28));
    expect(period.lengthInDays).toBe(28);
  });

  it('leaves no gap between consecutive periods', () => {
    const first = currentPeriodFor(d(2026, 9, 10));
    const second = nextPeriodAfter(first.start);
    expect(daysBetween(first.end, second.start)).toBe(1);
  });
});

describe('AllowancePeriod.contains', () => {
  const period = currentPeriodFor(d(2026, 9, 10));

  it('includes both endpoints', () => {
    expect(period.contains(period.start)).toBe(true);
    expect(period.contains(period.end)).toBe(true);
  });

  it('excludes the day before and after', () => {
    expect(period.contains(d(2026, 9, 3))).toBe(false);
    expect(period.contains(d(2026, 10, 2))).toBe(false);
  });
});

describe('nextPeriodAfter', () => {
  it('returns the following month period', () => {
    const next = nextPeriodAfter(d(2026, 9, 4));
    expect(next.start).toEqual(d(2026, 10, 2));
  });

  it('crosses the year boundary forwards', () => {
    const next = nextPeriodAfter(d(2026, 12, 4));
    expect(next.start).toEqual(firstFridayOf(2027, 1));
  });
});

describe('daysRemainingIn', () => {
  const period = currentPeriodFor(d(2026, 9, 10)); // 4 Sep .. 1 Oct

  it('counts today through the last day of the period', () => {
    // 24 September to 1 October, both counted: the money has 8 days to cover,
    // and payday, Friday 2 October, is 8 days away. (It said 7 until
    // 2026-09-30, when it counted only the days after today.)
    expect(daysRemainingIn(period, d(2026, 9, 24))).toBe(8);
  });

  it('is 1 on the final day — the whole balance is that day\'s — so velocity never divides by zero', () => {
    expect(daysRemainingIn(period, period.end)).toBe(1);
  });

  it('agrees with the days until payday on every day of the period', () => {
    const payday = new Date(period.end.getFullYear(), period.end.getMonth(), period.end.getDate() + 1);
    for (let i = 0; i < period.lengthInDays; i++) {
      const day = new Date(period.start.getFullYear(), period.start.getMonth(), period.start.getDate() + i);
      expect(daysRemainingIn(period, day), day.toDateString()).toBe(daysUntil(payday, day));
    }
  });

  it('floors at 1 past the end of the period', () => {
    expect(daysRemainingIn(period, d(2026, 10, 15))).toBe(1);
  });
});

describe('daysElapsedIn', () => {
  const period = currentPeriodFor(d(2026, 9, 10)); // 4 Sep .. 1 Oct

  it('counts the first day as 1, not 0', () => {
    expect(daysElapsedIn(period, period.start)).toBe(1);
  });

  it('counts inclusively', () => {
    expect(daysElapsedIn(period, d(2026, 9, 10))).toBe(7);
  });

  it('floors at 1 before the period opens', () => {
    expect(daysElapsedIn(period, d(2026, 8, 20))).toBe(1);
  });
});

describe('date helpers', () => {
  it('strips the time', () => {
    const stripped = dateOnly(new Date(2026, 8, 20, 23, 50, 12));
    expect(stripped).toEqual(d(2026, 9, 20));
  });

  it('measures whole days across a month boundary', () => {
    expect(daysBetween(d(2026, 9, 28), d(2026, 10, 2))).toBe(4);
  });

  it('returns a negative count when the second date is earlier', () => {
    expect(daysBetween(d(2026, 10, 2), d(2026, 9, 28))).toBe(-4);
  });
});

describe('periodDays (the hero\'s Per day meter, §7.1)', () => {
  // October 2026 opens on Friday the 2nd; November's first Friday is the 6th.
  const october = new AllowancePeriod(d(2026, 10, 2), d(2026, 11, 5));

  it('has one day for every day of the period, in order', () => {
    const days = periodDays(october, d(2026, 10, 14));
    expect(days).toHaveLength(35);
    expect(days[0].date).toEqual(d(2026, 10, 2));
    expect(days[34].date).toEqual(d(2026, 11, 5));
  });

  it('lights today, with the days gone before it and the days to come after', () => {
    const days = periodDays(october, new Date(2026, 9, 14, 21, 30));
    const today = days.findIndex((day) => day.state === 'today');
    expect(days[today].date).toEqual(d(2026, 10, 14));
    expect(days.slice(0, today).every((day) => day.state === 'gone')).toBe(true);
    expect(days.slice(today + 1).every((day) => day.state === 'toCome')).toBe(true);
    expect(days.filter((day) => day.state === 'today')).toHaveLength(1);
  });

  it('starts each calendar week on a Monday, and never marks the first day', () => {
    const days = periodDays(october, d(2026, 10, 2));
    const mondays = days.filter((day) => day.startsWeek).map((day) => day.date.getDate());
    expect(mondays).toEqual([5, 12, 19, 26, 2]);
    expect(days[0].startsWeek).toBe(false);
    expect(days[0].state).toBe('today');
  });
});
