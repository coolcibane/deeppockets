/**
 * Period date maths.
 *
 * NSFAS pays on the first Friday of the month. A period therefore runs from
 * that Friday to the day before the next month's first Friday, which makes it
 * 28 to 35 days long. Nothing in this app may assume 30 — spend velocity
 * divides by the real number of days left, or it lies to the student.
 *
 * All dates here are local-time midnights built with `new Date(y, m, d)`.
 * Day differences go through `daysBetween`, which normalises to UTC before
 * subtracting so a daylight-saving shift can never produce a 23- or 25-hour
 * "day". South Africa does not observe DST, but testers and CI may not be in
 * South Africa.
 */

/** Strips the time. Every comparison in this file works on whole days, so a
 * spend at 23:50 does not count as a different day from one at 00:10. */
export function dateOnly(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Whole days from `a` to `b`, DST-safe. Negative when `b` precedes `a`. */
export function daysBetween(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / 86_400_000);
}

function isoDate(d: Date): string {
  const y = d.getFullYear().toString().padStart(4, '0');
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** One allowance period: a first Friday, and the day before the next one. */
export class AllowancePeriod {
  /** The first Friday. Money arrives on this date. */
  readonly start: Date;

  /** The last day of the period, inclusive. The day before the next first
   * Friday. */
  readonly end: Date;

  constructor(start: Date, end: Date) {
    this.start = dateOnly(start);
    this.end = dateOnly(end);
  }

  /** Inclusive of both ends, so a Friday-to-Thursday period is 28. */
  get lengthInDays(): number {
    return daysBetween(this.start, this.end) + 1;
  }

  contains(date: Date): boolean {
    const day = dateOnly(date);
    return day >= this.start && day <= this.end;
  }

  equals(other: AllowancePeriod): boolean {
    return (
      this.start.getTime() === other.start.getTime() &&
      this.end.getTime() === other.end.getTime()
    );
  }

  toString(): string {
    return `AllowancePeriod(${isoDate(this.start)} .. ${isoDate(this.end)})`;
  }
}

/**
 * The first Friday of the given month. `month` is 1-based, unlike the JS Date
 * constructor — callers think in calendar months, not array indices.
 *
 * Worst case is a month starting on a Saturday, where the first Friday is the
 * 7th. Best case is a month starting on a Friday, where it is the 1st.
 */
export function firstFridayOf(year: number, month: number): Date {
  const firstOfMonth = new Date(year, month - 1, 1);
  // Date.getDay() is 0 for Sunday through 6 for Saturday; Friday is 5.
  // Adding 7 before the modulo keeps the result non-negative for every
  // starting weekday without a branch.
  const offset = (5 - firstOfMonth.getDay() + 7) % 7;
  return new Date(year, month - 1, 1 + offset);
}

function monthAfter(year: number, month: number): { year: number; month: number } {
  return month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
}

function monthBefore(year: number, month: number): { year: number; month: number } {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

function periodStartingAt(start: Date): AllowancePeriod {
  const next = monthAfter(start.getFullYear(), start.getMonth() + 1);
  const nextStart = firstFridayOf(next.year, next.month);
  const end = new Date(
    nextStart.getFullYear(),
    nextStart.getMonth(),
    nextStart.getDate() - 1
  );
  return new AllowancePeriod(start, end);
}

/**
 * The period `date` falls in.
 *
 * A date earlier in the month than its own first Friday belongs to the period
 * that opened in the previous month — 2 September is still August's money if
 * September's first Friday is the 5th.
 */
export function currentPeriodFor(date: Date): AllowancePeriod {
  const day = dateOnly(date);
  let start = firstFridayOf(day.getFullYear(), day.getMonth() + 1);
  if (day < start) {
    const previous = monthBefore(day.getFullYear(), day.getMonth() + 1);
    start = firstFridayOf(previous.year, previous.month);
  }
  return periodStartingAt(start);
}

/** The period that follows the one starting at `periodStart`. */
export function nextPeriodAfter(periodStart: Date): AllowancePeriod {
  const start = dateOnly(periodStart);
  const next = monthAfter(start.getFullYear(), start.getMonth() + 1);
  return periodStartingAt(firstFridayOf(next.year, next.month));
}

/**
 * The days what is left must cover: today through the last day of the period,
 * inclusive. The day before payday counts, and so does today, because today's
 * money has not been spent yet. On 24 September, in a period that ends on
 * 1 October, that is 8 — and payday, 2 October, is 8 days away.
 *
 * Decided 2026-09-30. It used to count the days after today only, so every
 * per-day figure divided by one day too few and the hero said "7 days to
 * payday" a week before an 8-day wait.
 *
 * On the last day it is naturally 1: the whole balance is that day's. Floored
 * at 1 past the end too, so a daily budget never divides by nothing.
 */
export function daysRemainingIn(period: AllowancePeriod, asOf: Date): number {
  const days = daysBetween(dateOnly(asOf), period.end) + 1;
  return days < 1 ? 1 : days;
}

/**
 * Whole days since the period opened, inclusive of today.
 *
 * Also floored at 1, so a burn rate calculated on the first day divides by one
 * day rather than zero.
 */
export function daysElapsedIn(period: AllowancePeriod, asOf: Date): number {
  const days = daysBetween(period.start, dateOnly(asOf)) + 1;
  return days < 1 ? 1 : days;
}

/**
 * The next few paydays after `from`, for the list beside the calendar grid.
 *
 * Lives here rather than in `rules/calendar.ts` because "when does the money
 * arrive" is a fact about the pay cycle, and the pay cycle has one source of
 * truth. The calendar draws these; it does not decide them.
 */
export function upcomingPaydays(
  from: Date,
  { count = 3 }: { count?: number } = {}
): Date[] {
  const result: Date[] = [];
  let year = from.getFullYear();
  let month = from.getMonth() + 1;
  const start = dateOnly(from);

  // Look ahead a couple of years at most; a payday every month means this
  // terminates almost immediately.
  for (let i = 0; i < count + 13 && result.length < count; i++) {
    const payday = firstFridayOf(year, month);
    if (payday > start) result.push(payday);
    if (month === 12) {
      month = 1;
      year++;
    } else {
      month++;
    }
  }
  return result;
}

/** Whole days from `from` until `payday`, floored at zero. */
export function daysUntil(payday: Date, from: Date): number {
  const days = daysBetween(dateOnly(from), dateOnly(payday));
  return days < 0 ? 0 : days;
}

/** Where a day of the period stands against today. */
export type PeriodDayState = 'gone' | 'today' | 'toCome';

export interface PeriodDay {
  readonly date: Date;
  readonly state: PeriodDayState;
  /** The first day of a calendar week (a Monday) that is not the period's own first day. */
  readonly startsWeek: boolean;
}

/**
 * Every day of the period, in order — the hero's Per day meter draws one
 * segment for each, grouped by calendar week, with today lit (§7.1, added
 * 2026-09-30). Weeks start on Monday (decided 2026-09-30). A period opens on a
 * Friday, so its first week is short and its first day starts it without
 * being marked.
 */
export function periodDays(period: AllowancePeriod, asOf: Date): PeriodDay[] {
  const today = daysBetween(period.start, dateOnly(asOf));
  const start = period.start;
  return Array.from({ length: period.lengthInDays }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return {
      date,
      state: i < today ? 'gone' : i === today ? 'today' : 'toCome',
      startsWeek: i > 0 && date.getDay() === 1,
    };
  });
}
