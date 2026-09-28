import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Every write here reaches `client.ts` for `newId`, which loads expo-sqlite.
let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { eq } from 'drizzle-orm';

import { Money } from '../domain/money';
import { RolloverPolicy } from '../domain/models/enums';
import { allTemplatesFor, currentAllowanceFor, pocketsIn } from './pockets';
import { savingsGoal, appUser } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

const {
  AllowanceBelowSplit,
  PocketCountRefused,
  PocketNameRefused,
  archiveTemplate,
  createAllowance,
  createStudent,
  createTemplate,
  restoreTemplate,
  saveAllocation,
  updateAllowanceAmount,
  updateTemplate,
} = await import('./budget');
const { GoalRefused, createGoal, deleteGoal, goalViewsFor, setDefaultSweepGoal, updateGoal } =
  await import('./goals');
const { setBiometricEnabled, studentFor, updateDisplayName, updatePinHash } = await import(
  './student'
);

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
const NOW = new Date(2025, 8, 20, 14, 30);

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
  createStudent(db, { userId: USER_ID, displayName: 'Naledi', pinHash: 'hash-1', now: NOW });
});

afterEach(() => close());

function templates(count: number): string[] {
  return Array.from({ length: count }, (_, i) =>
    createTemplate(db, { userId: USER_ID, name: `Pocket ${i + 1}`, colourIndex: i % 10, now: NOW })
  );
}

describe('updateAllowanceAmount', () => {
  it('changes this period’s allowance', () => {
    const [a, b, c] = templates(3);
    const allowanceId = createAllowance(db, { userId: USER_ID, amount: Money.rands(3000), asOf: NOW });
    saveAllocation(db, {
      allowanceId,
      entries: [a, b, c].map((templateId) => ({ templateId, amount: Money.rands(500) })),
    });

    updateAllowanceAmount(db, { allowanceId, amount: Money.rands(3500) });
    expect(currentAllowanceFor(db, USER_ID, NOW)!.amount.cents).toBe(Money.rands(3500).cents);
  });

  it('refuses to shrink under the split already saved, and says by how much', () => {
    const [a, b, c] = templates(3);
    const allowanceId = createAllowance(db, { userId: USER_ID, amount: Money.rands(3000), asOf: NOW });
    saveAllocation(db, {
      allowanceId,
      entries: [a, b, c].map((templateId) => ({ templateId, amount: Money.rands(1000) })),
    });

    expect(() => updateAllowanceAmount(db, { allowanceId, amount: Money.rands(2000) })).toThrow(
      AllowanceBelowSplit
    );
    expect(currentAllowanceFor(db, USER_ID, NOW)!.amount.cents).toBe(Money.rands(3000).cents);
  });

  it('refuses nothing and a missing allowance', () => {
    const allowanceId = createAllowance(db, { userId: USER_ID, amount: Money.rands(3000), asOf: NOW });
    expect(() => updateAllowanceAmount(db, { allowanceId, amount: Money.zero })).toThrow(RangeError);
    expect(() =>
      updateAllowanceAmount(db, { allowanceId: 'nope', amount: Money.rands(10) })
    ).toThrow(RangeError);
  });
});

describe('updateTemplate', () => {
  it('changes name, look, essential and rollover, and every period sees it', () => {
    const [a, b, c] = templates(3);
    const allowanceId = createAllowance(db, { userId: USER_ID, amount: Money.rands(3000), asOf: NOW });
    saveAllocation(db, {
      allowanceId,
      entries: [a, b, c].map((templateId) => ({ templateId, amount: Money.rands(100) })),
    });

    updateTemplate(db, {
      userId: USER_ID,
      templateId: a,
      changes: {
        name: '  Groceries ',
        iconKey: 'utensils',
        colourIndex: 7,
        isEssential: true,
        rolloverPolicy: RolloverPolicy.sweepToSavings,
      },
    });

    const pocket = pocketsIn(db, allowanceId).find((p) => p.templateId === a)!;
    expect(pocket.name).toBe('Groceries');
    expect(pocket.iconKey).toBe('utensils');
    expect(pocket.colourIndex).toBe(7);
    expect(pocket.isEssential).toBe(true);
    expect(pocket.rolloverPolicy).toBe(RolloverPolicy.sweepToSavings);
  });

  it('refuses a name another pocket has, whatever its case, retired pockets included', () => {
    const [a, , , d] = templates(4);
    archiveTemplate(db, { userId: USER_ID, templateId: d });
    expect(() =>
      updateTemplate(db, { userId: USER_ID, templateId: a, changes: { name: 'pocket 2' } })
    ).toThrow(PocketNameRefused);
    expect(() =>
      updateTemplate(db, { userId: USER_ID, templateId: a, changes: { name: 'POCKET 4' } })
    ).toThrow(PocketNameRefused);
    // Keeping its own name is not a clash.
    updateTemplate(db, { userId: USER_ID, templateId: a, changes: { name: 'Pocket 1' } });
  });

  it('refuses another student’s pocket and a hue off the ramp', () => {
    const [a] = templates(3);
    expect(() =>
      updateTemplate(db, { userId: 'someone-else', templateId: a, changes: { name: 'Mine' } })
    ).toThrow(RangeError);
    expect(() =>
      updateTemplate(db, { userId: USER_ID, templateId: a, changes: { colourIndex: 10 } })
    ).toThrow(RangeError);
  });
});

describe('archiveTemplate and restoreTemplate', () => {
  it('retires a pocket without touching this month’s row, and brings it back', () => {
    const [a, b, c, d] = templates(4);
    const allowanceId = createAllowance(db, { userId: USER_ID, amount: Money.rands(3000), asOf: NOW });
    saveAllocation(db, {
      allowanceId,
      entries: [a, b, c, d].map((templateId) => ({ templateId, amount: Money.rands(100) })),
    });

    archiveTemplate(db, { userId: USER_ID, templateId: d });
    expect(allTemplatesFor(db, USER_ID).find((t) => t.pocket.templateId === d)!.isActive).toBe(false);
    // This month still has it, with its money.
    expect(pocketsIn(db, allowanceId).map((p) => p.templateId)).toContain(d);

    restoreTemplate(db, { userId: USER_ID, templateId: d });
    expect(allTemplatesFor(db, USER_ID).find((t) => t.pocket.templateId === d)!.isActive).toBe(true);
  });

  it('keeps BR-09’s floor of three', () => {
    const [a] = templates(3);
    expect(() => archiveTemplate(db, { userId: USER_ID, templateId: a })).toThrow(PocketCountRefused);
  });

  it('keeps BR-09’s ceiling of ten', () => {
    const all = templates(11);
    archiveTemplate(db, { userId: USER_ID, templateId: all[10] });
    // Ten active now; the eleventh cannot come back.
    expect(() => restoreTemplate(db, { userId: USER_ID, templateId: all[10] })).toThrow(
      PocketCountRefused
    );
  });

  it('lists active before retired', () => {
    const [a] = templates(4);
    archiveTemplate(db, { userId: USER_ID, templateId: a });
    const order = allTemplatesFor(db, USER_ID).map((t) => [t.pocket.templateId, t.isActive]);
    expect(order[order.length - 1]).toEqual([a, false]);
    expect(order[0][1]).toBe(true);
  });
});

describe('student', () => {
  it('reads and renames', () => {
    updateDisplayName(db, { userId: USER_ID, displayName: '  Naledi M ' });
    expect(studentFor(db, USER_ID)!.displayName).toBe('Naledi M');
    expect(() => updateDisplayName(db, { userId: USER_ID, displayName: '   ' })).toThrow(RangeError);
    expect(studentFor(db, 'nobody')).toBeNull();
  });

  it('changes the PIN hash and the biometric flag without owing the server anything', () => {
    db.update(appUser).set({ syncStatus: 'SYNCED' }).where(eq(appUser.userId, USER_ID)).run();
    updatePinHash(db, { userId: USER_ID, pinHash: 'hash-2' });
    setBiometricEnabled(db, { userId: USER_ID, enabled: true });

    const student = studentFor(db, USER_ID)!;
    expect(student.pinHash).toBe('hash-2');
    expect(student.biometricEnabled).toBe(true);
    // Local-only columns: nothing to push.
    const row = db.select().from(appUser).where(eq(appUser.userId, USER_ID)).get()!;
    expect(row.syncStatus).toBe('SYNCED');
    expect(() => updatePinHash(db, { userId: USER_ID, pinHash: '' })).toThrow(RangeError);
  });
});

describe('goals', () => {
  it('makes the first goal where sweeps land, and moves that on request', () => {
    const laptop = createGoal(db, { userId: USER_ID, name: 'Laptop', target: Money.rands(8000) });
    const trip = createGoal(db, { userId: USER_ID, name: 'Trip home', target: Money.rands(1200) });

    let views = goalViewsFor(db, USER_ID);
    expect(views.find((v) => v.goal.goalId === laptop)!.goal.isDefaultSweep).toBe(true);
    expect(views.find((v) => v.goal.goalId === trip)!.goal.isDefaultSweep).toBe(false);

    setDefaultSweepGoal(db, { userId: USER_ID, goalId: trip });
    views = goalViewsFor(db, USER_ID);
    expect(views.filter((v) => v.goal.isDefaultSweep).map((v) => v.goal.goalId)).toEqual([trip]);
    // The default is listed first.
    expect(views[0].goal.goalId).toBe(trip);
  });

  it('refuses an empty name and a target of nothing', () => {
    expect(() => createGoal(db, { userId: USER_ID, name: ' ', target: Money.rands(10) })).toThrow(
      GoalRefused
    );
    expect(() => createGoal(db, { userId: USER_ID, name: 'Laptop', target: Money.zero })).toThrow(
      GoalRefused
    );
  });

  it('marks a goal reached, and un-reached, as its target moves', () => {
    const goalId = createGoal(db, { userId: USER_ID, name: 'Laptop', target: Money.rands(1000) });
    db.update(savingsGoal).set({ savedAmount: Money.rands(600).cents }).where(eq(savingsGoal.goalId, goalId)).run();

    updateGoal(db, { userId: USER_ID, goalId, target: Money.rands(500), now: NOW });
    expect(goalViewsFor(db, USER_ID)[0].achievedAt?.getTime()).toBe(NOW.getTime());

    updateGoal(db, { userId: USER_ID, goalId, target: Money.rands(900) });
    expect(goalViewsFor(db, USER_ID)[0].achievedAt).toBeNull();
  });

  it('turns a system goal into the student’s own when they give it a target', () => {
    db.insert(savingsGoal)
      .values({
        goalId: 'system',
        userId: USER_ID,
        name: 'Carried over',
        targetAmount: 5000,
        savedAmount: 5000,
        isDefaultSweep: true,
        isSystem: true,
        createdAt: NOW.getTime(),
        updatedAt: NOW.getTime(),
      })
      .run();

    // A rename alone leaves it the app's pot.
    updateGoal(db, { userId: USER_ID, goalId: 'system', name: 'Leftovers' });
    expect(goalViewsFor(db, USER_ID)[0].goal.isSystem).toBe(true);
    expect(goalViewsFor(db, USER_ID)[0].achievedAt).toBeNull();

    updateGoal(db, { userId: USER_ID, goalId: 'system', target: Money.rands(2000) });
    const [view] = goalViewsFor(db, USER_ID);
    expect(view.goal.isSystem).toBe(false);
    expect(view.goal.name).toBe('Leftovers');
  });

  it('deletes only a goal holding nothing, and hands the sweep on', () => {
    const laptop = createGoal(db, { userId: USER_ID, name: 'Laptop', target: Money.rands(8000) });
    const trip = createGoal(db, { userId: USER_ID, name: 'Trip home', target: Money.rands(1200) });
    db.update(savingsGoal).set({ savedAmount: 100 }).where(eq(savingsGoal.goalId, trip)).run();

    expect(() => deleteGoal(db, { userId: USER_ID, goalId: trip })).toThrow(GoalRefused);

    deleteGoal(db, { userId: USER_ID, goalId: laptop });
    const views = goalViewsFor(db, USER_ID);
    expect(views.map((v) => v.goal.goalId)).toEqual([trip]);
    expect(views[0].goal.isDefaultSweep).toBe(true);
  });
});
