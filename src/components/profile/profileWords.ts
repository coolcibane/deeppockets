/**
 * The words Profile uses for things the student configured.
 *
 * Plain functions, free of React and the theme, so the sentences are tested
 * and every screen that names a rollover policy names it the same way.
 */

import { upcomingPaydays } from '../../domain/dates';
import type { Money } from '../../domain/money';
import { RolloverPolicy } from '../../domain/models/enums';
import type { SavingsGoal } from '../../domain/models/pocket';
import { CalendarMonth } from '../../domain/rules/calendar';

/** A policy as a consequence, short enough for a row's sub-line. */
export const POLICY_SHORT: Record<RolloverPolicy, string> = {
  [RolloverPolicy.carryOver]: 'Leftovers stay',
  [RolloverPolicy.sweepToSavings]: 'Leftovers go to savings',
  [RolloverPolicy.reset]: 'Starts fresh',
};

/** The three choices as the segmented control labels them. */
export const POLICY_SEGMENTS: readonly { value: RolloverPolicy; label: string }[] = [
  { value: RolloverPolicy.carryOver, label: 'Keep' },
  { value: RolloverPolicy.sweepToSavings, label: 'Save' },
  { value: RolloverPolicy.reset, label: 'Let go' },
];

/**
 * The full sentence under the control, which says what the short label means
 * and — for a sweep — where the money will actually land, because a sweep with
 * no goal quietly becomes a carry-over (`closePeriod`).
 */
export function policySentence(policy: RolloverPolicy, sweepGoal: SavingsGoal | null): string {
  switch (policy) {
    case RolloverPolicy.carryOver:
      return 'Whatever is left at the end of the month stays in this pocket.';
    case RolloverPolicy.sweepToSavings:
      return sweepGoal === null
        ? 'Whatever is left goes to your savings goal — but you have none yet, so it stays in this pocket until you make one.'
        : `Whatever is left at the end of the month goes to ${sweepGoal.name}.`;
    case RolloverPolicy.reset:
      return 'This pocket starts each month from nothing. Whatever is left is not carried.';
  }
}

/** A pocket row's sub-line in Profile: what it does at close, and whether it is essential. */
export function templateSubLine({
  policy,
  isEssential,
  retired,
}: {
  policy: RolloverPolicy;
  isEssential: boolean;
  retired: boolean;
}): string {
  if (retired) return 'Retired';
  return isEssential ? `Essential · ${POLICY_SHORT[policy]}` : POLICY_SHORT[policy];
}

/**
 * "First Friday · next 3 October". Payday is not a setting (§7.18): NSFAS pays
 * on the first Friday, so the row says the rule and the next date it gives.
 */
export function paydayLine(today: Date): string {
  const [next] = upcomingPaydays(today, { count: 1 });
  if (next === undefined) return 'First Friday';
  return `First Friday · next ${next.getDate()} ${CalendarMonth.monthNames[next.getMonth()]}`;
}

/**
 * A goal's progress in words. No meter: §2.4's health colours belong to
 * pockets and a goal is not one (§7.14), and a violet bar would be violet as
 * status (§1 rule 1) — so the figure carries it alone. A system goal shows its
 * balance only, never "of" a target it did not choose (see `SavingsGoal`).
 */
export function goalProgressLine(goal: SavingsGoal, reachedOn: Date | null): string {
  if (goal.isSystem) return 'Kept for you from a retired pocket';
  if (reachedOn !== null) return `Reached · target ${goal.target.format()}`;
  return `of ${goal.target.format()} · ${remainingTo(goal).format()} to go`;
}

function remainingTo(goal: SavingsGoal): Money {
  return goal.target.subtract(goal.saved);
}
