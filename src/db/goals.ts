/**
 * Savings goals (FR-12): the student's own targets, read and written.
 *
 * A goal is not a pocket (DESIGN_SYSTEM.md §7.14). A pocket is allocated on
 * purpose at the start of a period; a goal receives what survives one, when a
 * pocket's rollover policy sweeps at period close. So goals have their own file
 * rather than a corner of `pockets.ts`, and nothing here knows about a period.
 *
 * Reads and writes together, unlike the pocket files: a goal has no ledger and
 * no split, so there is no second writer for this file to be kept apart from.
 * The one other thing that changes a goal is the close, which only ever adds to
 * `saved_amount` (`closeElapsedPeriod`).
 *
 * # What a student can and cannot do to a goal
 *
 * Name it, give it a target, and nominate it as where sweeps land. Delete it
 * only while it holds nothing: there is no path that moves saved money out of
 * a goal, so deleting one with money in it would make that money vanish.
 *
 * A system goal (the pot the close makes for a retired pocket's balance)
 * becomes the student's own the moment they give it a target of their choosing.
 *
 * Synchronous, matching the driver. See `types.ts`.
 */

import { and, asc, desc, eq, ne } from 'drizzle-orm';

import { Money } from '../domain/money';
import { SyncStatus } from '../domain/models/enums';
import { SavingsGoal } from '../domain/models/pocket';
import { newId } from './client';
import { recordDeletionIn } from './syncOutbox';
import { fromEpochMsOrNull, fromIsoDateOrNull } from './conversions';
import { savingsGoal } from './schema';
import type { Database, Readable, Transactor } from './types';

/** The column's own limit (`goal_name_length`). */
export const MAX_GOAL_NAME = 60;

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

/** A goal write the student can correct, with the reason in their words. */
export class GoalRefused extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GoalRefused';
  }
}

function checkedName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) throw new GoalRefused('Give the goal a name.');
  if (trimmed.length > MAX_GOAL_NAME) {
    throw new GoalRefused(`Keep it to ${MAX_GOAL_NAME} characters.`);
  }
  return trimmed;
}

function checkedTarget(target: Money): Money {
  if (!target.isPositive) throw new GoalRefused('A goal needs a target above R0,00.');
  return target;
}

/**
 * Clears every other goal's sweep flag, so the one about to take it can.
 * `idx_goal_one_default_per_user` allows one, and a second would fail the write.
 */
function clearDefaultSweep(tx: Transactor, userId: string, except: string, at: number): void {
  tx.update(savingsGoal)
    .set({ isDefaultSweep: false, syncStatus: SyncStatus.pending, updatedAt: at })
    .where(
      and(
        eq(savingsGoal.userId, userId),
        eq(savingsGoal.isDefaultSweep, true),
        ne(savingsGoal.goalId, except)
      )
    )
    .run();
}

/**
 * A new goal. When it is the student's first, it becomes where sweeps land
 * whether or not they asked: a sweep with no goal quietly becomes a carry-over
 * (`closePeriod`), so a student who made one goal and set a pocket to sweep
 * would otherwise find the sweep never happened.
 */
export function createGoal(
  db: Database,
  {
    userId,
    name,
    target,
    isDefaultSweep = false,
    now = new Date(),
  }: { userId: string; name: string; target: Money; isDefaultSweep?: boolean; now?: Date }
): string {
  const goalName = checkedName(name);
  checkedTarget(target);

  return db.transaction((tx) => {
    const goalId = newId();
    const at = now.getTime();
    const isFirst = tx
      .select({ goalId: savingsGoal.goalId })
      .from(savingsGoal)
      .where(eq(savingsGoal.userId, userId))
      .limit(1)
      .all().length === 0;
    const becomesDefault = isDefaultSweep || isFirst;
    if (becomesDefault) clearDefaultSweep(tx, userId, goalId, at);

    tx.insert(savingsGoal)
      .values({
        goalId,
        userId,
        name: goalName,
        targetAmount: target.cents,
        savedAmount: 0,
        isDefaultSweep: becomesDefault,
        isSystem: false,
        targetDate: null,
        achievedAt: null,
        createdAt: at,
        syncStatus: SyncStatus.pending,
        updatedAt: at,
      })
      .run();
    return goalId;
  });
}

/**
 * Renames a goal or moves its target.
 *
 * `achieved_at` follows the target: raise it past what is saved and the goal
 * is no longer reached; lower it to or under and it is, from now. A system goal
 * given a target becomes the student's own (`is_system` cleared), because a
 * target they chose is exactly what a system goal lacks.
 */
export function updateGoal(
  db: Database,
  {
    userId,
    goalId,
    name,
    target,
    now = new Date(),
  }: { userId: string; goalId: string; name?: string; target?: Money; now?: Date }
): void {
  const goalName = name === undefined ? undefined : checkedName(name);
  if (target !== undefined) checkedTarget(target);

  db.transaction((tx) => {
    const row = tx
      .select()
      .from(savingsGoal)
      .where(and(eq(savingsGoal.goalId, goalId), eq(savingsGoal.userId, userId)))
      .get();
    if (row === undefined) throw new RangeError(`no goal ${goalId} for this student`);

    const at = now.getTime();
    const isSystem = target === undefined ? row.isSystem : false;
    const targetCents = target?.cents ?? row.targetAmount;
    const reached = !isSystem && row.savedAmount >= targetCents;
    const achievedAt = reached ? (row.achievedAt ?? at) : null;

    tx.update(savingsGoal)
      .set({
        ...(goalName === undefined ? {} : { name: goalName }),
        targetAmount: targetCents,
        isSystem,
        achievedAt,
        syncStatus: SyncStatus.pending,
        updatedAt: at,
      })
      .where(eq(savingsGoal.goalId, goalId))
      .run();
  });
}

/** Makes this goal the one sweeps land in, and no other. */
export function setDefaultSweepGoal(
  db: Database,
  { userId, goalId, now = new Date() }: { userId: string; goalId: string; now?: Date }
): void {
  db.transaction((tx) => {
    const row = tx
      .select({ goalId: savingsGoal.goalId })
      .from(savingsGoal)
      .where(and(eq(savingsGoal.goalId, goalId), eq(savingsGoal.userId, userId)))
      .get();
    if (row === undefined) throw new RangeError(`no goal ${goalId} for this student`);

    const at = now.getTime();
    clearDefaultSweep(tx, userId, goalId, at);
    tx.update(savingsGoal)
      .set({ isDefaultSweep: true, syncStatus: SyncStatus.pending, updatedAt: at })
      .where(eq(savingsGoal.goalId, goalId))
      .run();
  });
}

/**
 * Deletes a goal that holds nothing.
 *
 * Refused while it holds money, because nothing can move saved money out of a
 * goal and a delete would make it disappear. Rollover rows that pointed here
 * keep their history with `to_goal_id` set null (the foreign key's own rule).
 * If it was where sweeps land, the oldest remaining goal takes that over, for
 * the reason `createGoal` gives.
 */
export function deleteGoal(
  db: Database,
  { userId, goalId, now = new Date() }: { userId: string; goalId: string; now?: Date }
): void {
  db.transaction((tx) => {
    const row = tx
      .select()
      .from(savingsGoal)
      .where(and(eq(savingsGoal.goalId, goalId), eq(savingsGoal.userId, userId)))
      .get();
    if (row === undefined) return;
    if (row.savedAmount > 0) {
      throw new GoalRefused(
        `${row.name} holds ${new Money(row.savedAmount).format()}, and a goal with money in it cannot be deleted.`
      );
    }

    tx.delete(savingsGoal).where(eq(savingsGoal.goalId, goalId)).run();
    recordDeletionIn(tx, { table: 'savings_goal', rowId: goalId, userId, now });

    if (row.isDefaultSweep) {
      const next = tx
        .select({ goalId: savingsGoal.goalId })
        .from(savingsGoal)
        .where(eq(savingsGoal.userId, userId))
        .orderBy(asc(savingsGoal.createdAt), asc(savingsGoal.goalId))
        .limit(1)
        .get();
      if (next !== undefined) {
        tx.update(savingsGoal)
          .set({ isDefaultSweep: true, syncStatus: SyncStatus.pending, updatedAt: now.getTime() })
          .where(eq(savingsGoal.goalId, next.goalId))
          .run();
      }
    }
  });
}
