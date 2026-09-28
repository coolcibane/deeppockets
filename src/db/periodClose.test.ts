import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `periodClose.ts` and `budget.ts` reach `client.ts` for `newId`, which loads
// expo-sqlite. A counter gives the same rows on every run.
let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { eq } from 'drizzle-orm';

import { currentPeriodFor, nextPeriodAfter } from '../domain/dates';
import { Money } from '../domain/money';
import { RolloverAction, RolloverPolicy } from '../domain/models/enums';
import { isoDate } from './conversions';
import { goalViewsFor } from './goals';
import { currentAllowanceFor, pocketsIn } from './pockets';
import { allowance, pocketRollover, savingsGoal, userPocketTemplate } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

const { createAllowance, createStudent, createTemplate, saveAllocation } = await import('./budget');
const { recordSpend } = await import('./ledger');
const { closeElapsedPeriod, closeSummaryFor, latestClosedAllowanceId } = await import(
  './periodClose'
);

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
/** Mid-September 2025. September's first Friday is the 5th. */
const NOW = new Date(2025, 8, 20, 14, 30);
const PERIOD = currentPeriodFor(NOW);
/** The first day of the next period: October's first Friday, the 3rd. */
const PAYDAY = nextPeriodAfter(PERIOD.start).start;

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
  createStudent(db, { userId: USER_ID, displayName: 'Naledi', pinHash: 'hash', now: NOW });
});

afterEach(() => close());

interface Setup {
  allowanceId: string;
  groceries: string;
  transport: string;
  savings: string;
}

/**
 * R3 000 across three pockets: Groceries R1 500 (carry), Transport R1 000
 * (sweep), Savings R500 (reset). Each is then spent from as the test needs.
 */
function month({
  groceriesSpent = 0,
  transportSpent = 0,
  savingsSpent = 0,
}: { groceriesSpent?: number; transportSpent?: number; savingsSpent?: number } = {}): Setup {
  const groceries = createTemplate(db, {
    userId: USER_ID,
    name: 'Groceries',
    colourIndex: 0,
    displayOrder: 0,
    rolloverPolicy: RolloverPolicy.carryOver,
    now: NOW,
  });
  const transport = createTemplate(db, {
    userId: USER_ID,
    name: 'Transport',
    colourIndex: 3,
    displayOrder: 1,
    rolloverPolicy: RolloverPolicy.sweepToSavings,
    now: NOW,
  });
  const savings = createTemplate(db, {
    userId: USER_ID,
    name: 'Savings',
    colourIndex: 6,
    displayOrder: 2,
    rolloverPolicy: RolloverPolicy.reset,
    now: NOW,
  });
  const allowanceId = createAllowance(db, { userId: USER_ID, amount: Money.rands(3000), asOf: NOW });
  saveAllocation(db, {
    allowanceId,
    entries: [
      { templateId: groceries, amount: Money.rands(1500) },
      { templateId: transport, amount: Money.rands(1000) },
      { templateId: savings, amount: Money.rands(500) },
    ],
    now: NOW,
  });

  const pockets = new Map(pocketsIn(db, allowanceId).map((p) => [p.templateId, p.pocketId!]));
  const spend = (templateId: string, rands: number) => {
    if (rands === 0) return;
    recordSpend(db, {
      transactionId: `spend-${templateId}-${rands}`,
      pocketId: pockets.get(templateId)!,
      amount: Money.fromRands(rands),
      occurredAt: NOW,
    });
  };
  spend(groceries, groceriesSpent);
  spend(transport, transportSpent);
  spend(savings, savingsSpent);

  return { allowanceId, groceries, transport, savings };
}

function addGoal({
  goalId,
  name,
  target,
  saved = 0,
  isDefaultSweep = false,
}: {
  goalId: string;
  name: string;
  target: number;
  saved?: number;
  isDefaultSweep?: boolean;
}) {
  db.insert(savingsGoal)
    .values({
      goalId,
      userId: USER_ID,
      name,
      targetAmount: Money.rands(target).cents,
      savedAmount: Money.rands(saved).cents,
      isDefaultSweep,
      createdAt: NOW.getTime(),
      updatedAt: NOW.getTime(),
    })
    .run();
}

describe('closeElapsedPeriod — when it runs', () => {
  it('does nothing before onboarding, when there is no allowance at all', () => {
    expect(closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })).toBeNull();
  });

  it('does nothing while the period is still running, including its last day', () => {
    const { allowanceId } = month();
    expect(closeElapsedPeriod(db, { userId: USER_ID, asOf: NOW })).toBeNull();
    expect(closeElapsedPeriod(db, { userId: USER_ID, asOf: PERIOD.end })).toBeNull();
    expect(db.select().from(allowance).all()).toHaveLength(1);
    expect(currentAllowanceFor(db, USER_ID, NOW)?.allowanceId).toBe(allowanceId);
  });

  it('does nothing for a clock set back before the period started', () => {
    month();
    expect(
      closeElapsedPeriod(db, { userId: USER_ID, asOf: new Date(2025, 7, 1) })
    ).toBeNull();
  });

  it('closes on payday and opens the period containing it', () => {
    const { allowanceId } = month();
    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;

    expect(result.closedAllowanceId).toBe(allowanceId);
    expect(result.openedPeriod.equals(currentPeriodFor(PAYDAY))).toBe(true);

    const opened = currentAllowanceFor(db, USER_ID, PAYDAY)!;
    expect(opened.allowanceId).toBe(result.openedAllowanceId);
    // Same amount as the month that closed: NSFAS pays the same each month.
    expect(opened.amount.cents).toBe(Money.rands(3000).cents);
    expect(opened.isClosed).toBe(false);

    const old = db.select().from(allowance).where(eq(allowance.allowanceId, allowanceId)).get()!;
    expect(old.isClosed).toBe(true);
    expect(old.closedAt).toBe(PAYDAY.getTime());
  });

  it('runs once: a second open the same day changes nothing', () => {
    month({ groceriesSpent: 200 });
    closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY });
    const rolloversAfterFirst = db.select().from(pocketRollover).all().length;

    expect(closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })).toBeNull();
    expect(db.select().from(allowance).all()).toHaveLength(2);
    expect(db.select().from(pocketRollover).all()).toHaveLength(rolloversAfterFirst);
  });

  it('closes a student who skipped a month straight into the period they came back in', () => {
    month({ groceriesSpent: 500 });
    const twoLater = new Date(2025, 10, 20);
    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: twoLater })!;

    expect(result.openedPeriod.contains(twoLater)).toBe(true);
    // No empty October was invented on the way.
    expect(db.select().from(allowance).all()).toHaveLength(2);
    const groceries = pocketsIn(db, result.openedAllowanceId).find((p) => p.name === 'Groceries')!;
    expect(groceries.carriedIn.cents).toBe(Money.rands(1000).cents);
  });

  it('opens a month even when the last one was already flagged closed', () => {
    const { allowanceId } = month();
    db.update(allowance)
      .set({ isClosed: true, closedAt: NOW.getTime() })
      .where(eq(allowance.allowanceId, allowanceId))
      .run();

    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;
    const pockets = pocketsIn(db, result.openedAllowanceId);
    expect(pockets).toHaveLength(3);
    expect(pockets.every((p) => p.carriedIn.isZero)).toBe(true);
    expect(db.select().from(pocketRollover).all()).toHaveLength(0);
  });
});

describe('closeElapsedPeriod — where the money goes', () => {
  it('carries a carry-over pocket into the same template next month', () => {
    const { groceries } = month({ groceriesSpent: 1200 });
    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;

    const next = pocketsIn(db, result.openedAllowanceId).find((p) => p.templateId === groceries)!;
    expect(next.carriedIn.cents).toBe(Money.rands(300).cents);
    // The student divides the new allowance themselves.
    expect(next.allocated.isZero).toBe(true);
    expect(next.spent.isZero).toBe(true);

    const row = db
      .select()
      .from(pocketRollover)
      .all()
      .find((r) => r.actionTaken === RolloverAction.carryOver)!;
    expect(row.toPocketId).toBe(next.pocketId);
    expect(row.toGoalId).toBeNull();
  });

  it('sweeps to the default goal, and marks it reached when the sweep gets it there', () => {
    addGoal({ goalId: 'goal-holiday', name: 'Holiday', target: 1000, saved: 400, isDefaultSweep: true });
    month({ transportSpent: 300 });
    closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY });

    const [goal] = goalViewsFor(db, USER_ID);
    expect(goal.goal.saved.cents).toBe(Money.rands(1100).cents);
    expect(goal.achievedAt?.getTime()).toBe(PAYDAY.getTime());
  });

  it('turns a sweep with no goal into a carry-over rather than losing it', () => {
    const { transport } = month({ transportSpent: 300 });
    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;

    const next = pocketsIn(db, result.openedAllowanceId).find((p) => p.templateId === transport)!;
    expect(next.carriedIn.cents).toBe(Money.rands(700).cents);
    expect(goalViewsFor(db, USER_ID)).toHaveLength(0);
  });

  it('records a reset without carrying it anywhere', () => {
    const { savings } = month();
    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;

    const next = pocketsIn(db, result.openedAllowanceId).find((p) => p.templateId === savings)!;
    expect(next.carriedIn.isZero).toBe(true);
    const row = db
      .select()
      .from(pocketRollover)
      .all()
      .find((r) => r.actionTaken === RolloverAction.reset)!;
    expect(row.amountCents).toBe(Money.rands(500).cents);
  });

  it('sweeps a retired pocket holding money into a system goal it makes, and never resets it', () => {
    const { savings } = month();
    db.update(userPocketTemplate)
      .set({ isActive: false })
      .where(eq(userPocketTemplate.templateId, savings))
      .run();

    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;

    const [goal] = goalViewsFor(db, USER_ID);
    expect(goal.goal.name).toBe('Carried over');
    expect(goal.goal.isSystem).toBe(true);
    expect(goal.goal.isDefaultSweep).toBe(true);
    expect(goal.goal.saved.cents).toBe(Money.rands(500).cents);
    // A system goal is never "reached" — that would congratulate the student
    // for money they did not choose to save.
    expect(goal.achievedAt).toBeNull();
    // And the retired template has no pocket in the new month.
    expect(pocketsIn(db, result.openedAllowanceId).map((p) => p.templateId)).not.toContain(savings);
  });

  it('carries nothing out of an overspent pocket and writes no row for it', () => {
    const { allowanceId, groceries } = month({ groceriesSpent: 1600 });
    const overspent = pocketsIn(db, allowanceId).find((p) => p.templateId === groceries)!;
    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;

    const rows = db.select().from(pocketRollover).all();
    expect(rows.every((r) => r.amountCents > 0)).toBe(true);
    expect(rows.find((r) => r.fromPocketId === overspent.pocketId)).toBeUndefined();
    // A debt is not carried into next month either.
    const next = pocketsIn(db, result.openedAllowanceId).find((p) => p.templateId === groceries)!;
    expect(next.carriedIn.isZero).toBe(true);
  });

  it('conserves every rand: carried + swept + reset is exactly what was left', () => {
    addGoal({ goalId: 'goal-holiday', name: 'Holiday', target: 5000, isDefaultSweep: true });
    const { allowanceId } = month({ groceriesSpent: 1234.56, transportSpent: 99.99, savingsSpent: 10 });
    const left = Money.sum(
      pocketsIn(db, allowanceId).map((p) => p.allocated.add(p.carriedIn).subtract(p.spent))
    );
    closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY });

    const summary = closeSummaryFor(db, USER_ID, allowanceId)!;
    expect(summary.carried.add(summary.swept).add(summary.reset).cents).toBe(left.cents);
  });
});

describe('closeSummaryFor', () => {
  it('is null for a period that has not closed', () => {
    const { allowanceId } = month();
    expect(closeSummaryFor(db, USER_ID, allowanceId)).toBeNull();
  });

  it('reads back every move in display order, with the goal it landed in', () => {
    addGoal({ goalId: 'goal-holiday', name: 'Holiday', target: 5000, isDefaultSweep: true });
    const { allowanceId } = month({ groceriesSpent: 1000, transportSpent: 250 });
    const result = closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY })!;

    const summary = closeSummaryFor(db, USER_ID, allowanceId)!;
    expect(summary.closed.allowanceId).toBe(allowanceId);
    expect(summary.opened?.allowanceId).toBe(result.openedAllowanceId);
    expect(summary.moves.map((m) => [m.pocketName, m.action, m.amount.cents, m.goalName])).toEqual([
      ['Groceries', RolloverAction.carryOver, Money.rands(500).cents, null],
      ['Transport', RolloverAction.sweepToSavings, Money.rands(750).cents, 'Holiday'],
      ['Savings', RolloverAction.reset, Money.rands(500).cents, null],
    ]);
    expect(summary.carried.cents).toBe(Money.rands(500).cents);
    expect(summary.swept.cents).toBe(Money.rands(750).cents);
    expect(summary.reset.cents).toBe(Money.rands(500).cents);
  });

  it('is found again by latestClosedAllowanceId, for Profile', () => {
    const { allowanceId } = month();
    expect(latestClosedAllowanceId(db, USER_ID)).toBeNull();
    closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY });
    expect(latestClosedAllowanceId(db, USER_ID)).toBe(allowanceId);
  });

  it('keeps the new period on the first Friday', () => {
    const result = (month(), closeElapsedPeriod(db, { userId: USER_ID, asOf: PAYDAY }))!;
    const row = db
      .select()
      .from(allowance)
      .where(eq(allowance.allowanceId, result.openedAllowanceId))
      .get()!;
    expect(row.periodStart).toBe(isoDate(PAYDAY));
    expect(row.disbursedOn).toBe(isoDate(PAYDAY));
    expect(PAYDAY.getDay()).toBe(5);
  });
});
