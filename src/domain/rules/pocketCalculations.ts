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
  /** Below a tenth remaining is warning. */
  warning: 0.1,
  /** Below a quarter remaining is caution. */
  caution: 0.25,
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

  /**
   * Spent past what the pocket had. Always `critical`; a screen adds the
   * "Over by" line and draws the meter as a full-width hatch.
   */
  readonly over: boolean;

  /**
   * Never funded this period: nothing allocated, nothing carried in, nothing
   * spent. Its health reads `critical` because it holds nothing, but a screen
   * must check this first — a pocket the student has not set up is not a
   * pocket in trouble, and draws no meter at all.
   *
   * A pocket with no base that has been spent from is `over`, not unfunded:
   * the overspend is the thing to show.
   */
  readonly unfunded: boolean;

  /**
   * Funded, and spent to exactly nothing — `remaining` is zero and `base` is
   * not.
   *
   * Distinct from `unfunded` and from `over`, and the distinction is the whole
   * point of it. All three are `critical` and all three leave `level` at zero,
   * so without this flag a screen cannot tell "you spent all of it" from "you
   * never put anything in", and draws the same empty meter for both. §7.14's
   * meter fills for this one; see `Meter`.
   */
  readonly spentOut: boolean;

  constructor(props: {
    base: Money;
    remaining: Money;
    fraction: number;
    health: PocketHealth;
    over: boolean;
    unfunded: boolean;
    spentOut: boolean;
  }) {
    this.base = props.base;
    this.remaining = props.remaining;
    this.fraction = props.fraction;
    this.health = props.health;
    this.over = props.over;
    this.unfunded = props.unfunded;
    this.spentOut = props.spentOut;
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

  /**
   * The meter's level (§7.14): the share still left, clamped to 0..1. Zero for
   * a pocket that is spent out, over or unfunded — the meter draws `over` and
   * `spentOut` from their own flags, not from this.
   */
  get level(): number {
    return Math.min(1, Math.max(0, this.fraction));
  }

  /** How far past zero an `over` pocket is. Zero otherwise. */
  get overspend(): Money {
    return this.over ? this.remaining.negate() : Money.zero;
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
 * and a pocket with nothing in it has nothing left.
 */
export function fractionOf(pocket: Pocket): number {
  const base = baseOf(pocket);
  if (base.isZero) return 0;
  return remainingIn(pocket).ratioTo(base);
}

/**
 * FR-05.
 *
 * Boundaries are explicit: exactly 0.25 remaining is `PocketHealth.healthy`,
 * exactly 0.10 is `PocketHealth.caution`, exactly 0 is
 * `PocketHealth.critical`. The comparisons below are strictly less-than for
 * that reason, and there are tests for both boundaries.
 *
 * Never-funded and overspent pockets are also `critical` here. What sets them
 * apart is `isUnfunded` and `isOver`, which a screen reads alongside this.
 */
export function healthOf(pocket: Pocket): PocketHealth {
  return healthOfFraction(fractionOf(pocket));
}

/**
 * The thresholds themselves, against a share remaining.
 *
 * Extracted from `healthOf` so that the hero can rank a whole period by the
 * same rule (see `calculateTotal`) without a second copy of these two numbers
 * existing anywhere.
 */
export function healthOfFraction(fraction: number): PocketHealth {
  if (fraction <= 0) return PocketHealth.critical;
  if (fraction < PocketThresholds.warning) return PocketHealth.warning;
  if (fraction < PocketThresholds.caution) return PocketHealth.caution;
  return PocketHealth.healthy;
}

/** Spent past what the pocket had. */
export function isOver(pocket: Pocket): boolean {
  return remainingIn(pocket).isNegative;
}

/** Never funded this period, and never spent from. */
export function isUnfunded(pocket: Pocket): boolean {
  return baseOf(pocket).isZero && pocket.spent.isZero;
}

/**
 * Funded, and spent to exactly nothing.
 *
 * `!base.isZero` is what keeps an unfunded pocket out: it also has nothing
 * left, but it never had anything, and the two must not draw the same.
 */
export function isSpentOut(pocket: Pocket): boolean {
  return !baseOf(pocket).isZero && remainingIn(pocket).isZero;
}

/**
 * FR5's lock, as the deck states it: the acute threshold locks the
 * *non-essential* pockets, to preserve essential funds.
 *
 * An essential pocket under a tenth of what it started the month with —
 * `warning`, or `critical` because it is spent out or over — puts the month's
 * essentials at risk. While any is, every non-essential pocket is locked:
 * spending from one takes the consent override, a trade-off naming the pocket
 * at risk and then the PIN. The point is the one the deck makes: to stop the
 * grocery money going on takeaways while groceries are nearly gone.
 *
 * The lock lifts by itself as soon as no essential pocket is under a tenth —
 * money moved in on Allocate, or a new month — because it is derived here at
 * read time and never stored. Essential pockets are never locked.
 *
 * An unfunded essential pocket (nothing allocated, carried in or spent) does
 * not count. It has no budget to be a tenth of, and a pocket the student has
 * not set up yet is not a pocket at risk — the distinction `isUnfunded` draws
 * for the meter.
 *
 * Decided 2026-09-28. It replaces the build's earlier rule, which locked the
 * essential pocket itself between 0 and 10% — the opposite behaviour, which
 * put friction on the last of the grocery money and none on the takeaway that
 * ate it, and stopped protecting the pocket once it reached zero.
 */
export function essentialsAtRisk(pockets: readonly Pocket[]): Pocket[] {
  return pockets.filter(
    (pocket) =>
      pocket.isEssential &&
      !isUnfunded(pocket) &&
      fractionOf(pocket) < PocketThresholds.warning
  );
}

/** Whether spending from `pocket` needs the consent override this month. */
export function isLockedIn(pocket: Pocket, pockets: readonly Pocket[]): boolean {
  return !pocket.isEssential && essentialsAtRisk(pockets).length > 0;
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
    over: remaining.isNegative,
    unfunded: base.isZero && pocket.spent.isZero,
    spentOut: !base.isZero && remaining.isZero,
  });
}

/**
 * The same §2.4 derivation, applied to a whole period instead of one pocket.
 *
 * What the Home hero draws. It is the identical rule — `remaining / base`
 * against the identical two thresholds — with the figures summed first, so the
 * hero and the rows under it can never rank the month differently from each
 * other.
 *
 * NEW: the design system specifies a meter on the hero (§7.1) and says a
 * meter's fill colour is derived from its level (§7.14), but the thresholds
 * were only ever written down per pocket. This adds no number and no
 * threshold; it reuses both.
 */
export function calculateTotal(pockets: readonly Pocket[]): PocketCalculation {
  const base = Money.sum(pockets.map(baseOf));
  const remaining = Money.sum(pockets.map(remainingIn));
  const spent = Money.sum(pockets.map((pocket) => pocket.spent));
  const fraction = base.isZero ? 0 : remaining.ratioTo(base);

  return new PocketCalculation({
    base,
    remaining,
    fraction,
    health: healthOfFraction(fraction),
    over: remaining.isNegative,
    unfunded: base.isZero && spent.isZero,
    spentOut: !base.isZero && remaining.isZero,
  });
}
