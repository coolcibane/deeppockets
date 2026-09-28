/**
 * Savings goals (FR-12): reading them back out as domain objects.
 *
 * A goal is not a pocket (DESIGN_SYSTEM.md §7.14). A pocket is allocated on
 * purpose at the start of a period; a goal receives what survives one, when a
 * pocket's rollover policy sweeps at period close. So goals have their own file
 * rather than a corner of `pockets.ts`, and nothing here knows about a period.
 *
 * Synchronous, matching the driver. See `types.ts`.
 */

import { asc, desc, eq } from 'drizzle-orm';

import { Money } from '../domain/money';
import { SavingsGoal } from '../domain/models/pocket';
import { fromEpochMsOrNull, fromIsoDateOrNull } from './conversions';
import { savingsGoal } from './schema';
import type { Readable } from './types';

/** A goal as the screens need it: the domain object plus what only a screen reads. */
export interface GoalView {
  readonly goal: SavingsGoal;
  /** The date the student is aiming for, if they gave one. */
  readonly targetDate: Date | null;
  /** When `saved` first reached `target`. Never set on a system goal. */
  readonly achievedAt: Date | null;
}

/**
 * Every goal the student has, the default sweep destination first and then
 * oldest first — so the goal a surplus will land in is always at the top of a
 * list that asks "where does my money go".
 */
export function goalsFor(tx: Readable, userId: string): SavingsGoal[] {
  return goalViewsFor(tx, userId).map((view) => view.goal);
}

/** @see goalsFor */
export function goalViewsFor(tx: Readable, userId: string): GoalView[] {
  return tx
    .select()
    .from(savingsGoal)
    .where(eq(savingsGoal.userId, userId))
    .orderBy(
      desc(savingsGoal.isDefaultSweep),
      asc(savingsGoal.createdAt),
      asc(savingsGoal.goalId)
    )
    .all()
    .map((row) => ({
      goal: new SavingsGoal({
        goalId: row.goalId,
        name: row.name,
        target: new Money(row.targetAmount),
        saved: new Money(row.savedAmount),
        isDefaultSweep: row.isDefaultSweep,
        isSystem: row.isSystem,
      }),
      targetDate: fromIsoDateOrNull(row.targetDate),
      achievedAt: fromEpochMsOrNull(row.achievedAt),
    }));
}

/** One goal, or null when there is no such goal for this student. */
export function goalViewFor(
  tx: Readable,
  userId: string,
  goalId: string
): GoalView | null {
  const found = goalViewsFor(tx, userId).find((view) => view.goal.goalId === goalId);
  return found ?? null;
}

/** Whether the student has any goal at all. Profile's empty-state question. */
export function hasGoals(tx: Readable, userId: string): boolean {
  return (
    tx
      .select({ goalId: savingsGoal.goalId })
      .from(savingsGoal)
      .where(eq(savingsGoal.userId, userId))
      .limit(1)
      .all().length > 0
  );
}
