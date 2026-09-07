/**
 * Laying a month out as a grid of weeks.
 *
 * Pure date arithmetic, so the payday calendar can be tested without rendering
 * anything. It knows nothing about how a cell is drawn — only which days fall
 * in which week, which of them are paydays, and which belong to the period the
 * student is currently spending.
 *
 * The pay cycle itself lives in `domain/dates.ts` and is not restated here.
 * `upcomingPaydays` and `daysUntil` were ported into that file for the same
 * reason: this module draws the cycle, it does not define it.
 */

import { AllowancePeriod, dateOnly, firstFridayOf } from '../dates';

/** What a single day in the grid means. */
export class CalendarDay {
  readonly date: Date;

  /**
   * False for the leading and trailing days that belong to the neighbouring
   * months. They are drawn faintly rather than left blank, so the grid keeps
   * its shape.
   */
  readonly inMonth: boolean;

  /** The allowance lands on this day — the first Friday of its month. */
  readonly isPayday: boolean;

  /** This day falls inside the period being viewed. */
  readonly inPeriod: boolean;

  /**
   * The first or last day of the period, which get the rounded ends of the
   * highlight.
   */
  readonly isPeriodStart: boolean;
  readonly isPeriodEnd: boolean;

  readonly isToday: boolean;

  constructor(props: {
    date: Date;
    inMonth: boolean;
    isPayday: boolean;
    inPeriod: boolean;
    isPeriodStart: boolean;
    isPeriodEnd: boolean;
    isToday: boolean;
  }) {
    this.date = props.date;
    this.inMonth = props.inMonth;
    this.isPayday = props.isPayday;
    this.inPeriod = props.inPeriod;
    this.isPeriodStart = props.isPeriodStart;
    this.isPeriodEnd = props.isPeriodEnd;
    this.isToday = props.isToday;
  }
}

/** Month names, indexed by the 1-based month less one. */
const MONTH_NAMES: readonly string[] = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Monday first, matching the week rows. */
const WEEKDAY_INITIALS: readonly string[] = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** One month, as the six-by-seven grid a calendar is drawn on. */
export class CalendarMonth {
  readonly year: number;
  readonly month: number;

  /**
   * Weeks, each of seven days, Monday first.
   *
   * Monday rather than Sunday because that is the South African convention,
   * and because it puts payday — always a Friday — in the same column every
   * month, which is the whole point of looking at this screen.
   */
  readonly weeks: readonly (readonly CalendarDay[])[];

  /** The first Friday of this month: the day the money arrives. */
  readonly payday: Date;

  constructor(props: {
    year: number;
    month: number;
    weeks: readonly (readonly CalendarDay[])[];
    payday: Date;
  }) {
    this.year = props.year;
    this.month = props.month;
    this.weeks = props.weeks;
    this.payday = props.payday;
  }

  static readonly monthNames = MONTH_NAMES;
  static readonly weekdayInitials = WEEKDAY_INITIALS;

  get label(): string {
    return `${MONTH_NAMES[this.month - 1]} ${this.year}`;
  }
}

/** Whether two local-midnight dates are the same day. */
function sameDay(a: Date, b: Date): boolean {
  return a.getTime() === b.getTime();
}

/**
 * Builds the grid for one month. `month` is 1-based, matching `firstFridayOf`.
 *
 * `period` shades the days the student is currently spending, which is what
 * turns a calendar into an answer to "how long does this have to last".
 */
export function buildCalendarMonth({
  year,
  month,
  today,
  period = null,
}: {
  year: number;
  month: number;
  today: Date;
  period?: AllowancePeriod | null;
}): CalendarMonth {
  const firstOfMonth = new Date(year, month - 1, 1);
  const payday = firstFridayOf(year, month);
  const todayOnly = dateOnly(today);

  // Date.getDay() is 0 for Sunday through 6 for Saturday. Shifting by six and
  // taking the modulo makes Monday zero, which is how far back the grid starts.
  const leading = (firstOfMonth.getDay() + 6) % 7;

  const weeks: CalendarDay[][] = [];
  // Walked with the Date constructor rather than by adding milliseconds, so a
  // daylight-saving shift cannot produce a 23-hour "day" and skew the grid.
  let cursor = new Date(year, month - 1, 1 - leading);

  // Six rows always. A fixed height stops the surrounding layout jumping when
  // the student pages between a five-row month and a six-row one.
  for (let week = 0; week < 6; week++) {
    const days: CalendarDay[] = [];
    for (let day = 0; day < 7; day++) {
      const date = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate()
      );
      days.push(
        new CalendarDay({
          date,
          inMonth: date.getMonth() === month - 1 && date.getFullYear() === year,
          isPayday: sameDay(
            date,
            firstFridayOf(date.getFullYear(), date.getMonth() + 1)
          ),
          inPeriod: period?.contains(date) ?? false,
          isPeriodStart: period !== null && sameDay(date, period.start),
          isPeriodEnd: period !== null && sameDay(date, period.end),
          isToday: sameDay(date, todayOnly),
        })
      );
      cursor = new Date(
        cursor.getFullYear(),
        cursor.getMonth(),
        cursor.getDate() + 1
      );
    }
    weeks.push(days);
  }

  return new CalendarMonth({ year, month, weeks, payday });
}
