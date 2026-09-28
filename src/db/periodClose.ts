/**
 * Closing a period on the handset, and reading back what the close did.
 *
 * `domain/rules/periodClose.ts` decides what happens to every pocket's surplus
 * and returns it as data. Until this file, nothing wrote that data anywhere:
 * the rule was built and tested, and a student's month simply never ended. The
 * app opened on the first Friday to no allowance covering today, and the gate
 * sent them back through onboarding — which then failed, because they already
 * had an `app_user` row.
 *
 * # When it runs
 *
 * On opening into a period later than the student's latest allowance — see
 * `BudgetGate`, which calls `closeElapsedPeriod` before it asks whether there
 * is a month to show. No timer and no background task: a close is only ever
 * observed by someone opening the app, so that is the moment it is needed.
 *
 * # What it writes, in one transaction
 *
 * 1. The goal the close had to invent, if any (a retired pocket holding money
 *    and no default sweep goal).
 * 2. The next allowance, for the period containing today, at the same amount
 *    as the one closing — NSFAS pays the same each month, and Profile is where
 *    a different figure is set.
 * 3. One `budget_pocket` per active template, allocated nothing and carrying
 *    in what the close carried. The student divides the new allowance
 *    themselves (Allocate's "Use last month" is one tap).
 * 4. The `pocket_rollover` rows, pointing at the pockets written in step 3.
 * 5. The goal credits.
 * 6. `allowance.is_closed` on the period that ended.
 *
 * All of it or none of it. `is_closed` and `UNIQUE (from_pocket_id)` make a
 * second run a no-op; a half-run close would be a month whose surplus had
 * moved and whose flag said it had not.
 *
 * # A student who skipped months
 *
 * Closed straight into the period containing today. The periods in between
 * have no allowance and no spending — nobody opened the app to log any — so
 * there is nothing to close in them, and inventing empty allowances for them
 * would write months the student never had.
 */

import { and, eq } from 'drizzle-orm';

import { currentPeriodFor, dateOnly, type AllowancePeriod } from '../domain/dates';
import { Money } from '../domain/money';
import {
  AllowanceSource,
  PayoutStatus,
  RolloverAction,
  SyncStatus,
  rolloverActionFromWire,
} from '../domain/models/enums';
import { closePeriod } from '../domain/rules/periodClose';
import { newId } from './client';
import { isoDate } from './conversions';
import { goalsFor } from './goals';
import {
  activeTemplatePocketsFor,
  allowanceById,
  latestAllowanceFor,
  nextAllowanceAfter,
  pocketsIn,
  type CurrentAllowance,
} from './pockets';
import {
  allowance,
  budgetPocket,
  pocketRollover,
  savingsGoal,
  userPocketTemplate,
} from './schema';
import type { Database, Readable } from './types';

/** What a close did, in the terms the gate needs to tell Home about it. */
export interface ClosedPeriod {
  readonly closedAllowanceId: string;
  readonly closedPeriod: AllowancePeriod;
  readonly openedAllowanceId: string;
  readonly openedPeriod: AllowancePeriod;
}

/**
 * Closes the student's latest period if today is past its end, and opens the
 * period containing today. Returns null when there was nothing to close —
 * which is every launch but one a month.
 *
 * Null too before onboarding (no allowance at all) and when the latest period
 * is still running or has not started. A clock set backwards is not a reason
 * to close anything.
 */
export function closeElapsedPeriod(
  db: Database,
  { userId, asOf = new Date() }: { userId: string; asOf?: Date }
): ClosedPeriod | null {
  return db.transaction((tx) => {
    const latest = latestAllowanceFor(tx, userId);
    if (latest === null) return null;
    if (dateOnly(asOf) <= latest.period.end) return null;

    const opened = currentPeriodFor(asOf);
    const pockets = pocketsIn(tx, latest.allowanceId);
    const templates = activeTemplatePocketsFor(tx, userId);
    const result = closePeriod({
      pockets,
      activeTemplates: templates,
      goals: goalsFor(tx, userId),
      isAlreadyClosed: latest.isClosed,
      fallbackGoalId: newId(),
    });

    const at = asOf.getTime();
    const pending = { syncStatus: SyncStatus.pending, updatedAt: at };

    // 1. The goal the close invented, before anything points at it.
    if (result.newGoal !== null) {
      tx.insert(savingsGoal)
        .values({
          goalId: result.newGoal.goalId,
          userId,
          name: result.newGoal.name,
          targetAmount: result.newGoal.target.cents,
          // Credited in step 5 like every other goal, so there is one path
          // by which money reaches a goal.
          savedAmount: 0,
          isDefaultSweep: true,
          isSystem: true,
          createdAt: at,
          ...pending,
        })
        .run();
    }

    // 2. The next allowance.
    const openedAllowanceId = newId();
    tx.insert(allowance)
      .values({
        allowanceId: openedAllowanceId,
        userId,
        amountCents: latest.amount.cents,
        periodStart: isoDate(opened.start),
        periodEnd: isoDate(opened.end),
        payoutStatus: PayoutStatus.active,
        source: AllowanceSource.manual,
        isClosed: false,
        closedAt: null,
        disbursedOn: isoDate(opened.start),
        createdAt: at,
        ...pending,
      })
      .run();

    // 3. Its pockets. An allowance that was closed by an earlier run and never
    // followed (which the transaction makes impossible, but an older build
    // might have left) still gets a pocket per template, just with nothing
    // carried — the student must not arrive at a month with no pockets in it.
    const carried = result.wasAlreadyClosed
      ? templates.map((template) => ({ templateId: template.templateId, carriedIn: Money.zero }))
      : result.nextPeriodPockets;

    const pocketIdByTemplate = new Map<string, string>();
    for (const next of carried) {
      const pocketId = newId();
      pocketIdByTemplate.set(next.templateId, pocketId);
      tx.insert(budgetPocket)
        .values({
          pocketId,
          allowanceId: openedAllowanceId,
          templateId: next.templateId,
          allocatedAmount: 0,
          carriedInAmount: next.carriedIn.cents,
          spentAmount: 0,
          createdAt: at,
          ...pending,
        })
        .run();
    }

    // 4. What happened to each pocket's surplus.
    for (const entry of result.rollovers) {
      const toPocketId =
        entry.toTemplateId === null ? null : (pocketIdByTemplate.get(entry.toTemplateId) ?? null);
      if (entry.action === RolloverAction.carryOver && toPocketId === null) {
        // `closePeriod` only carries into an active template, and step 3
        // wrote a pocket for every one. Reaching here is a bug, and writing
        // the row anyway would break its destination constraint.
        throw new Error(`carried surplus from ${entry.fromPocketId} has no pocket to land in`);
      }
      tx.insert(pocketRollover)
        .values({
          rolloverId: newId(),
          fromPocketId: entry.fromPocketId,
          toPocketId,
          toGoalId: entry.goalId,
          amountCents: entry.surplus.cents,
          actionTaken: entry.action,
          closedAt: at,
          wasUserOverride: entry.wasUserOverride,
          ...pending,
        })
        .run();
    }

    // 5. The goals. A real goal that reaches its target is marked achieved on
    // the close that got it there; a system goal never is (see `SavingsGoal`).
    for (const credit of result.goalCredits) {
      const row = tx
        .select()
        .from(savingsGoal)
        .where(and(eq(savingsGoal.goalId, credit.goalId), eq(savingsGoal.userId, userId)))
        .get();
      if (row === undefined) {
        throw new Error(`goal ${credit.goalId} vanished during the close`);
      }
      const saved = row.savedAmount + credit.amount.cents;
      const reached = !row.isSystem && row.achievedAt === null && saved >= row.targetAmount;
      tx.update(savingsGoal)
        .set({ savedAmount: saved, ...(reached ? { achievedAt: at } : {}), ...pending })
        .where(eq(savingsGoal.goalId, credit.goalId))
        .run();
    }

    // 6. The period that ended.
    if (!latest.isClosed) {
      tx.update(allowance)
        .set({ isClosed: true, closedAt: at, ...pending })
        .where(eq(allowance.allowanceId, latest.allowanceId))
        .run();
    }

    return {
      closedAllowanceId: latest.allowanceId,
      closedPeriod: latest.period,
      openedAllowanceId,
      openedPeriod: opened,
    };
  });
}

/** One pocket's surplus and where it went. */
export interface CloseMove {
  readonly templateId: string;
  readonly pocketName: string;
  readonly colourIndex: number;
  readonly iconKey: string;
  readonly amount: Money;
  readonly action: RolloverAction;
  /** The goal a sweep landed in. Null for a carry-over or a reset. */
  readonly goalName: string | null;
  /** True when that goal is one the close made, not one the student set. */
  readonly goalIsSystem: boolean;
  /** True when the student changed the policy for this close only. */
  readonly wasUserOverride: boolean;
}

/** Everything the summary screen draws, read back from what the close stored. */
export interface CloseSummary {
  readonly closed: CurrentAllowance;
  /** The period the close opened. Null only if it has since been deleted. */
  readonly opened: CurrentAllowance | null;
  readonly moves: readonly CloseMove[];
  readonly carried: Money;
  readonly swept: Money;
  readonly reset: Money;
}

/**
 * What the close of `allowanceId` did, or null if it has not been closed.
 *
 * Read from `pocket_rollover` rather than kept from the close itself, so the
 * summary is the same whether it is opened the moment the close ran or from
 * Profile a fortnight later — it is a record, not a notification.
 */
export function closeSummaryFor(
  tx: Readable,
  userId: string,
  allowanceId: string
): CloseSummary | null {
  const closed = allowanceById(tx, allowanceId);
  if (closed === null || !closed.isClosed) return null;

  const rows = tx
    .select({
      templateId: userPocketTemplate.templateId,
      pocketName: userPocketTemplate.name,
      colourIndex: userPocketTemplate.colourIndex,
      iconKey: userPocketTemplate.iconKey,
      displayOrder: userPocketTemplate.displayOrder,
      amountCents: pocketRollover.amountCents,
      actionTaken: pocketRollover.actionTaken,
      wasUserOverride: pocketRollover.wasUserOverride,
      goalName: savingsGoal.name,
      goalIsSystem: savingsGoal.isSystem,
    })
    .from(pocketRollover)
    .innerJoin(budgetPocket, eq(budgetPocket.pocketId, pocketRollover.fromPocketId))
    .innerJoin(userPocketTemplate, eq(userPocketTemplate.templateId, budgetPocket.templateId))
    .leftJoin(savingsGoal, eq(savingsGoal.goalId, pocketRollover.toGoalId))
    .where(and(eq(budgetPocket.allowanceId, allowanceId), eq(userPocketTemplate.userId, userId)))
    .all()
    .sort((a, b) => a.displayOrder - b.displayOrder || a.templateId.localeCompare(b.templateId));

  const moves: CloseMove[] = rows.map((row) => ({
    templateId: row.templateId,
    pocketName: row.pocketName,
    colourIndex: row.colourIndex,
    iconKey: row.iconKey,
    amount: new Money(row.amountCents),
    action: rolloverActionFromWire(row.actionTaken),
    goalName: row.goalName ?? null,
    goalIsSystem: row.goalIsSystem ?? false,
    wasUserOverride: row.wasUserOverride,
  }));

  const total = (action: RolloverAction) =>
    Money.sum(moves.filter((move) => move.action === action).map((move) => move.amount));

  return {
    closed,
    opened: nextAllowanceAfter(tx, userId, closed.period.end),
    moves,
    carried: total(RolloverAction.carryOver),
    swept: total(RolloverAction.sweepToSavings),
    reset: total(RolloverAction.reset),
  };
}

/**
 * The student's most recently closed allowance, or null before their first
 * close. What Profile's "Last month" row opens.
 */
export function latestClosedAllowanceId(tx: Readable, userId: string): string | null {
  const row = tx
    .select({ allowanceId: allowance.allowanceId, periodStart: allowance.periodStart })
    .from(allowance)
    .where(and(eq(allowance.userId, userId), eq(allowance.isClosed, true)))
    .all()
    .sort((a, b) => b.periodStart.localeCompare(a.periodStart))[0];
  return row?.allowanceId ?? null;
}
