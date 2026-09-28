/**
 * A shopping list's arithmetic: what it comes to, and whether its pocket can
 * cover it.
 *
 * Plain TypeScript, like every rule here — the list screen and the Lists index
 * both call these, so a list cannot read "over" on one and fine on the other.
 */

import { Money } from '../money';
import type { Pocket } from '../models/pocket';
import { remainingIn } from './pocketCalculations';

/** One line, as the arithmetic needs it. */
export interface ListLine {
  readonly quantity: number;
  /** Shelf price each. Null for a typed line with no price. */
  readonly price: Money | null;
  readonly checked: boolean;
}

export interface ListTotals {
  /** Every priced line, checked or not: a checked line is in the trolley and still counts (§7.16). */
  readonly total: Money;
  /** What is in the trolley — the amount a spend would log. */
  readonly checkedTotal: Money;
  readonly lineCount: number;
  readonly checkedCount: number;
  /** Lines with no price, which the total cannot include and must say so. */
  readonly unpricedCount: number;
}

export function lineTotal(line: Pick<ListLine, 'quantity' | 'price'>): Money | null {
  return line.price === null ? null : line.price.multiply(line.quantity);
}

export function listTotals(lines: readonly ListLine[]): ListTotals {
  let total = Money.zero;
  let checkedTotal = Money.zero;
  let checkedCount = 0;
  let unpricedCount = 0;
  for (const line of lines) {
    const amount = lineTotal(line);
    if (line.checked) checkedCount += 1;
    if (amount === null) {
      unpricedCount += 1;
      continue;
    }
    total = total.add(amount);
    if (line.checked) checkedTotal = checkedTotal.add(amount);
  }
  return { total, checkedTotal, lineCount: lines.length, checkedCount, unpricedCount };
}

/** A list's total against what its pocket has left this month. */
export interface ListAgainstPocket {
  /**
   * What the pocket has left, never below zero: an overspent pocket has
   * nothing to cover a list with, and a negative "left" is not a figure the
   * app shows (§9, question 1).
   */
  readonly remaining: Money;
  /** How far the list goes past it. Zero when it fits. */
  readonly overBy: Money;
  readonly isOver: boolean;
}

/**
 * Runs a total against a pocket's remaining. A list whose pocket has no row
 * this month (a retired pocket, after close) has nothing to run against, and
 * that is the caller's to say — this is only asked when there is a pocket.
 */
export function listAgainstPocket(total: Money, pocket: Pocket): ListAgainstPocket {
  const remaining = Money.max(Money.zero, remainingIn(pocket));
  const overBy = Money.max(Money.zero, total.subtract(remaining));
  return { remaining, overBy, isOver: overBy.isPositive };
}
