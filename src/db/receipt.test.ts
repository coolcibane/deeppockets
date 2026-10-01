import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { eq } from 'drizzle-orm';

import { Money } from '../domain/money';
import { PayoutStatus } from '../domain/models/enums';
import { saveAllocationIn } from './budget';
import { isoDate } from './conversions';
import {
  editTransaction,
  ledgerSpendFor,
  recordReceipt,
  recordReceiptIn,
  storedSpendFor,
  voidTransaction,
} from './ledger';
import { allowance, appUser, budgetPocket, transactionRecord, userPocketTemplate } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

// `budget.ts` reaches `client.ts` for `newId`, and that file loads expo-sqlite,
// which does not exist under Node. Hoisted above the imports by vitest.
vi.mock('./client', () => ({ newId: () => crypto.randomUUID(), DATABASE_NAME: 'test.db' }));

/**
 * A receipt split across pockets, in the ledger.
 *
 * Every line is its own `transaction_record` in its own pocket, written in one
 * transaction; afterwards each line is voided or edited on its own with the
 * ledger's ordinary functions, and `spent_amount` follows for every pocket a
 * line touched. The gate's write — a transfer and the whole receipt — lands
 * together or not at all.
 */

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
const ALLOWANCE_ID = 'allowance-2025-09';
const GROCERIES = { templateId: 'tpl-groceries', pocketId: 'pocket-groceries', allocated: 140000 };
const TOILETRIES = { templateId: 'tpl-toiletries', pocketId: 'pocket-toiletries', allocated: 60000 };
const DATA = { templateId: 'tpl-data', pocketId: 'pocket-data', allocated: 40000 };
const NOW = new Date(2025, 8, 5).getTime();
const SLIP_AT = new Date(2025, 8, 8, 17, 42);

function seed(): void {
  db.insert(appUser)
    .values({ userId: USER_ID, displayName: 'Naledi', pinHash: 'not-a-real-hash', createdAt: NOW, updatedAt: NOW })
    .run();
  db.insert(allowance)
    .values({
      allowanceId: ALLOWANCE_ID,
      userId: USER_ID,
      periodStart: isoDate(new Date(2025, 8, 5)),
      periodEnd: isoDate(new Date(2025, 9, 2)),
      amountCents: Money.rands(6400).cents,
      payoutStatus: PayoutStatus.active,
      createdAt: NOW,
      updatedAt: NOW,
    })
    .run();
  const pockets = [
    { ...GROCERIES, name: 'Groceries', isEssential: true },
    { ...TOILETRIES, name: 'Toiletries', isEssential: false },
    { ...DATA, name: 'Data & airtime', isEssential: true },
  ];
  pockets.forEach((pocket, displayOrder) => {
    db.insert(userPocketTemplate)
      .values({
        templateId: pocket.templateId,
        userId: USER_ID,
        name: pocket.name,
        isEssential: pocket.isEssential,
        colourIndex: displayOrder,
        displayOrder,
        createdAt: NOW,
        updatedAt: NOW,
      })
      .run();
    db.insert(budgetPocket)
      .values({
        pocketId: pocket.pocketId,
        allowanceId: ALLOWANCE_ID,
        templateId: pocket.templateId,
        allocatedAmount: pocket.allocated,
        createdAt: NOW,
        updatedAt: NOW,
      })
      .run();
  });
}

function allocatedIn(pocketId: string): number {
  return db
    .select({ allocated: budgetPocket.allocatedAmount })
    .from(budgetPocket)
    .where(eq(budgetPocket.pocketId, pocketId))
    .all()[0].allocated;
}

beforeEach(() => {
  const created = createTestDatabase();
  db = created.db;
  close = created.close;
  seed();
});

afterEach(() => close());

describe('a receipt split across pockets', () => {
  it('updates both pockets’ spent_amount, and a later void or edit of one line recomputes what it touched', () => {
    const [bread, soap] = recordReceipt(db, {
      transactionIds: ['txn-bread', 'txn-soap'],
      occurredAt: SLIP_AT,
      ocrConfidence: 0.91,
      lines: [
        { pocketId: GROCERIES.pocketId, amount: Money.rands(24), description: 'Bread' },
        { pocketId: TOILETRIES.pocketId, amount: Money.rands(32), description: 'Soap' },
      ],
    });
    expect(storedSpendFor(db, GROCERIES.pocketId)).toEqual(Money.rands(24));
    expect(storedSpendFor(db, TOILETRIES.pocketId)).toEqual(Money.rands(32));

    voidTransaction(db, bread);
    expect(storedSpendFor(db, GROCERIES.pocketId)).toEqual(Money.zero);
    expect(storedSpendFor(db, TOILETRIES.pocketId)).toEqual(Money.rands(32));

    // Moving the soap line to Groceries, at a corrected amount: both pockets recompute.
    editTransaction(db, { transactionId: soap, amount: Money.rands(30), pocketId: GROCERIES.pocketId });
    expect(storedSpendFor(db, GROCERIES.pocketId)).toEqual(Money.rands(30));
    expect(storedSpendFor(db, TOILETRIES.pocketId)).toEqual(Money.zero);

    for (const pocketId of [GROCERIES.pocketId, TOILETRIES.pocketId]) {
      expect(storedSpendFor(db, pocketId)).toEqual(ledgerSpendFor(db, pocketId));
    }
  });

  it('is all or nothing: one line the database refuses takes every line with it', () => {
    expect(() =>
      recordReceipt(db, {
        transactionIds: ['txn-bread', 'txn-gone'],
        occurredAt: SLIP_AT,
        ocrConfidence: 0.91,
        lines: [
          { pocketId: GROCERIES.pocketId, amount: Money.rands(24), description: 'Bread' },
          // A pocket that is not there: the foreign key refuses it.
          { pocketId: 'pocket-gone', amount: Money.rands(10), description: 'Gone' },
        ],
      })
    ).toThrow(/FOREIGN KEY/);

    expect(db.select().from(transactionRecord).all()).toEqual([]);
    expect(storedSpendFor(db, GROCERIES.pocketId)).toEqual(Money.zero);
  });

  it('takes the gate’s transfer back too when a line of the receipt is refused', () => {
    expect(() =>
      db.transaction((tx) => {
        // The override's transfer: R100 of Groceries' allocation to Toiletries.
        saveAllocationIn(tx, {
          allowanceId: ALLOWANCE_ID,
          entries: [
            { templateId: GROCERIES.templateId, amount: new Money(GROCERIES.allocated - 10000) },
            { templateId: TOILETRIES.templateId, amount: new Money(TOILETRIES.allocated + 10000) },
            { templateId: DATA.templateId, amount: new Money(DATA.allocated) },
          ],
        });
        recordReceiptIn(tx, {
          transactionIds: ['txn-soap', 'txn-gone'],
          occurredAt: SLIP_AT,
          ocrConfidence: 0.91,
          lines: [
            {
              pocketId: TOILETRIES.pocketId,
              amount: Money.rands(700),
              description: 'Soap',
              overrideReason: 'Moved R100,00 from Groceries',
            },
            { pocketId: 'pocket-gone', amount: Money.rands(10), description: 'Gone' },
          ],
        });
      })
    ).toThrow(/FOREIGN KEY/);

    expect(allocatedIn(GROCERIES.pocketId)).toBe(GROCERIES.allocated);
    expect(allocatedIn(TOILETRIES.pocketId)).toBe(TOILETRIES.allocated);
    expect(db.select().from(transactionRecord).all()).toEqual([]);
  });

  it('marks only the overridden pocket’s lines as the override, with its reason', () => {
    recordReceipt(db, {
      transactionIds: ['txn-bread', 'txn-soap'],
      occurredAt: SLIP_AT,
      ocrConfidence: 0.91,
      lines: [
        { pocketId: GROCERIES.pocketId, amount: Money.rands(24), description: 'Bread' },
        {
          pocketId: TOILETRIES.pocketId,
          amount: Money.rands(32),
          description: 'Soap',
          overrideReason: 'Spent while Groceries was under a tenth',
        },
      ],
    });

    const rows = db
      .select({
        id: transactionRecord.transactionId,
        wasOverride: transactionRecord.wasOverride,
        reason: transactionRecord.overrideReason,
      })
      .from(transactionRecord)
      .all()
      .sort((a, b) => a.id.localeCompare(b.id));
    expect(rows).toEqual([
      { id: 'txn-bread', wasOverride: false, reason: null },
      { id: 'txn-soap', wasOverride: true, reason: 'Spent while Groceries was under a tenth' },
    ]);
  });
});
