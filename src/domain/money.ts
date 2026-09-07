/**
 * A rand amount, held as a whole number of cents.
 *
 * Money is never a `number` of rands in this codebase. `0.1 + 0.2 !== 0.3` in
 * binary floating point, and a budgeting app that loses a cent per transaction
 * is worse than no budgeting app at all. Every amount that reaches the
 * database, a rule, or a screen passes through this type.
 *
 * Postgres declares money columns as BIGINT cents; SQLite stores INTEGER
 * cents. The mapping is `cents = rand * 100`, exact in both directions for two
 * decimal places.
 *
 * Money is deliberately allowed to go negative: an overspent pocket has a
 * negative remaining balance and hiding that would hide the problem. Columns
 * that may not go negative carry their own database check.
 */

/**
 * Rounds half away from zero, matching Dart's `num.round()`.
 * JavaScript's `Math.round` rounds half toward +Infinity, so -0.5 would give
 * -0 instead of -1. That asymmetry would quietly corrupt negative balances.
 */
export function roundHalfAwayFromZero(value: number): number {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

const GROUP_SEPARATOR = ' ';

function group(digits: string): string {
  let out = '';
  for (let i = 0; i < digits.length; i++) {
    if (i > 0 && (digits.length - i) % 3 === 0) out += GROUP_SEPARATOR;
    out += digits[i];
  }
  return out;
}

export class Money {
  /** The amount in whole cents. Negative for a debt or an overspend. */
  readonly cents: number;

  constructor(cents: number) {
    if (!Number.isInteger(cents)) {
      throw new TypeError(`Money requires whole cents, received ${cents}`);
    }
    this.cents = cents;
  }

  static readonly zero = new Money(0);

  /**
   * Builds from a rand figure. Rounds half away from zero, so 0.005 becomes a
   * cent rather than silently vanishing.
   */
  static fromRands(rands: number): Money {
    return new Money(roundHalfAwayFromZero(rands * 100));
  }

  /** Builds from whole rand, the unit the allocation steppers work in. */
  static rands(rands: number): Money {
    return new Money(rands * 100);
  }

  /**
   * Parses `"2 340,50"`, `"2340.50"`, `"R2 340,50"` or `"2340"`.
   *
   * Returns null rather than throwing — this backs a text field, and a partly
   * typed amount is a normal state, not an error.
   */
  static tryParse(input: string): Money | null {
    const cleaned = input
      .replace(/R/gi, '')
      // regular, non-breaking and narrow no-break spaces all appear as
      // thousands separators depending on the keyboard
      .replace(/[\s\u00A0\u202F]/g, '')
      .replace(/,/g, '.')
      .trim();

    if (cleaned === '') return null;
    if (!/^-?\d*\.?\d*$/.test(cleaned)) return null;

    const value = Number(cleaned);
    if (!Number.isFinite(value)) return null;

    return Money.fromRands(value);
  }

  add(other: Money): Money {
    return new Money(this.cents + other.cents);
  }

  subtract(other: Money): Money {
    return new Money(this.cents - other.cents);
  }

  /**
   * Multiplication by a count — three of the same item, seven equal pockets.
   * There is deliberately no multiplication by a fractional number: that is
   * where rounding error gets in.
   */
  multiply(factor: number): Money {
    if (!Number.isInteger(factor)) {
      throw new TypeError('Money can only be multiplied by a whole number');
    }
    return new Money(this.cents * factor);
  }

  negate(): Money {
    return new Money(-this.cents);
  }

  lt(other: Money): boolean {
    return this.cents < other.cents;
  }

  lte(other: Money): boolean {
    return this.cents <= other.cents;
  }

  gt(other: Money): boolean {
    return this.cents > other.cents;
  }

  gte(other: Money): boolean {
    return this.cents >= other.cents;
  }

  equals(other: Money): boolean {
    return this.cents === other.cents;
  }

  /**
   * Integer division, rounded to the nearest cent. Used for a daily budget or
   * an even split; `splitEvenly` in the allocation rules is what to reach for
   * when the parts must add back up to the whole exactly.
   */
  dividedBy(divisor: number): Money {
    if (divisor === 0) {
      throw new RangeError('cannot divide money by zero');
    }
    return new Money(roundHalfAwayFromZero(this.cents / divisor));
  }

  /**
   * The ratio of this amount to `other`, as a plain number. Only ever used for
   * a proportion — a bar width, a health fraction — never to derive an amount.
   */
  ratioTo(other: Money): number {
    if (other.cents === 0) return 0;
    return this.cents / other.cents;
  }

  get isNegative(): boolean {
    return this.cents < 0;
  }

  get isZero(): boolean {
    return this.cents === 0;
  }

  get isPositive(): boolean {
    return this.cents > 0;
  }

  get abs(): Money {
    return new Money(Math.abs(this.cents));
  }

  /** The whole-rand part, truncated. For display only. */
  get wholeRands(): number {
    return Math.trunc(this.cents / 100);
  }

  static max(a: Money, b: Money): Money {
    return a.gte(b) ? a : b;
  }

  static min(a: Money, b: Money): Money {
    return a.lte(b) ? a : b;
  }

  /** Sums a list, returning zero for an empty one. */
  static sum(amounts: Iterable<Money>): Money {
    let total = Money.zero;
    for (const item of amounts) total = total.add(item);
    return total;
  }

  /**
   * South African convention: a comma for the decimal separator and a space
   * for the thousands separator. `new Money(234050).format()` is `R2 340,50`.
   *
   * Pass `{ showCents: false }` for the whole-rand figures used in pocket rows
   * and on the hero card — `R2 341`. This is the only currency formatter in the
   * app; no component builds a rand string by hand.
   */
  format({ showCents = true }: { showCents?: boolean } = {}): string {
    const negative = this.cents < 0;
    const absolute = Math.abs(this.cents);

    let digits: string;
    let fraction: string;

    if (showCents) {
      digits = Math.trunc(absolute / 100).toString();
      fraction = ',' + (absolute % 100).toString().padStart(2, '0');
    } else {
      // Round to the nearest rand rather than truncating, so R99,60 reads as
      // R100 and not R99.
      digits = Math.trunc((absolute + 50) / 100).toString();
      fraction = '';
    }

    return `${negative ? '-' : ''}R${group(digits)}${fraction}`;
  }

  compareTo(other: Money): number {
    return this.cents - other.cents;
  }

  toString(): string {
    return this.format();
  }

  /** Serialises to the integer the database column expects. */
  toJSON(): number {
    return this.cents;
  }
}