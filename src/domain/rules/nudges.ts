/**
 * FR13 — behavioural nudges: one short, non-shaming observation about the
 * month, from figures the app already has (pocket health, spend velocity,
 * where the month is). In the app only, in Home's one alert slot, at the
 * lowest priority: a nudge shows only when nothing is wrong enough for a real
 * alert. Notifications are separate.
 *
 * The phrasing carries FR13. Every nudge observes a fact the student can
 * check and what it makes possible; none advises, scolds or keeps score. No
 * "you overspent", no "careful", no "you're ahead" (next week they are behind).
 *
 * Wording approved 2026-09-28: nudges 1 and 2 as revised then, 3 as drafted.
 *
 * Pure: no React, no database. Home supplies the figures.
 */

import { AllowancePeriod, daysBetween, daysRemainingIn } from '../dates';
import { Money } from '../money';
import { RolloverPolicy } from '../models/enums';
import { Pocket } from '../models/pocket';
import { PocketThresholds, baseOf, calculatePocket } from './pocketCalculations';
import { dailyBudgetFor } from './velocity';

export const NudgeKind = {
  /** A pocket under a quarter while more than half the month is left. */
  aheadOfMonth: 'aheadOfMonth',
  /** Seven days in a row under the daily amount. */
  steadyWeek: 'steadyWeek',
  /** Three days or fewer to payday, with money left that will carry. */
  spareNearPayday: 'spareNearPayday',
} as const;
export type NudgeKind = (typeof NudgeKind)[keyof typeof NudgeKind];

/** Where the nudge's one action goes. */
export type NudgeAction = 'adjustSplit' | 'goals' | 'pocketSettings';

export interface Nudge {
  readonly kind: NudgeKind;
  readonly title: string;
  readonly message: string;
  readonly action: NudgeAction;
}

/** A steady week is seven days: long enough to be a habit, short enough to notice. */
export const STEADY_WEEK_DAYS = 7;
/** Near payday is three days or fewer. */
export const NEAR_PAYDAY_DAYS = 3;

export interface NudgeInputs {
  readonly pockets: readonly Pocket[];
  readonly period: AllowancePeriod;
  readonly daysRemaining: number;
  /**
   * What was spent on each whole day of the period so far, from its first day
   * to yesterday, oldest first (`dailySpendsInPeriod`).
   */
  readonly spentByDay: readonly Money[];
  /** The goal a surplus would go to: the default sweep goal, else the first goal. */
  readonly goalName: string | null;
  /** Nudges the student put away today. */
  readonly dismissed: ReadonlySet<NudgeKind>;
}

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

/** The one nudge worth saying today, or null. Ahead-of-month first: it is the one that can still change the month. */
export function nudgeFor(inputs: NudgeInputs): Nudge | null {
  const candidates = [aheadOfMonth(inputs), spareNearPayday(inputs), steadyWeek(inputs)];
  return candidates.find((nudge) => nudge !== null && !inputs.dismissed.has(nudge.kind)) ?? null;
}

function aheadOfMonth({ pockets, period, daysRemaining }: NudgeInputs): Nudge | null {
  const periodDays = daysBetween(period.start, period.end) + 1;
  if (daysRemaining <= periodDays / 2) return null;

  const low = pockets
    .map((pocket) => ({ pocket, calc: calculatePocket(pocket) }))
    .filter(({ calc }) => !calc.unfunded && calc.fraction > 0 && calc.fraction < PocketThresholds.caution)
    .sort((a, b) => a.calc.fraction - b.calc.fraction)[0];
  if (low === undefined) return null;

  return {
    kind: NudgeKind.aheadOfMonth,
    title: `${low.pocket.name} is ahead of the month`,
    message: `${low.calc.remaining.format()} left with ${days(daysRemaining)} to go. You can move money between pockets any time.`,
    action: 'adjustSplit',
  };
}

/**
 * Seven days, each under its own daily amount — the one the hero showed that
 * morning: what the pockets held at the start of the day, divided by the days
 * to payday from it, that day included (`dailyBudgetFor` over
 * `daysRemainingIn`, the hero's own rule). Not today's
 * amount: a bar that rises as the student succeeds measures nothing.
 *
 * "Spare" is against the plan the week started with. Spending exactly the
 * daily amount keeps the daily amount the same, so the week's plan is seven
 * times the amount it started with; spare is that less what the week cost.
 * (Adding up each day's leftover instead would count the same rand again on
 * every later day, since a rand unspent today raises every day after.) With
 * every day under its own amount this is never negative.
 *
 * The pockets' starting money is their allocation and carry-in as they stand
 * now; an allowance changed mid-week moves the earlier days' amounts with it.
 */
function steadyWeek({ pockets, period, spentByDay, goalName }: NudgeInputs): Nudge | null {
  if (spentByDay.length < STEADY_WEEK_DAYS) return null;
  const base = Money.sum(pockets.map(baseOf));
  const weekStart = spentByDay.length - STEADY_WEEK_DAYS;

  let spentBefore = Money.sum(spentByDay.slice(0, weekStart));
  let firstAmount: Money | null = null;
  let weekSpent = Money.zero;
  for (let i = weekStart; i < spentByDay.length; i++) {
    const day = new Date(period.start.getFullYear(), period.start.getMonth(), period.start.getDate() + i);
    const amount = dailyBudgetFor(base.subtract(spentBefore), daysRemainingIn(period, day));
    const spent = spentByDay[i];
    if (!amount.isPositive || spent.gt(amount)) return null;
    firstAmount ??= amount;
    weekSpent = weekSpent.add(spent);
    spentBefore = spentBefore.add(spent);
  }
  // A week of nothing logged is not a steady week; it may be a week of not using the app.
  if (firstAmount === null || weekSpent.isZero) return null;
  const spare = firstAmount.multiply(STEADY_WEEK_DAYS).subtract(weekSpent);
  if (!spare.isPositive) return null;

  return {
    kind: NudgeKind.steadyWeek,
    title: 'A steady week',
    message: `Seven days under your daily amount. That's ${spare.format()} spare — at month end it could go to ${goalName ?? 'a savings goal'}.`,
    action: 'goals',
  };
}

function spareNearPayday({ pockets, daysRemaining, goalName }: NudgeInputs): Nudge | null {
  if (daysRemaining > NEAR_PAYDAY_DAYS) return null;
  // Only what will carry: a sweeping pocket already goes to a goal, and a
  // resetting one is not "left" in the sense the sentence means.
  const spare = Money.sum(
    pockets
      .filter((pocket) => pocket.rolloverPolicy === RolloverPolicy.carryOver)
      .map((pocket) => calculatePocket(pocket).remaining)
      .filter((remaining) => remaining.isPositive)
  );
  if (!spare.isPositive) return null;

  return {
    kind: NudgeKind.spareNearPayday,
    title: `${days(daysRemaining)} to payday, ${spare.format()} to spare`,
    message: `Whatever is left carries into next month. If you'd rather save it, a pocket can sweep into ${goalName ?? 'a savings goal'} instead.`,
    action: 'pocketSettings',
  };
}
