import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `budget.ts` reaches `client.ts` for `newId`, and that file loads expo-sqlite,
// which does not exist under Node. A counter is the better id here anyway: the
// rows are then the same on every run, so a failure names a row a human can
// find.
let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { currentPeriodFor } from '../domain/dates';
import { Money } from '../domain/money';
import { PayoutStatus, RolloverPolicy } from '../domain/models/enums';
import { DEFAULT_POCKET_ICON_KEY } from '../domain/models/pocketTemplate';
import {
  AllocationFailureReason,
  splitEvenly,
} from '../domain/rules/allocation';
import { PocketHealth } from '../domain/models/pocketHealth';
import { calculatePocket } from '../domain/rules/pocketCalculations';
import { isoDate } from './conversions';
import { activeTemplatesFor, currentAllowanceFor, pocketsIn } from './pockets';
import { allowance, appUser, budgetPocket, userPocketTemplate } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

const {
  AllocationRejected,
  clearLocalData,
  completeOnboarding,
  createAllowance,
  createStudent,
  createTemplate,
  disbursementDateFor,
  saveAllocation,
} = await import('./budget');

/**
 * The write path onboarding runs through.
 *
 * These tests read back through `pockets.ts` wherever they can rather than
 * asserting on columns. What matters is not that a row landed but that the
 * screens can see it: a budget written here and unreadable there is the same
 * empty month a tester was getting before any of this existed.
 */

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
const NOW = new Date(2025, 8, 20, 14, 30);
const PERIOD = currentPeriodFor(NOW);

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
  createStudent(db, {
    userId: USER_ID,
    displayName: 'Naledi',
    pinHash: 'sha256-of-a-pin',
    now: NOW,
  });
});

afterEach(() => close());

/** Three pockets, which is BR-09's floor. */
function threeTemplates(): string[] {
  return [
    createTemplate(db, { userId: USER_ID, name: 'Groceries', iconKey: 'shopping-basket', colourIndex: 0, isEssential: true, now: NOW }),
    createTemplate(db, { userId: USER_ID, name: 'Transport', iconKey: 'bus', colourIndex: 3, isEssential: true, now: NOW }),
    createTemplate(db, { userId: USER_ID, name: 'Savings', iconKey: 'piggy-bank', colourIndex: 6, now: NOW }),
  ];
}

describe('createStudent', () => {
  it('writes the row every other table cascades from', () => {
    const rows = db.select().from(appUser).all();
    expect(rows).toHaveLength(1);
    expect(rows[0].displayName).toBe('Naledi');
    expect(rows[0].biometricEnabled).toBe(false);
  });

  it('leaves onboardedAt null, so a half-finished run is not a finished one', () => {
    expect(db.select().from(appUser).all()[0].onboardedAt).toBeNull();
  });

  it('refuses a blank name and a blank PIN hash', () => {
    expect(() =>
      createStudent(db, { userId: 'u2', displayName: '   ', pinHash: 'h' })
    ).toThrow(/name/);
    expect(() =>
      createStudent(db, { userId: 'u2', displayName: 'Thabo', pinHash: '  ' })
    ).toThrow(/PIN hash/);
  });
});

describe('completeOnboarding', () => {
  it('stamps the instant onboarding finished', () => {
    completeOnboarding(db, USER_ID, { now: NOW });
    expect(db.select().from(appUser).all()[0].onboardedAt).toBe(NOW.getTime());
  });

  it('does not move the date on a second call', () => {
    completeOnboarding(db, USER_ID, { now: NOW });
    completeOnboarding(db, USER_ID, { now: new Date(2026, 0, 1) });
    expect(db.select().from(appUser).all()[0].onboardedAt).toBe(NOW.getTime());
  });

  it('throws for a student who does not exist', () => {
    expect(() => completeOnboarding(db, 'nobody')).toThrow(/no student/);
  });
});

describe('clearLocalData', () => {
  it('takes the student and everything that cascades from them', () => {
    const templateIds = threeTemplates();
    const allowanceId = createAllowance(db, {
      userId: USER_ID,
      amount: Money.rands(3000),
      payday: 25,
      asOf: NOW,
    });
    saveAllocation(db, {
      allowanceId,
      entries: templateIds.map((templateId) => ({
        templateId,
        amount: Money.rands(1000),
      })),
      now: NOW,
    });
    expect(pocketsIn(db, allowanceId)).toHaveLength(3);

    clearLocalData(db, USER_ID);

    // Everything, through the cascade from app_user. What the gate then sees
    // is a student with no allowance, which is onboarding again.
    expect(db.select().from(appUser).all()).toHaveLength(0);
    expect(db.select().from(userPocketTemplate).all()).toHaveLength(0);
    expect(db.select().from(budgetPocket).all()).toHaveLength(0);
    expect(currentAllowanceFor(db, USER_ID, NOW)).toBeNull();
  });

  it('leaves another student alone', () => {
    createStudent(db, { userId: 'user-thabo', displayName: 'Thabo', pinHash: 'h', now: NOW });
    createTemplate(db, { userId: 'user-thabo', name: 'Groceries', colourIndex: 0, now: NOW });

    clearLocalData(db, USER_ID);

    expect(activeTemplatesFor(db, 'user-thabo')).toHaveLength(1);
  });

  it('is harmless for a student who is not there', () => {
    expect(() => clearLocalData(db, 'nobody')).not.toThrow();
  });
});

describe('disbursementDateFor', () => {
  it('takes the day in the month the period opens in', () => {
    // September 2025 opens on Friday the 5th; a payday of the 25th is 25 Sep.
    expect(disbursementDateFor(new Date(2025, 8, 5), 25)).toEqual(
      new Date(2025, 8, 25)
    );
  });

  it('pays on the last day of a month that is too short (§7.18)', () => {
    // February 2026 has 28 days, so the 31st is the 28th.
    expect(disbursementDateFor(new Date(2026, 1, 6), 31)).toEqual(
      new Date(2026, 1, 28)
    );
    // And a leap February has 29.
    expect(disbursementDateFor(new Date(2028, 1, 4), 31)).toEqual(
      new Date(2028, 1, 29)
    );
  });

  it('allows a payday before the period opens', () => {
    // Paid on the 2nd, period opens on the first Friday, the 5th. Two
    // different questions, and both answers are correct.
    const disbursed = disbursementDateFor(new Date(2025, 8, 5), 2);
    expect(disbursed).toEqual(new Date(2025, 8, 2));
    expect(disbursed < new Date(2025, 8, 5)).toBe(true);
  });

  it('refuses anything that is not a day of the month', () => {
    for (const bad of [0, 32, -1, 1.5, Number.NaN]) {
      expect(() => disbursementDateFor(new Date(2025, 8, 5), bad)).toThrow(
        /day of the month/
      );
    }
  });
});

describe('createAllowance', () => {
  it('is readable through the screens straight away', () => {
    createAllowance(db, {
      userId: USER_ID,
      amount: Money.rands(3000),
      payday: 25,
      asOf: NOW,
    });

    const current = currentAllowanceFor(db, USER_ID, NOW);
    expect(current).not.toBeNull();
    expect(current!.amount).toEqual(Money.rands(3000));
    expect(current!.period.contains(NOW)).toBe(true);
    expect(current!.isClosed).toBe(false);
    expect(current!.payoutStatus).toBe(PayoutStatus.active);
  });

  it('puts the period on the first Friday and the payday in disbursed_on', () => {
    const id = createAllowance(db, {
      userId: USER_ID,
      amount: Money.rands(3000),
      payday: 25,
      asOf: NOW,
    });

    const row = db.select().from(allowance).all().find((r) => r.allowanceId === id)!;
    expect(row.periodStart).toBe(isoDate(PERIOD.start));
    expect(row.periodEnd).toBe(isoDate(PERIOD.end));
    expect(row.disbursedOn).toBe(isoDate(new Date(2025, 8, 25)));
  });

  it('refuses a zero or negative allowance', () => {
    for (const amount of [Money.zero, Money.rands(-100)]) {
      expect(() =>
        createAllowance(db, { userId: USER_ID, amount, payday: 5, asOf: NOW })
      ).toThrow(/positive/);
    }
  });

  it('refuses a second allowance for the same period', () => {
    const write = () =>
      createAllowance(db, {
        userId: USER_ID,
        amount: Money.rands(3000),
        payday: 5,
        asOf: NOW,
      });
    write();
    // idx_allowance_one_per_period. Two allowances covering one day would make
    // `currentAllowanceFor` pick between them.
    expect(write).toThrow();
  });
});

describe('createTemplate', () => {
  it('is readable as a PocketTemplate, glyph and hue intact', () => {
    createTemplate(db, {
      userId: USER_ID,
      name: 'Groceries',
      iconKey: 'shopping-basket',
      colourIndex: 4,
      isEssential: true,
      now: NOW,
    });

    const [template] = activeTemplatesFor(db, USER_ID);
    expect(template.name).toBe('Groceries');
    expect(template.iconKey).toBe('shopping-basket');
    expect(template.colourIndex).toBe(4);
  });

  it('defaults the glyph to the identity contract\'s first entry', () => {
    createTemplate(db, { userId: USER_ID, name: 'Something new', colourIndex: 0 });
    expect(activeTemplatesFor(db, USER_ID)[0].iconKey).toBe(DEFAULT_POCKET_ICON_KEY);
  });

  it('puts each new pocket after the last, so no two share an order', () => {
    threeTemplates();
    createTemplate(db, { userId: USER_ID, name: 'Laundry', colourIndex: 1, now: NOW });

    const orders = db
      .select({ order: userPocketTemplate.displayOrder })
      .from(userPocketTemplate)
      .all()
      .map((row) => row.order)
      .sort((a, b) => a - b);

    expect(orders).toEqual([0, 1, 2, 3]);
  });

  it('keeps an explicit order when one is given', () => {
    createTemplate(db, { userId: USER_ID, name: 'Rent', colourIndex: 0, displayOrder: 7 });
    expect(
      db.select({ order: userPocketTemplate.displayOrder }).from(userPocketTemplate).all()[0].order
    ).toBe(7);
  });

  it('refuses a blank name and a hue off the ramp', () => {
    expect(() =>
      createTemplate(db, { userId: USER_ID, name: '  ', colourIndex: 0 })
    ).toThrow(/needs a name/);
    for (const colourIndex of [-1, 10, 2.5]) {
      expect(() =>
        createTemplate(db, { userId: USER_ID, name: 'Fine', colourIndex })
      ).toThrow(/ten-hue ramp/);
    }
  });

  it('refuses a duplicate name, which a list could not tell apart', () => {
    createTemplate(db, { userId: USER_ID, name: 'Groceries', colourIndex: 0 });
    expect(() =>
      createTemplate(db, { userId: USER_ID, name: 'Groceries', colourIndex: 1 })
    ).toThrow();
  });

  it('defaults the rollover policy to carry over', () => {
    createTemplate(db, { userId: USER_ID, name: 'Groceries', colourIndex: 0 });
    expect(
      db.select({ policy: userPocketTemplate.rolloverPolicy }).from(userPocketTemplate).all()[0].policy
    ).toBe(RolloverPolicy.carryOver);
  });
});

describe('saveAllocation', () => {
  function fundedMonth(total = Money.rands(3000)): { allowanceId: string; templateIds: string[] } {
    const templateIds = threeTemplates();
    const allowanceId = createAllowance(db, {
      userId: USER_ID,
      amount: total,
      payday: 25,
      asOf: NOW,
    });
    return { allowanceId, templateIds };
  }

  it('creates the pockets and lands the money where Home reads it', () => {
    const { allowanceId, templateIds } = fundedMonth();
    const shares = splitEvenly(Money.rands(3000), 3);

    saveAllocation(db, {
      allowanceId,
      entries: templateIds.map((templateId, i) => ({ templateId, amount: shares[i] })),
      now: NOW,
    });

    const pockets = pocketsIn(db, allowanceId);
    expect(pockets.map((pocket) => pocket.name)).toEqual([
      'Groceries',
      'Transport',
      'Savings',
    ]);
    expect(Money.sum(pockets.map((pocket) => pocket.allocated))).toEqual(
      Money.rands(3000)
    );
  });

  it('leaves every pocket funded rather than unfunded — the point of the step', () => {
    const { allowanceId, templateIds } = fundedMonth();
    const shares = splitEvenly(Money.rands(3000), 3);
    saveAllocation(db, {
      allowanceId,
      entries: templateIds.map((templateId, i) => ({ templateId, amount: shares[i] })),
      now: NOW,
    });

    for (const pocket of pocketsIn(db, allowanceId)) {
      const calculation = calculatePocket(pocket);
      expect(calculation.unfunded, pocket.name).toBe(false);
      expect(calculation.health, pocket.name).toBe(PocketHealth.healthy);
    }
  });

  it('is idempotent: saving again updates rather than duplicating', () => {
    const { allowanceId, templateIds } = fundedMonth();
    const first = templateIds.map((templateId) => ({
      templateId,
      amount: Money.rands(1000),
    }));
    saveAllocation(db, { allowanceId, entries: first, now: NOW });

    const pocketIds = pocketsIn(db, allowanceId).map((pocket) => pocket.pocketId);

    saveAllocation(db, {
      allowanceId,
      entries: [
        { templateId: templateIds[0], amount: Money.rands(1500) },
        { templateId: templateIds[1], amount: Money.rands(1000) },
        { templateId: templateIds[2], amount: Money.rands(500) },
      ],
      now: NOW,
    });

    const after = pocketsIn(db, allowanceId);
    expect(after.map((pocket) => pocket.pocketId)).toEqual(pocketIds);
    expect(after.map((pocket) => pocket.allocated)).toEqual([
      Money.rands(1500),
      Money.rands(1000),
      Money.rands(500),
    ]);
  });

  it('refuses a split that exceeds the allowance (BR-01), and writes nothing', () => {
    const { allowanceId, templateIds } = fundedMonth();

    let thrown: unknown;
    try {
      saveAllocation(db, {
        allowanceId,
        entries: templateIds.map((templateId) => ({
          templateId,
          amount: Money.rands(1500),
        })),
        now: NOW,
      });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(AllocationRejected);
    expect((thrown as InstanceType<typeof AllocationRejected>).validation.has(
      AllocationFailureReason.exceedsAllowance
    )).toBe(true);
    // The whole thing rolled back: a partly-written split is a month whose
    // pockets do not add up to the figure above them.
    expect(pocketsIn(db, allowanceId)).toHaveLength(0);
  });

  it('refuses fewer than three pockets (BR-09)', () => {
    const templateIds = [
      createTemplate(db, { userId: USER_ID, name: 'Groceries', colourIndex: 0, now: NOW }),
      createTemplate(db, { userId: USER_ID, name: 'Transport', colourIndex: 1, now: NOW }),
    ];
    const allowanceId = createAllowance(db, {
      userId: USER_ID,
      amount: Money.rands(3000),
      payday: 25,
      asOf: NOW,
    });

    expect(() =>
      saveAllocation(db, {
        allowanceId,
        entries: templateIds.map((templateId) => ({
          templateId,
          amount: Money.rands(500),
        })),
        now: NOW,
      })
    ).toThrow(AllocationRejected);
  });

  it('refuses a negative share', () => {
    const { allowanceId, templateIds } = fundedMonth();
    expect(() =>
      saveAllocation(db, {
        allowanceId,
        entries: [
          { templateId: templateIds[0], amount: Money.rands(-1) },
          { templateId: templateIds[1], amount: Money.rands(500) },
          { templateId: templateIds[2], amount: Money.rands(500) },
        ],
        now: NOW,
      })
    ).toThrow(AllocationRejected);
  });

  it('counts carried-in money towards what may be assigned', () => {
    const { allowanceId, templateIds } = fundedMonth(Money.rands(3000));
    // A pocket that rolled R600 over from last month.
    db.insert(budgetPocket)
      .values({
        pocketId: 'carried',
        allowanceId,
        templateId: templateIds[0],
        allocatedAmount: 0,
        carriedInAmount: Money.rands(600).cents,
        createdAt: NOW.getTime(),
        updatedAt: NOW.getTime(),
      })
      .run();

    // R3 600 assigned against a R3 000 allowance is legal, because R600 of it
    // was already in the pocket.
    saveAllocation(db, {
      allowanceId,
      entries: [
        { templateId: templateIds[0], amount: Money.rands(1600) },
        { templateId: templateIds[1], amount: Money.rands(1000) },
        { templateId: templateIds[2], amount: Money.rands(1000) },
      ],
      now: NOW,
    });

    expect(
      Money.sum(pocketsIn(db, allowanceId).map((pocket) => pocket.allocated))
    ).toEqual(Money.rands(3600));
  });

  it('refuses a template belonging to another student', () => {
    const { allowanceId, templateIds } = fundedMonth();
    createStudent(db, { userId: 'user-thabo', displayName: 'Thabo', pinHash: 'h', now: NOW });
    const theirs = createTemplate(db, {
      userId: 'user-thabo',
      name: 'Groceries',
      colourIndex: 0,
      now: NOW,
    });

    expect(() =>
      saveAllocation(db, {
        allowanceId,
        entries: [
          { templateId: templateIds[0], amount: Money.rands(1000) },
          { templateId: templateIds[1], amount: Money.rands(1000) },
          { templateId: theirs, amount: Money.rands(1000) },
        ],
        now: NOW,
      })
    ).toThrow(/does not belong/);
  });

  it('throws for an allowance that does not exist', () => {
    expect(() =>
      saveAllocation(db, { allowanceId: 'nope', entries: [], now: NOW })
    ).toThrow(/no allowance/);
  });
});
