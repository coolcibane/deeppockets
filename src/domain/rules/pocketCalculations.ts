import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { PocketHealth } from '../models/pocketHealth';

/**
 * The FR-05 thresholds, written down once.
 *
 * These are the only two numbers in the app that decide whether a pocket is in
 * trouble. Every screen, badge and colour reads them from here.
 */
export const PocketThresholds = {
  /** Below a tenth remaining is acute. */
  acute: 0.1,
  /** Below a quarter remaining is moderate. */
  moderate: 0.25,
} as const;

/**
 * Everything derivable about one pocket, computed once so a screen cannot show
 * two figures that disagree.
 */
export class PocketCalculation {
  readonly base: Money;
  readonly remaining: Money;
  readonly fraction: number;
  readonly health: PocketHealth;
  readonly isLocked: boolean;

  constructor(props: {
    base: Money;
    remaining: Money;
    fraction: number;
    health: PocketHealth;
    isLocked: boolean;
  }) {
    this.base = props.base;
    this.remaining = props.remaining;
    this.fraction = props.fraction;
    this.health = props.health;
    this.isLocked = props.isLocked;
  }

  /**
   * The share of the pocket already spent, clamped to 0..1 for a progress bar.
   * An overspent pocket reads as a full bar rather than one that runs off the
   * end of the row.
   */
  get spentFraction(): number {
    const spent = 1 - this.fraction;
    if (Number.isNaN(spent)) return 0;
    return Math.min(1, Math.max(0, spent));
  }

  get isOverspent(): boolean {
    return this.remaining.isNegative;
  }
}

/**
 * What is left in the pocket: `allocated + carriedIn - spent`.
 *
 * Goes negative when the pocket is overspent, and is meant to.
 */
export function remainingIn(pocket: Pocket): Money {
  return pocket.allocated.add(pocket.carriedIn).subtract(pocket.spent);
}

/** The money the pocket started the period with. */
export function baseOf(pocket: Pocket): Money {
  return pocket.allocated.add(pocket.carriedIn);
}

/**
 * `remaining / (allocated + carriedIn)`.
 *
 * Zero when the pocket was never funded — dividing by nothing is undefined,
 * and the schema's guard says to treat that pocket as settled rather than to
 * invent a fraction for it.
 */
export function fractionOf(pocket: Pocket): number {
  const base = baseOf(pocket);
  if (base.isZero) return 0;
  return remainingIn(pocket).ratioTo(base);
}

/**
 * FR-05.
 *
 * Boundaries are explicit: exactly 0.25 remaining is `PocketHealth.normal`,
 * exactly 0.10 is `PocketHealth.moderate`, exactly 0 is
 * `PocketHealth.settled`. The comparisons below are strictly less-than for
 * that reason, and there are tests for both boundaries.
 */
export function healthOf(pocket: Pocket): PocketHealth {
  const base = baseOf(pocket);
  // Unfunded pocket: settled rather than a division by zero.
  if (base.isZero) return PocketHealth.settled;

  const fraction = fractionOf(pocket);
  if (fraction <= 0) return PocketHealth.settled;
  if (fraction < PocketThresholds.acute) return PocketHealth.acute;
  if (fraction < PocketThresholds.moderate) return PocketHealth.moderate;
  return PocketHealth.normal;
}

/**
 * The isolation rule. An essential pocket in the acute state refuses spend
 * until the student has been through the two-step override.
 *
 * A non-essential pocket is never locked, however deep in the red it is.
 */
export function isLocked(pocket: Pocket): boolean {
  return pocket.isEssential && healthOf(pocket) === PocketHealth.acute;
}

/** All of the above in one pass. */
export function calculatePocket(pocket: Pocket): PocketCalculation {
  const base = baseOf(pocket);
  const remaining = remainingIn(pocket);
  const fraction = base.isZero ? 0 : remaining.ratioTo(base);
  const health = healthOf(pocket);
  return new PocketCalculation({
    base,
    remaining,
    fraction,
    health,
    isLocked: pocket.isEssential && health === PocketHealth.acute,
  });
}
