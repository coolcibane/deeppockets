/**
 * A pocket's ledger rows, as the detail screen draws them.
 *
 * `liveLinesFor` returns database rows — cents integers, epoch milliseconds,
 * a nullable description — and §7.2's transaction row wants a merchant, a
 * "time + detail" line and an amount. This is the turn between them, and it is
 * here rather than in the screen because two of the three decisions it makes
 * are ones a student would notice being wrong.
 *
 * Nothing here imports React or React Native.
 *
 * # The two decisions
 *
 * **What a line is called.** The description when there is one, and the time
 * when there is not — the fallback chosen when Log spend made the field
 * optional. A row reading the pocket's own name would repeat the screen's
 * title down the whole list and say nothing about the spend.
 *
 * **What order they come in.** Newest first, which is not the order the table
 * returns and not the order they were written: `occurred_at` is when the money
 * was spent, and a spend entered on Tuesday for something bought on Sunday
 * belongs on Sunday. Ties break on the id so the list cannot reshuffle
 * between reads.
 */

import { Money } from '../../domain/money';
import { EntryMethod } from '../../domain/models/enums';

/** One row of `transaction_record`, as far as this module cares. */
export interface LedgerRow {
  readonly transactionId: string;
  readonly amountCents: number;
  readonly description: string | null;
  /** Epoch milliseconds. */
  readonly occurredAt: number;
  readonly entryMethod: string;
  readonly wasOverride: boolean;
}

/** One line, ready for §7.2's transaction row. */
export interface SpendLine {
  readonly transactionId: string;
  readonly amount: Money;
  /** The description, or the time it happened. */
  readonly title: string;
  /** §7.2's "time + detail", e.g. "13:42 · Override". */
  readonly detail: string;
  readonly occurredAt: Date;
  readonly wasOverride: boolean;
}

/**
 * The time of day, as a student reads a clock.
 *
 * 24-hour, because South Africa writes it that way and because a spend list is
 * scanned rather than read — "13:42" is four characters where "1:42 pm" is
 * seven and sorts wrong by eye.
 */
export function timeOf(at: Date): string {
  const hours = String(at.getHours()).padStart(2, '0');
  const minutes = String(at.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * The line's second row: when, and anything unusual about how it got there.
 *
 * An override is named, because §7.8 of the brief keeps it for the monthly
 * review and a student looking at why a pocket is empty deserves to see which
 * spends went through the gate. A scanned receipt is named because it was not
 * typed and may be wrong. An ordinary manual line says only the time — there
 * is nothing to add, and "Manual" on every row is noise that trains the eye to
 * skip the column the other two live in.
 */
export function detailOf(row: LedgerRow, at: Date): string {
  const parts = [timeOf(at)];
  if (row.wasOverride) parts.push('Override');
  else if (row.entryMethod === EntryMethod.ocr) parts.push('Scanned');
  return parts.join(' · ');
}

/** The rows as lines, newest first. */
export function spendLinesFrom(rows: readonly LedgerRow[]): SpendLine[] {
  return [...rows]
    .sort(byNewestFirst)
    .map((row) => {
      const occurredAt = new Date(row.occurredAt);
      const described = row.description?.trim() ?? '';
      return {
        transactionId: row.transactionId,
        amount: new Money(row.amountCents),
        title: described.length > 0 ? described : timeOf(occurredAt),
        detail: detailOf(row, occurredAt),
        occurredAt,
        wasOverride: row.wasOverride,
      };
    });
}

/**
 * Newest first, and stable.
 *
 * Two spends can share a millisecond — a receipt writes several rows in one
 * transaction — so the id breaks the tie. Without it the list is free to
 * reorder itself between two reads of the same data, which on a screen the
 * student is scrolling looks like a bug in the figures.
 */
function byNewestFirst(a: LedgerRow, b: LedgerRow): number {
  if (a.occurredAt !== b.occurredAt) return b.occurredAt - a.occurredAt;
  return a.transactionId < b.transactionId ? -1 : a.transactionId > b.transactionId ? 1 : 0;
}

/** What the lines add up to — the figure that should equal the pocket's `spent`. */
export function totalOf(lines: readonly SpendLine[]): Money {
  return Money.sum(lines.map((line) => line.amount));
}

/** How many of them went through the override gate. */
export function overrideCountIn(lines: readonly SpendLine[]): number {
  return lines.filter((line) => line.wasOverride).length;
}
