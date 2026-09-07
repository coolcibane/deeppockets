/**
 * The boundary between domain types and stored columns.
 *
 * Every conversion between a `Date` and a stored instant, or a `Money` and a
 * stored integer, goes through this file. Scattering `.getTime()` and
 * `new Money(row.amount)` across the data layer is how a column ends up
 * holding seconds in one place and milliseconds in another.
 */

import { Money } from '../domain/money';

/** A stored instant: Unix milliseconds. Every `timestamptz` column is one. */
export function epochMs(date: Date): number {
  return date.getTime();
}

/** Back the other way. */
export function fromEpochMs(ms: number): Date {
  return new Date(ms);
}

/** Nullable instants, which several columns are. */
export function epochMsOrNull(date: Date | null): number | null {
  return date === null ? null : date.getTime();
}

export function fromEpochMsOrNull(ms: number | null): Date | null {
  return ms === null ? null : new Date(ms);
}

/**
 * A stored calendar date: ISO `YYYY-MM-DD`, built from the *local* date parts.
 *
 * `toISOString()` is deliberately not used. It converts to UTC first, so a
 * date built at local midnight east of Greenwich comes back as the day before,
 * and a period would start on the Thursday.
 */
export function isoDate(date: Date): string {
  const y = date.getFullYear().toString().padStart(4, '0');
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parses `YYYY-MM-DD` back to a local midnight, matching `domain/dates.ts`. */
export function fromIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map((part) => Number(part));
  return new Date(year, month - 1, day);
}

export function isoDateOrNull(date: Date | null): string | null {
  return date === null ? null : isoDate(date);
}

export function fromIsoDateOrNull(value: string | null): Date | null {
  return value === null ? null : fromIsoDate(value);
}

/** A stored amount: whole cents. */
export function cents(amount: Money): number {
  return amount.cents;
}

/** Back the other way. Throws on a non-integer, which would mean a corrupt row. */
export function fromCents(value: number): Money {
  return new Money(value);
}
