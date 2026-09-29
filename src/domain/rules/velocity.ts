import { AllowancePeriod, dateOnly, daysElapsedIn, daysRemainingIn } from '../dates';
import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { remainingIn } from './pocketCalculations';

/**
 * The numbers behind the hero card: what is left, what it works out to per
 * day, and whether the current rate of spending gets the student to payday.
 *
 * This is the part that makes the dashboard useful rather than decorative. A
 * balance on its own tells a student nothing they did not already know; a
 * balance next to "you will be short by R430 on the 22nd" does.
 */
export class VelocitySnapshot {
  /** Sum of every pocket's remaining, across the period. */
  readonly allowanceRemaining: Money;

  /** Sum of every pocket's spend so far. */
  readonly spentSoFar: Money;

  /**
   * What is left divided by the days left. What the student may spend today
   * and still make it to payday.
   */
  readonly dailyBudget: Money;

  /**
   * What has been spent divided by the days elapsed. What they are actually
   * spending.
   */
  readonly burnRate: Money;

  /** What the rest of the period costs at the current `burnRate`. */
  readonly projectedSpend: Money;

  /**
   * `allowanceRemaining - projectedSpend`.
   *
   * Negative when the current burn rate runs out before the period ends: the
   * student is short by this much. Positive means they are on track with room
   * to spare.
   */
  readonly projectedShortfall: Money;

  readonly daysRemaining: number;
  readonly daysElapsed: number;

  constructor(props: {
    allowanceRemaining: Money;
    spentSoFar: Money;
    dailyBudget: Money;
    burnRate: Money;
    projectedSpend: Money;
    projectedShortfall: Money;
    daysRemaining: number;
    daysElapsed: number;
  }) {
    this.allowanceRemaining = props.allowanceRemaining;
    this.spentSoFar = props.spentSoFar;
    this.dailyBudget = props.dailyBudget;
    this.burnRate = props.burnRate;
    this.projectedSpend = props.projectedSpend;
    this.projectedShortfall = props.projectedShortfall;
    this.daysRemaining = props.daysRemaining;
    this.daysElapsed = props.daysElapsed;
  }

  /** True when the money runs out before the period does. */
  get willRunShort(): boolean {
    return this.projectedShortfall.isNegative;
  }

  /**
   * The day the money is projected to run out, or null when it does not.
   *
   * Uses the burn rate, not the daily budget — the point is to answer "if I
   * carry on like this", not "if I behave".
   *
   * `period` is carried for parity with the Dart signature and for callers
   * that want to read the answer against the period it belongs to; the
   * projection itself only needs the burn rate and the day it is made on.
   */
  runsOutOn(_period: AllowancePeriod, asOf: Date): Date | null {
    if (!this.willRunShort || this.burnRate.cents <= 0) return null;
    const daysOfMoneyLeft = Math.trunc(
      this.allowanceRemaining.cents / this.burnRate.cents
    );
    const from = dateOnly(asOf);
    return new Date(
      from.getFullYear(),
      from.getMonth(),
      from.getDate() + daysOfMoneyLeft
    );
  }
}

/** Sum of what is left across every pocket in the period. */
export function allowanceRemainingOf(pockets: Iterable<Pocket>): Money {
  return Money.sum([...pockets].map(remainingIn));
}

/**
 * What the student may spend per day and still reach payday.
 *
 * `daysRemaining` comes from `daysRemainingIn`, which floors at 1 — this
 * never divides by zero.
 */
export function dailyBudgetFor(
  allowanceRemaining: Money,
  daysRemaining: number
): Money {
  return allowanceRemaining.dividedBy(daysRemaining);
}

/**
 * The hero's Per day figure (§7.1, added 2026-09-30): what is left divided by
 * the days to payday, with the cents floored, so it never says a cent more
 * is there than is. Nothing left is nothing a day, never a debt a day.
 *
 * `dailyBudgetFor` rounds, and stays as it is for everything that already
 * reads it. Log spend's preview floors with this one instead (decided
 * 2026-09-30), so the per-day figure the student has just seen on the hero
 * and the one the preview starts from cannot disagree by a cent.
 */
export function perDayUntilPayday(remaining: Money, daysRemaining: number): Money {
  if (!remaining.isPositive) return Money.zero;
  return new Money(Math.floor(remaining.cents / daysRemaining));
}

/** What the student is spending per day. */
export function burnRateFor(spentSoFar: Money, daysElapsed: number): Money {
  return spentSoFar.dividedBy(daysElapsed);
}

/** The whole picture for one period. */
export function calculateVelocity({
  pockets,
  period,
  asOf,
}: {
  pockets: Iterable<Pocket>;
  period: AllowancePeriod;
  asOf: Date;
}): VelocitySnapshot {
  const list = [...pockets];
  const remaining = allowanceRemainingOf(list);
  const spent = Money.sum(list.map((p) => p.spent));

  const daysRemaining = daysRemainingIn(period, asOf);
  const daysElapsed = daysElapsedIn(period, asOf);

  const burnRate = burnRateFor(spent, daysElapsed);
  const projectedSpend = burnRate.multiply(daysRemaining);

  return new VelocitySnapshot({
    allowanceRemaining: remaining,
    spentSoFar: spent,
    dailyBudget: dailyBudgetFor(remaining, daysRemaining),
    burnRate,
    projectedSpend,
    projectedShortfall: remaining.subtract(projectedSpend),
    daysRemaining,
    daysElapsed,
  });
}
