import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { eq } from 'drizzle-orm';
import { Money } from '../domain/money';
import { PocketHealth } from '../domain/models/pocketHealth';
import { Pocket } from '../domain/models/pocket';
import { DEFAULT_POCKET_ICON_KEY } from '../domain/models/pocketTemplate';
import { essentialsAtRisk, healthOf, remainingIn } from '../domain/rules/pocketCalculations';
import { EntryMethod, PayoutStatus, SyncStatus } from '../domain/models/enums';
import { createTestDatabase } from './testing/nodeSqliteClient';
import { fromIsoDate, isoDate } from './conversions';
import {
  allLinesFor,
  editTransaction,
  ledgerSpendFor,
  liveLinesFor,
  overridesFor,
  recordReceipt,
  recordSpend,
  storedSpendFor,
  voidTransaction,
  restoreTransaction,
} from './ledger';
import {
  allowance,
  appUser,
  budgetPocket,
  transactionRecord,
  userPocketTemplate,
} from './schema';
import type { Database } from './types';

/**
 * The local schema, and the integrity rule that hangs off it.
 *
 * T-94 .. T-106 are ported from the Dart `spent_amount_integrity_test.dart`,
 * which ran against drift. The DAO methods it called are now the functions in
 * `ledger.ts`, and the assertions are unchanged: `budget_pocket.spent_amount`
 * is derived from `transaction_record` and the two may never be observed
 * disagreeing across an insert, a void or an edit.
 */

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
const ALLOWANCE_ID = 'allowance-2025-09';
const GROCERIES_TEMPLATE = 'tpl-groceries';
const TRANSPORT_TEMPLATE = 'tpl-transport';
const POCKET_ID = 'pocket-groceries';
const OTHER_POCKET_ID = 'pocket-transport';

/** 5 September 2025 is the first Friday; the period runs to 2 October. */
const PERIOD_START = new Date(2025, 8, 5);
const PERIOD_END = new Date(2025, 9, 2);
const NOW = PERIOD_START.getTime();

function seed(): void {
  db.insert(appUser)
    .values({
      userId: USER_ID,
      displayName: 'Naledi',
      pinHash: 'not-a-real-hash',
      createdAt: NOW,
      updatedAt: NOW,
    })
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
        templateId: GROCERIES_TEMPLATE,
        userId: USER_ID,
        name: 'Groceries',
        isEssential: true,
        colourIndex: 1,
        iconKey: 'shopping-basket',
        displayOrder: 0,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        templateId: TRANSPORT_TEMPLATE,
        userId: USER_ID,
        name: 'Transport',
        isEssential: true,
        colourIndex: 2,
        displayOrder: 1,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ])
    .run();

  db.insert(budgetPocket)
    .values([
      {
        pocketId: POCKET_ID,
        allowanceId: ALLOWANCE_ID,
        templateId: GROCERIES_TEMPLATE,
        allocatedAmount: Money.rands(1400).cents,
        createdAt: NOW,
        updatedAt: NOW,
      },
      {
        pocketId: OTHER_POCKET_ID,
        allowanceId: ALLOWANCE_ID,
        templateId: TRANSPORT_TEMPLATE,
        allocatedAmount: Money.rands(600).cents,
        createdAt: NOW,
        updatedAt: NOW,
      },
    ])
    .run();
}

/** Fails unless every pocket's stored spend equals its live ledger lines. */
function expectLedgerAndStoredAgree(pocketIds: readonly string[]): void {
  for (const id of pocketIds) {
    expect(
      storedSpendFor(db, id),
      `spent_amount for ${id} has drifted from the ledger`
    ).toEqual(ledgerSpendFor(db, id));
  }
}

beforeEach(() => {
  const created = createTestDatabase();
  db = created.db;
  close = created.close;
  seed();
});

afterEach(() => close());

describe('the smoke test', () => {
  it('writes an allowance, a template, a pocket and a transaction, and reads them back', () => {
    recordSpend(db, {
      transactionId: 'txn-1',
      pocketId: POCKET_ID,
      amount: Money.fromRands(36.99),
      description: 'Tastic parboiled rice 2 kg',
      occurredAt: new Date(2025, 8, 8),
    });

    const user = db.select().from(appUser).all()[0];
    expect(user.displayName).toBe('Naledi');
    // Onboarding is a timestamp, not a flag: null until it finishes.
    expect(user.onboardedAt).toBeNull();
    // Every local row starts life owing the server a write.
    expect(user.syncStatus).toBe(SyncStatus.pending);

    const period = db.select().from(allowance).all()[0];
    expect(period.amountCents).toBe(640000);
    // A date column is an ISO string and comes back as the same local day.
    expect(period.periodStart).toBe('2025-09-05');
    expect(fromIsoDate(period.periodStart)).toEqual(PERIOD_START);
    expect(period.isClosed).toBe(false);

    const template = db
      .select()
      .from(userPocketTemplate)
      .where(eq(userPocketTemplate.templateId, GROCERIES_TEMPLATE))
      .all()[0];
    expect(template.name).toBe('Groceries');
    expect(template.isEssential).toBe(true);

    const line = db.select().from(transactionRecord).all()[0];
    expect(line.amountCents).toBe(3699);
    expect(line.entryMethod).toBe(EntryMethod.manual);
    // An instant column is Unix milliseconds.
    expect(line.occurredAt).toBe(new Date(2025, 8, 8).getTime());

    const pocket = db
      .select()
      .from(budgetPocket)
      .where(eq(budgetPocket.pocketId, POCKET_ID))
      .all()[0];
    expect(pocket.allocatedAmount).toBe(140000);
    expect(pocket.spentAmount).toBe(3699);
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);
  });
});

describe('spent_amount integrity', () => {
  it('T-94 a fresh pocket has zero spend, and the two agree', () => {
    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.zero);
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);
  });

  it('T-95 an insert updates spent_amount in the same transaction', () => {
    recordSpend(db, {
      transactionId: 'txn-1',
      pocketId: POCKET_ID,
      amount: Money.fromRands(36.99),
      description: 'Tastic parboiled rice 2 kg',
      occurredAt: new Date(2025, 8, 8),
    });

    expect(storedSpendFor(db, POCKET_ID)).toEqual(new Money(3699));
    expectLedgerAndStoredAgree([POCKET_ID]);
  });

  it('T-96 many inserts stay exact to the cent', () => {
    // Amounts chosen so a floating-point implementation would drift.
    const amounts = [36.99, 32.99, 28.0, 29.0, 64.5, 0.01, 0.02, 19.95];
    amounts.forEach((amount, i) => {
      recordSpend(db, {
        transactionId: `txn-${i}`,
        pocketId: POCKET_ID,
        amount: Money.fromRands(amount),
        occurredAt: new Date(2025, 8, 8),
      });
    });

    expect(storedSpendFor(db, POCKET_ID)).toEqual(new Money(21146));
    expectLedgerAndStoredAgree([POCKET_ID]);
  });

  it('T-97 a void is a soft delete that recomputes the pocket', () => {
    const first = recordSpend(db, {
      transactionId: 'txn-first',
      pocketId: POCKET_ID,
      amount: Money.rands(200),
      occurredAt: new Date(2025, 8, 8),
    });
    recordSpend(db, {
      transactionId: 'txn-second',
      pocketId: POCKET_ID,
      amount: Money.rands(150),
      occurredAt: new Date(2025, 8, 9),
    });
    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.rands(350));

    voidTransaction(db, first);

    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.rands(150));
    expectLedgerAndStoredAgree([POCKET_ID]);

    // The row is still there — the audit trail survives.
    const all = allLinesFor(db, POCKET_ID);
    expect(all).toHaveLength(2);
    expect(
      all.find((t) => t.transactionId === first)!.voidedAt
    ).not.toBeNull();
    // But it is out of the live list.
    expect(liveLinesFor(db, POCKET_ID)).toHaveLength(1);
  });

  it('T-98 voiding the last line leaves zero, not null', () => {
    const id = recordSpend(db, {
      transactionId: 'txn-only',
      pocketId: POCKET_ID,
      amount: Money.rands(200),
      occurredAt: new Date(2025, 8, 8),
    });
    voidTransaction(db, id);

    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.zero);
    expectLedgerAndStoredAgree([POCKET_ID]);
  });

  it('T-99 voiding twice is harmless', () => {
    const id = recordSpend(db, {
      transactionId: 'txn-only',
      pocketId: POCKET_ID,
      amount: Money.rands(200),
      occurredAt: new Date(2025, 8, 8),
    });
    voidTransaction(db, id, { voidedAt: new Date(2025, 8, 10) });
    voidTransaction(db, id, { voidedAt: new Date(2025, 8, 11) });

    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.zero);
    expectLedgerAndStoredAgree([POCKET_ID]);
    // The first void stands; a retry does not rewrite history.
    const row = allLinesFor(db, POCKET_ID)[0];
    expect(row.voidedAt).toBe(new Date(2025, 8, 10).getTime());
  });

  it('restoring a voided line counts it again, and restoring a live one does nothing', () => {
    const id = recordSpend(db, {
      transactionId: 'txn-undo',
      pocketId: POCKET_ID,
      amount: Money.rands(200),
      occurredAt: new Date(2025, 8, 8),
    });
    voidTransaction(db, id);
    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.zero);

    restoreTransaction(db, id);
    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.rands(200));
    expectLedgerAndStoredAgree([POCKET_ID]);
    expect(liveLinesFor(db, POCKET_ID).map((t) => t.transactionId)).toEqual([id]);

    restoreTransaction(db, id);
    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.rands(200));
    // And it owes the server the change.
    expect(allLinesFor(db, POCKET_ID)[0].syncStatus).toBe(SyncStatus.pending);
  });

  it('T-100 an edit to the amount recomputes the pocket', () => {
    // The receipt line printed as "ND 4113 PROMO" and the student fixes it.
    const id = recordSpend(db, {
      transactionId: 'txn-1',
      pocketId: POCKET_ID,
      amount: Money.fromRands(64.5),
      description: 'ND 4113 PROMO',
      occurredAt: new Date(2025, 8, 8),
    });

    editTransaction(db, {
      transactionId: id,
      amount: Money.fromRands(46.5),
      description: 'Washing powder 2 kg',
    });

    expect(storedSpendFor(db, POCKET_ID)).toEqual(new Money(4650));
    expectLedgerAndStoredAgree([POCKET_ID]);
  });

  it('T-101 moving a line to another pocket recomputes both', () => {
    const id = recordSpend(db, {
      transactionId: 'txn-1',
      pocketId: POCKET_ID,
      amount: Money.rands(120),
      occurredAt: new Date(2025, 8, 8),
    });
    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.rands(120));
    expect(storedSpendFor(db, OTHER_POCKET_ID)).toEqual(Money.zero);

    editTransaction(db, { transactionId: id, pocketId: OTHER_POCKET_ID });

    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.zero);
    expect(storedSpendFor(db, OTHER_POCKET_ID)).toEqual(Money.rands(120));
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);
  });

  it('T-102 a receipt across several pockets lands whole', () => {
    recordReceipt(db, {
      transactionIds: ['txn-a', 'txn-b', 'txn-c'],
      occurredAt: new Date(2025, 8, 8, 17, 42),
      ocrConfidence: 0.91,
      lines: [
        {
          pocketId: POCKET_ID,
          amount: Money.fromRands(36.99),
          description: 'Rice 2 kg',
        },
        {
          pocketId: POCKET_ID,
          amount: Money.fromRands(28.0),
          description: 'Bread x2',
        },
        {
          pocketId: OTHER_POCKET_ID,
          amount: Money.fromRands(29.0),
          description: 'Taxi fare',
        },
      ],
    });

    expect(storedSpendFor(db, POCKET_ID)).toEqual(new Money(6499));
    expect(storedSpendFor(db, OTHER_POCKET_ID)).toEqual(new Money(2900));
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);
  });

  it('T-103 the full insert, void and edit sequence never diverges', () => {
    const a = recordSpend(db, {
      transactionId: 'txn-a',
      pocketId: POCKET_ID,
      amount: Money.fromRands(36.99),
      occurredAt: new Date(2025, 8, 8),
    });
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);

    const b = recordSpend(db, {
      transactionId: 'txn-b',
      pocketId: POCKET_ID,
      amount: Money.fromRands(64.5),
      occurredAt: new Date(2025, 8, 9),
    });
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);

    voidTransaction(db, a);
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);

    editTransaction(db, { transactionId: b, amount: Money.fromRands(46.5) });
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);

    editTransaction(db, { transactionId: b, pocketId: OTHER_POCKET_ID });
    expectLedgerAndStoredAgree([POCKET_ID, OTHER_POCKET_ID]);

    expect(storedSpendFor(db, POCKET_ID)).toEqual(Money.zero);
    expect(storedSpendFor(db, OTHER_POCKET_ID)).toEqual(new Money(4650));
  });

  it('T-104 the derived state a screen reads matches the ledger', () => {
    // The point of keeping spent_amount honest: the health state a student is
    // shown is computed from it.
    recordSpend(db, {
      transactionId: 'txn-1',
      pocketId: POCKET_ID,
      amount: Money.rands(1300),
      occurredAt: new Date(2025, 8, 8),
    });

    const row = db
      .select()
      .from(budgetPocket)
      .where(eq(budgetPocket.pocketId, POCKET_ID))
      .all()[0];
    const template = db
      .select()
      .from(userPocketTemplate)
      .where(eq(userPocketTemplate.templateId, row.templateId))
      .all()[0];

    const groceries = new Pocket({
      pocketId: row.pocketId,
      templateId: row.templateId,
      name: template.name,
      isEssential: template.isEssential,
      colourIndex: template.colourIndex,
      displayOrder: template.displayOrder,
      allocated: new Money(row.allocatedAmount),
      carriedIn: new Money(row.carriedInAmount),
      spent: new Money(row.spentAmount),
    });

    expect(groceries.spent).toEqual(Money.rands(1300));
    expect(remainingIn(groceries)).toEqual(Money.rands(100));
    // R100 of R1 400 is 7,1% — warning, and the pocket is essential, so it is
    // at risk and the month's non-essential pockets lock (FR5).
    expect(healthOf(groceries)).toBe(PocketHealth.warning);
    expect(essentialsAtRisk([groceries]).map((p) => p.templateId)).toEqual([row.templateId]);
  });

  it('T-105 a ledger line must be a positive amount', () => {
    expect(() =>
      recordSpend(db, {
        transactionId: 'txn-negative',
        pocketId: POCKET_ID,
        amount: Money.rands(-50),
        occurredAt: new Date(2025, 8, 8),
      })
    ).toThrow(RangeError);
    expect(() =>
      recordSpend(db, {
        transactionId: 'txn-zero',
        pocketId: POCKET_ID,
        amount: Money.zero,
        occurredAt: new Date(2025, 8, 8),
      })
    ).toThrow(RangeError);
  });

  it('T-106 an override spend is flagged and retrievable', () => {
    recordSpend(db, {
      transactionId: 'txn-override',
      pocketId: POCKET_ID,
      amount: Money.rands(80),
      occurredAt: new Date(2025, 8, 8),
      wasOverride: true,
      overrideReason: 'Taxi fare home after a late practical',
    });
    recordSpend(db, {
      transactionId: 'txn-plain',
      pocketId: POCKET_ID,
      amount: Money.rands(40),
      occurredAt: new Date(2025, 8, 9),
    });

    const overrides = overridesFor(db, USER_ID);
    expect(overrides).toHaveLength(1);
    expect(overrides[0].amountCents).toBe(8000);
    expectLedgerAndStoredAgree([POCKET_ID]);
  });
});

describe('user_pocket_template.icon_key', () => {
  it('defaults to the identity contract\'s first glyph, and keeps one that is set', () => {
    // Transport was seeded without a glyph; Groceries was given one.
    const rows = db.select().from(userPocketTemplate).all();
    const byName = new Map(rows.map((row) => [row.name, row.iconKey]));

    expect(byName.get('Transport')).toBe(DEFAULT_POCKET_ICON_KEY);
    expect(byName.get('Groceries')).toBe('shopping-basket');
  });

  it('survives a round trip through the domain model', () => {
    db.update(userPocketTemplate)
      .set({ iconKey: 'bus' })
      .where(eq(userPocketTemplate.templateId, TRANSPORT_TEMPLATE))
      .run();

    const row = db
      .select()
      .from(userPocketTemplate)
      .where(eq(userPocketTemplate.templateId, TRANSPORT_TEMPLATE))
      .get()!;

    const pocket = new Pocket({
      templateId: row.templateId,
      name: row.name,
      isEssential: row.isEssential,
      colourIndex: row.colourIndex,
      iconKey: row.iconKey,
      displayOrder: row.displayOrder,
    });

    expect(pocket.iconKey).toBe('bus');
  });

  it('refuses an empty glyph key', () => {
    expect(() =>
      db
        .update(userPocketTemplate)
        .set({ iconKey: '' })
        .where(eq(userPocketTemplate.templateId, TRANSPORT_TEMPLATE))
        .run()
    ).toThrow();
  });
});

describe('the constraints the schema carries', () => {
  it('refuses a negative allowance, a bad payout status and a colour off the ramp', () => {
    expect(() =>
      db
        .insert(allowance)
        .values({
          allowanceId: 'bad-total',
          userId: USER_ID,
          periodStart: '2025-11-07',
          periodEnd: '2025-12-04',
          amountCents: -1,
          payoutStatus: PayoutStatus.active,
          createdAt: NOW,
          updatedAt: NOW,
        })
        .run()
    ).toThrow();

    expect(() =>
      db
        .insert(allowance)
        .values({
          allowanceId: 'bad-status',
          userId: USER_ID,
          periodStart: '2025-11-07',
          periodEnd: '2025-12-04',
          amountCents: 100,
          payoutStatus: 'MAYBE',
          createdAt: NOW,
          updatedAt: NOW,
        })
        .run()
    ).toThrow();

    expect(() =>
      db
        .insert(userPocketTemplate)
        .values({
          templateId: 'tpl-bad-colour',
          userId: USER_ID,
          name: 'Off ramp',
          colourIndex: 10,
          displayOrder: 9,
          createdAt: NOW,
          updatedAt: NOW,
        })
        .run()
    ).toThrow();
  });

  it('keeps one allowance per user per period', () => {
    expect(() =>
      db
        .insert(allowance)
        .values({
          allowanceId: 'duplicate-period',
          userId: USER_ID,
          periodStart: isoDate(PERIOD_START),
          periodEnd: isoDate(PERIOD_END),
          amountCents: 100,
          payoutStatus: PayoutStatus.active,
          createdAt: NOW,
          updatedAt: NOW,
        })
        .run()
    ).toThrow();
  });

  it('cascades a deleted user to their allowances and pockets', () => {
    db.delete(appUser).where(eq(appUser.userId, USER_ID)).run();
    expect(db.select().from(allowance).all()).toEqual([]);
    expect(db.select().from(budgetPocket).all()).toEqual([]);
  });
});
