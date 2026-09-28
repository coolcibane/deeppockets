/**
 * FR13 — behavioural nudges: one short, non-shaming observation about the
 * month, from figures the app already has (pocket health, spend velocity,
 * where the month is). In the app only, in Home's one alert slot, at the
 * lowest priority: a nudge shows only when nothing is wrong enough for a real
 * alert. Notifications are separate.
 *
 * The phrasing carries FR13. Every nudge states a fact the student can check,
 * says what it makes possible rather than what they did wrong, and offers the
 * move that acts on it. No "you overspent", no "careful", no scores.
 *
 * WORDING NOT YET APPROVED (2026-09-28): the three texts below are the drafts
 * sent for approval before shipping.
 *
 * Pure: no React, no database. Home supplies the figures.
 */

import { AllowancePeriod, daysBetween } from '../dates';
import { Money } from '../money';
import { RolloverPolicy } from '../models/enums';
import { Pocket } from '../models/pocket';
import { PocketThresholds, calculatePocket } from './pocketCalculations';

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
  /** What is left per day to payday — `calculateVelocity`'s `dailyBudget`. */
  readonly dailyBudget: Money;
  readonly daysRemaining: number;
  /**
   * What was spent on each of the last seven whole days, oldest first. Empty
   * until the month is seven days old.
   */
  readonly lastWeek: readonly Money[];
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
    message: `${low.calc.remaining.format()} left with ${days(daysRemaining)} to go. A small move from a pocket with room now is easier than finding it later.`,
    action: 'adjustSplit',
  };
}

function steadyWeek({ dailyBudget, lastWeek, goalName }: NudgeInputs): Nudge | null {
  if (lastWeek.length < STEADY_WEEK_DAYS || !dailyBudget.isPositive) return null;
  if (lastWeek.some((spent) => spent.gt(dailyBudget))) return null;
  const spent = Money.sum(lastWeek);
  // A week of nothing logged is not a steady week; it may be a week of not using the app.
  if (spent.isZero) return null;
  const ahead = dailyBudget.multiply(STEADY_WEEK_DAYS).subtract(spent);
  if (!ahead.isPositive) return null;

  return {
    kind: NudgeKind.steadyWeek,
    title: 'A steady week',
    message: `Seven days under your daily amount. You're ${ahead.format()} ahead — at month end that could go to ${goalName ?? 'a savings goal'}.`,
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
