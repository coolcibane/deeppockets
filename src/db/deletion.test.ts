import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { eq } from 'drizzle-orm';

import { Money } from '../domain/money';
import { SyncStatus } from '../domain/models/enums';
import { shoppingList, transactionRecord } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

const { writeOnboarding } = await import('./onboarding');
const { deletePurchaseHistory, deleteTransaction, recordSpend } = await import('./ledger');
const { currentAllowanceFor, pocketsIn } = await import('./pockets');
const { createList, markListLoggedIn } = await import('./lists');
const { pendingDeletions } = await import('./syncOutbox');

const NOW = new Date(2025, 8, 20, 14, 30);
let db: Database;
let close: () => void;

function onboard(userId: string) {
  writeOnboarding(db, {
    userId,
    displayName: userId,
    pinHash: 'hash',
    biometricEnabled: false,
    pockets: [
      { name: 'Groceries', iconKey: 'shopping-basket', colourIndex: 0, essential: true },
      { name: 'Transport', iconKey: 'bus', colourIndex: 3, essential: true },
      { name: 'Data', iconKey: 'signal', colourIndex: 1, essential: false },
    ],
    amount: Money.rands(3000),
    asOf: NOW,
  });
  return pocketsIn(db, currentAllowanceFor(db, userId, NOW)!.allowanceId)[0];
}

const spendRow = (id: string) =>
  db.select().from(transactionRecord).where(eq(transactionRecord.transactionId, id)).get();

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
});

afterEach(() => close());

describe('deleteTransaction (FR15)', () => {
  it('removes the spend, gives its pocket the money back, and queues the delete for the server', () => {
    const groceries = onboard('naledi');
    recordSpend(db, { transactionId: 'spend-1', pocketId: groceries.pocketId!, amount: Money.rands(40), occurredAt: NOW });

    deleteTransaction(db, { userId: 'naledi', transactionId: 'spend-1' });

    expect(spendRow('spend-1')).toBeUndefined();
    const after = pocketsIn(db, currentAllowanceFor(db, 'naledi', NOW)!.allowanceId)[0];
    expect(after.spent).toEqual(Money.zero);
    expect(pendingDeletions(db, 'naledi')).toEqual([{ table: 'transaction_record', rowId: 'spend-1' }]);
  });

  it('leaves a list that logged it, without the link', () => {
    const groceries = onboard('naledi');
    const listId = createList(db, { userId: 'naledi', name: 'Shop', templateId: groceries.templateId });
    recordSpend(db, { transactionId: 'spend-list', pocketId: groceries.pocketId!, amount: Money.rands(90), occurredAt: NOW });
    db.transaction((tx) => markListLoggedIn(tx, { userId: 'naledi', listId, transactionId: 'spend-list' }));

    deleteTransaction(db, { userId: 'naledi', transactionId: 'spend-list' });

    const list = db.select().from(shoppingList).where(eq(shoppingList.listId, listId)).get()!;
    expect(list.loggedTransactionId).toBeNull();
  });

  it('does nothing for a spend that is not there', () => {
    onboard('naledi');
    expect(() => deleteTransaction(db, { userId: 'naledi', transactionId: 'nope' })).not.toThrow();
    expect(pendingDeletions(db, 'naledi')).toEqual([]);
  });
});

describe('deletePurchaseHistory (FR15)', () => {
  it('strips what and where from every spend of this student, keeps the amounts, and queues the change', () => {
    const mine = onboard('naledi');
    const theirs = onboard('sipho');
    recordSpend(db, {
      transactionId: 'mine-bread',
      pocketId: mine.pocketId!,
      amount: Money.rands(20),
      occurredAt: NOW,
      description: 'Bread at Boxer',
      productId: 'prd-white-bread-loaf-700g',
      retailerId: 'ret-boxer-superstores-cbd',
    });
    recordSpend(db, { transactionId: 'mine-plain', pocketId: mine.pocketId!, amount: Money.rands(5), occurredAt: NOW });
    recordSpend(db, { transactionId: 'theirs', pocketId: theirs.pocketId!, amount: Money.rands(30), occurredAt: NOW, description: 'Taxi' });

    const count = deletePurchaseHistory(db, 'naledi');

    expect(count).toBe(1);
    const bread = spendRow('mine-bread')!;
    expect([bread.description, bread.productId, bread.retailerId]).toEqual([null, null, null]);
    expect(bread.amountCents).toBe(Money.rands(20).cents);
    expect(bread.syncStatus).toBe(SyncStatus.pending);
    // Another student on the same phone is not touched.
    expect(spendRow('theirs')!.description).toBe('Taxi');
  });
});

describe('dailySpendsInPeriod (FR13)', () => {
  it('totals each whole day of the period so far, oldest first, leaving voids and today out', async () => {
    const { dailySpendsInPeriod, voidTransaction } = await import('./ledger');
    const groceries = onboard('naledi');
    const at = (day: number, hour = 12) => new Date(2025, 8, day, hour);
    recordSpend(db, { transactionId: 'd5', pocketId: groceries.pocketId!, amount: Money.rands(7), occurredAt: at(5) });
    recordSpend(db, { transactionId: 'd17', pocketId: groceries.pocketId!, amount: Money.rands(30), occurredAt: at(17) });
    recordSpend(db, { transactionId: 'd19a', pocketId: groceries.pocketId!, amount: Money.rands(10), occurredAt: at(19, 9) });
    recordSpend(db, { transactionId: 'd19b', pocketId: groceries.pocketId!, amount: Money.rands(5), occurredAt: at(19, 20) });
    recordSpend(db, { transactionId: 'd19v', pocketId: groceries.pocketId!, amount: Money.rands(99), occurredAt: at(19, 21) });
    voidTransaction(db, 'd19v');
    recordSpend(db, { transactionId: 'today', pocketId: groceries.pocketId!, amount: Money.rands(50), occurredAt: at(20, 8) });

    const allowance = currentAllowanceFor(db, 'naledi', NOW)!;
    const days = dailySpendsInPeriod(db, {
      allowanceId: allowance.allowanceId,
      periodStart: allowance.period.start,
      asOf: NOW,
    });

    // 5th to 19th September: fifteen whole days, today (the 20th) not among them.
    expect(days).toHaveLength(15);
    expect(days.map((m) => m.cents / 100)).toEqual([7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 30, 0, 15]);
  });
});
