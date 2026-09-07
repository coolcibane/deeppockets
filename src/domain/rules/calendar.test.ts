import { describe, it, expect } from 'vitest';
import {
  AllowancePeriod,
  daysUntil,
  upcomingPaydays,
} from '../dates';
import { CalendarMonth, buildCalendarMonth } from './calendar';

/**
 * T-299 .. T-312 — the payday calendar's date maths.
 *
 * `upcomingPaydays` and `daysUntil` were ported into `domain/dates.ts` rather
 * than into `calendar.ts`: they are facts about the pay cycle, which has one
 * source of truth. The Dart test imported both files too, so the assertions
 * stay together here.
 */

const today = new Date(2025, 8, 20);
const september = new AllowancePeriod(new Date(2025, 8, 5), new Date(2025, 9, 2));

function build({ year = 2025, month = 9 }: { year?: number; month?: number } = {}) {
  return buildCalendarMonth({ year, month, today, period: september });
}

describe('the grid', () => {
  it('T-299 six weeks of seven days, always', () => {
    // A fixed height stops the layout jumping between a five-row month and a
    // six-row one.
    for (let month = 1; month <= 12; month++) {
      const calendar = build({ month });
      expect(calendar.weeks).toHaveLength(6);
      expect(calendar.weeks.every((w) => w.length === 7)).toBe(true);
    }
  });

  it('T-300 weeks start on Monday', () => {
    const calendar = build();
    for (const week of calendar.weeks) {
      // Date.getDay(): 1 is Monday, 0 is Sunday.
      expect(week[0].date.getDay()).toBe(1);
      expect(week[week.length - 1].date.getDay()).toBe(0);
    }
    // Payday is always a Friday, so it lands in the same column every month.
    expect(CalendarMonth.weekdayInitials[4]).toBe('F');
  });

  it('T-301 days run without a gap', () => {
    const calendar = build();
    const flat = calendar.weeks.flat();
    for (let i = 1; i < flat.length; i++) {
      expect(
        Math.round(
          (flat[i].date.getTime() - flat[i - 1].date.getTime()) / 86_400_000
        ),
        `gap before ${flat[i].date}`
      ).toBe(1);
    }
  });

  it('T-302 leading and trailing days are marked out of month', () => {
    // September 2025 starts on a Monday, so there are no leading days.
    const calendar = build();
    expect(calendar.weeks[0][0].date).toEqual(new Date(2025, 8, 1));
    expect(calendar.weeks[0][0].inMonth).toBe(true);

    // The tail runs into October.
    const lastWeek = calendar.weeks[calendar.weeks.length - 1];
    const last = lastWeek[lastWeek.length - 1];
    expect(last.inMonth).toBe(false);
    expect(last.date.getMonth()).toBe(9);
  });

  it('T-303 a month starting on a Sunday gets six leading days', () => {
    // June 2025 starts on a Sunday — the worst case for a Monday-first grid.
    expect(new Date(2025, 5, 1).getDay()).toBe(0);
    const calendar = build({ month: 6 });
    expect(calendar.weeks[0].filter((d) => !d.inMonth)).toHaveLength(6);
    expect(calendar.weeks[0][6].date).toEqual(new Date(2025, 5, 1));
  });
});

describe('markers', () => {
  it('T-304 payday is the first Friday', () => {
    const calendar = build();
    expect(calendar.payday).toEqual(new Date(2025, 8, 5));

    const paydays = calendar.weeks
      .flat()
      .filter((day) => day.isPayday && day.inMonth)
      .map((day) => day.date);
    expect(paydays).toEqual([new Date(2025, 8, 5)]);
  });

  it('T-305 today is marked once', () => {
    const calendar = build();
    const marked = calendar.weeks
      .flat()
      .filter((day) => day.isToday)
      .map((day) => day.date);
    expect(marked).toEqual([today]);
  });

  it('T-306 the period is shaded from its first day to its last', () => {
    const calendar = build();
    const inPeriod = calendar.weeks
      .flat()
      .filter((day) => day.inPeriod)
      .map((day) => day.date);

    expect(inPeriod[0]).toEqual(new Date(2025, 8, 5));
    // The grid runs into October, so it catches the period's real end.
    expect(inPeriod[inPeriod.length - 1]).toEqual(new Date(2025, 9, 2));
    expect(inPeriod).toHaveLength(september.lengthInDays);
  });

  it('T-307 the ends of the period are flagged for the rounded corners', () => {
    const calendar = build();
    const starts = calendar.weeks
      .flat()
      .filter((day) => day.isPeriodStart)
      .map((day) => day.date);
    const ends = calendar.weeks
      .flat()
      .filter((day) => day.isPeriodEnd)
      .map((day) => day.date);

    expect(starts).toEqual([september.start]);
    expect(ends).toEqual([september.end]);
  });

  it('T-308 a month with no period shades nothing', () => {
    const calendar = buildCalendarMonth({ year: 2025, month: 9, today });
    expect(calendar.weeks.flat().some((d) => d.inPeriod)).toBe(false);
  });
});

describe('upcoming paydays', () => {
  it('T-309 returns the next paydays in order', () => {
    const paydays = upcomingPaydays(today);

    expect(paydays).toHaveLength(3);
    expect(paydays).toEqual([
      new Date(2025, 9, 3),
      new Date(2025, 10, 7),
      new Date(2025, 11, 5),
    ]);
    // Friday is 5 in Date.getDay().
    expect(paydays.every((d) => d.getDay() === 5)).toBe(true);
  });

  it('T-310 rolls over the year end', () => {
    const paydays = upcomingPaydays(new Date(2025, 11, 10), { count: 2 });
    expect(paydays).toEqual([new Date(2026, 0, 2), new Date(2026, 1, 6)]);
  });

  it('T-311 today is not an upcoming payday', () => {
    // Standing on payday, the next one is next month.
    const paydays = upcomingPaydays(new Date(2025, 8, 5), { count: 1 });
    expect(paydays).toHaveLength(1);
    expect(paydays[0]).toEqual(new Date(2025, 9, 3));
  });
});

it('T-312 the countdown never goes negative', () => {
  expect(daysUntil(new Date(2025, 9, 3), today)).toBe(13);
  expect(daysUntil(today, today)).toBe(0);
  // A payday already past reads as zero rather than as a negative countdown.
  expect(daysUntil(new Date(2025, 8, 5), today)).toBe(0);
});
