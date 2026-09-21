import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { Money } from '../domain/money';
import { PayoutStatus, RolloverPolicy } from '../domain/models/enums';
import { calculatePocket } from '../domain/rules/pocketCalculations';
import { isoDate } from './conversions';
import {
  activeTemplatesFor,
  currentAllowanceFor,
  lastAllocationFor,
  pocketsIn,
  previousAllowanceFor,
} from './pockets';
import { allowance, appUser, budgetPocket, userPocketTemplate } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

/**
 * The read layer every screen sits behind.
 *
 * What is being checked is not "does the query run" but that the figures a
 * student is shown survive the round trip: the health a row draws is derived
 * from what came out of SQLite, so a column read into the wrong field would
 * show the wrong pocket as being in trouble.
 */

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
const OTHER_USER = 'user-thabo';
const ALLOWANCE_ID = 'allowance-2025-09';
const PERIOD_START = new Date(2025, 8, 5);
const PERIOD_END = new Date(2025, 9, 2);
const NOW = PERIOD_START.getTime();
/** Inside the period, and not either boundary. */
const MID_PERIOD = new Date(2025, 8, 20);

function seed(): void {
  db.insert(appUser)
    .values([
      { userId: USER_ID, displayName: 'Naledi', pinHash: 'h', createdAt: NOW, updatedAt: NOW },
      { userId: OTHER_USER, displayName: 'Thabo', pinHash: 'h', createdAt: NOW, updatedAt: NOW },
    ])
    .run();

  db.insert(allowance)
    .values({
      allowanceId: ALLOWANCE_ID,
      userId: USER_ID,
      periodStart: isoDate(PERIOD_START),
      periodEnd: isoDate(PERIOD_END),
      amountCents: Money.rands(6400).cents,
      payoutStatus: PayoutStatus.active,
      createdAt: NOW,
      updatedAt: NOW,
    })
    .run();

  db.insert(userPocketTemplate)
    .values([
      {
        templateId: 'tpl-groceries',
        userId: USER_ID,
        name: 'Groceries',
        isEssential: true,
        colourIndex: 1,
        iconKey: 'shopping-basket',
        displayOrder: 1,
        rolloverPolicy: RolloverPolicy.carryOver,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        templateId: 'tpl-rent',
        userId: USER_ID,
        name: 'Rent & res',
        isEssential: true,
        colourIndex: 0,
        iconKey: 'house',
        displayOrder: 0,
        rolloverPolicy: RolloverPolicy.reset,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        templateId: 'tpl-retired',
        userId: USER_ID,
        name: 'Old gym',
        isEssential: false,
        colourIndex: 4,
        iconKey: 'dumbbell',
        displayOrder: 9,
        isActive: false,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ])
    .run();

  db.insert(budgetPocket)
    .values([
      {
        pocketId: 'pocket-groceries',
        allowanceId: ALLOWANCE_ID,
        templateId: 'tpl-groceries',
        allocatedAmount: Money.rands(1400).cents,
        carriedInAmount: Money.rands(100).cents,
        spentAmount: Money.rands(880).cents,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        pocketId: 'pocket-rent',
        allowanceId: ALLOWANCE_ID,
        templateId: 'tpl-rent',
        allocatedAmount: Money.rands(2800).cents,
        carriedInAmount: 0,
        spentAmount: Money.rands(2800).cents,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ])
    .run();
}

beforeEach(() => {
  const created = createTestDatabase();
  db = created.db;
  close = created.close;
  seed();
});

afterEach(() => close());

describe('currentAllowanceFor', () => {
  it('finds the period a date falls inside', () => {
    const current = currentAllowanceFor(db, USER_ID, MID_PERIOD);

    expect(current?.allowanceId).toBe(ALLOWANCE_ID);
    expect(current?.amount).toEqual(Money.rands(6400));
    expect(current?.period.start).toEqual(PERIOD_START);
    expect(current?.period.end).toEqual(PERIOD_END);
    expect(current?.payoutStatus).toBe(PayoutStatus.active);
    expect(current?.isClosed).toBe(false);
  });

  it('includes both boundary days', () => {
    expect(currentAllowanceFor(db, USER_ID, PERIOD_START)).not.toBeNull();
    expect(currentAllowanceFor(db, USER_ID, PERIOD_END)).not.toBeNull();
  });

  it('returns null outside the period rather than the nearest one', () => {
    expect(currentAllowanceFor(db, USER_ID, new Date(2025, 9, 3))).toBeNull();
    expect(currentAllowanceFor(db, USER_ID, new Date(2025, 8, 4))).toBeNull();
  });

  it('returns null for a student who has none — the state before onboarding', () => {
    expect(currentAllowanceFor(db, OTHER_USER, MID_PERIOD)).toBeNull();
  });
});

describe('pocketsIn', () => {
  it('reads every figure back into the right field', () => {
    const groceries = pocketsIn(db, ALLOWANCE_ID).find((p) => p.name === 'Groceries');

    expect(groceries).toBeDefined();
    expect(groceries?.pocketId).toBe('pocket-groceries');
    expect(groceries?.templateId).toBe('tpl-groceries');
    expect(groceries?.isEssential).toBe(true);
    expect(groceries?.colourIndex).toBe(1);
    expect(groceries?.iconKey).toBe('shopping-basket');
    expect(groceries?.rolloverPolicy).toBe(RolloverPolicy.carryOver);
    expect(groceries?.allocated).toEqual(Money.rands(1400));
    expect(groceries?.carriedIn).toEqual(Money.rands(100));
    expect(groceries?.spent).toEqual(Money.rands(880));
  });

  it('orders by the arrangement the student chose', () => {
    expect(pocketsIn(db, ALLOWANCE_ID).map((p) => p.name)).toEqual([
      'Rent & res',
      'Groceries',
    ]);
  });

  it('carries enough for the health the screen draws', () => {
    const pockets = pocketsIn(db, ALLOWANCE_ID);
    const rent = calculatePocket(pockets.find((p) => p.name === 'Rent & res')!);
    const groceries = calculatePocket(pockets.find((p) => p.name === 'Groceries')!);

    // Spent to exactly zero: critical, but neither over nor unfunded (§2.4).
    expect(rent.health).toBe('critical');
    expect(rent.over).toBe(false);
    expect(rent.unfunded).toBe(false);

    // R1 500 in, R880 out — comfortably above a quarter left.
    expect(groceries.health).toBe('healthy');
    expect(groceries.remaining).toEqual(Money.rands(620));
  });

  it('is empty for an allowance with no pockets', () => {
    expect(pocketsIn(db, 'allowance-that-has-none')).toEqual([]);
  });
});

describe('activeTemplatesFor', () => {
  it('returns the configuration without any period figures', () => {
    const templates = activeTemplatesFor(db, USER_ID);

    expect(templates.map((t) => t.name)).toEqual(['Rent & res', 'Groceries']);
    expect(templates[0]).toMatchObject({
      templateId: 'tpl-rent',
      name: 'Rent & res',
      iconKey: 'house',
      colourIndex: 0,
    });
  });

  it('leaves out retired templates', () => {
    expect(activeTemplatesFor(db, USER_ID).map((t) => t.name)).not.toContain('Old gym');
  });

  it('does not cross between students', () => {
    expect(activeTemplatesFor(db, OTHER_USER)).toEqual([]);
  });
});

/**
 * The month before, which Allocate's "Use last month" copies from.
 *
 * Seeded separately rather than in `seed()`, because most of this file is
 * about one period and a second one would change what every other test reads.
 */
const PREVIOUS_ID = 'allowance-2025-08';
const PREVIOUS_START = new Date(2025, 7, 1);
const PREVIOUS_END = new Date(2025, 8, 4);

function seedPreviousMonth(): void {
  db.insert(allowance)
    .values({
      allowanceId: PREVIOUS_ID,
      userId: USER_ID,
      periodStart: isoDate(PREVIOUS_START),
      periodEnd: isoDate(PREVIOUS_END),
      amountCents: Money.rands(6000).cents,
      payoutStatus: PayoutStatus.active,
      isClosed: true,
      createdAt: NOW,
      updatedAt: NOW,
    })
    .run();

  db.insert(budgetPocket)
    .values([
      {
        pocketId: 'pocket-groceries-aug',
        allowanceId: PREVIOUS_ID,
        templateId: 'tpl-groceries',
        allocatedAmount: Money.rands(1200).cents,
        carriedInAmount: Money.rands(50).cents,
        spentAmount: Money.rands(1100).cents,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        pocketId: 'pocket-rent-aug',
        allowanceId: PREVIOUS_ID,
        templateId: 'tpl-rent',
        allocatedAmount: Money.rands(2800).cents,
        carriedInAmount: 0,
        spentAmount: Money.rands(2800).cents,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ])
    .run();
}

describe('previousAllowanceFor', () => {
  it('finds the period that ended before this one began', () => {
    seedPreviousMonth();

    const previous = previousAllowanceFor(db, USER_ID, PERIOD_START);

    expect(previous?.allowanceId).toBe(PREVIOUS_ID);
    expect(previous?.amount).toEqual(Money.rands(6000));
    expect(previous?.isClosed).toBe(true);
  });

  it('returns null in the first month, which is not an error', () => {
    expect(previousAllowanceFor(db, USER_ID, PERIOD_START)).toBeNull();
  });

  it('never returns the period itself', () => {
    seedPreviousMonth();

    // Asked from inside the current period rather than at its start: the
    // current allowance ends after this date, so it cannot qualify.
    expect(previousAllowanceFor(db, USER_ID, PERIOD_START)?.allowanceId).toBe(
      PREVIOUS_ID
    );
  });

  it('takes the latest of several, not the oldest', () => {
    seedPreviousMonth();
    db.insert(allowance)
      .values({
        allowanceId: 'allowance-2025-07',
        userId: USER_ID,
        periodStart: isoDate(new Date(2025, 6, 4)),
        periodEnd: isoDate(new Date(2025, 6, 31)),
        amountCents: Money.rands(5000).cents,
        payoutStatus: PayoutStatus.active,
        createdAt: NOW,
        updatedAt: NOW,
      })
      .run();

    expect(previousAllowanceFor(db, USER_ID, PERIOD_START)?.allowanceId).toBe(
      PREVIOUS_ID
    );
  });

  it('does not cross to another student', () => {
    seedPreviousMonth();

    expect(previousAllowanceFor(db, OTHER_USER, PERIOD_START)).toBeNull();
  });
});

describe('lastAllocationFor', () => {
  it('keys what was allocated by template', () => {
    seedPreviousMonth();

    const last = lastAllocationFor(db, PREVIOUS_ID);

    expect(last.get('tpl-groceries')).toEqual(Money.rands(1200));
    expect(last.get('tpl-rent')).toEqual(Money.rands(2800));
  });

  it('carries the decision and not the facts around it', () => {
    seedPreviousMonth();

    // Groceries carried in R50 and spent R1 100 last month. Neither is a
    // choice the student made about this month, so neither comes across.
    expect(lastAllocationFor(db, PREVIOUS_ID).get('tpl-groceries')).toEqual(
      Money.rands(1200)
    );
  });

  it('misses for a template that did not exist last month', () => {
    seedPreviousMonth();

    expect(lastAllocationFor(db, PREVIOUS_ID).has('tpl-new-this-month')).toBe(false);
  });
});
