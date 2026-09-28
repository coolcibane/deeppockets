import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Every write reaches `client.ts` for `newId`, which loads expo-sqlite.
let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { eq } from 'drizzle-orm';

import { nextPeriodAfter, currentPeriodFor } from '../domain/dates';
import { Money } from '../domain/money';
import { shoppingList, shoppingListItem, userPocketTemplate } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

const { archiveTemplate, createAllowance, createStudent, createTemplate, saveAllocation } =
  await import('./budget');
const { recordSpendIn, liveLinesFor } = await import('./ledger');
const { closeElapsedPeriod } = await import('./periodClose');
const {
  ListRefused,
  addItem,
  addOfferToList,
  createList,
  deleteList,
  listDetailFor,
  listsFor,
  markListLoggedIn,
  openListsFor,
  removeItem,
  setItemChecked,
  shopListAgain,
  updateItem,
  updateList,
} = await import('./lists');

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
const NOW = new Date(2025, 8, 20, 14, 30);
let groceries: string;
let transport: string;
let savings: string;

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
  createStudent(db, { userId: USER_ID, displayName: 'Naledi', pinHash: 'h', now: NOW });
  groceries = createTemplate(db, { userId: USER_ID, name: 'Groceries', colourIndex: 0, now: NOW });
  transport = createTemplate(db, { userId: USER_ID, name: 'Transport', colourIndex: 3, now: NOW });
  savings = createTemplate(db, { userId: USER_ID, name: 'Savings', colourIndex: 6, now: NOW });
  // A fourth, so a test can retire one without breaking BR-09's floor of three.
  createTemplate(db, { userId: USER_ID, name: 'Data', colourIndex: 1, now: NOW });
  const allowanceId = createAllowance(db, { userId: USER_ID, amount: Money.rands(3000), asOf: NOW });
  saveAllocation(db, {
    allowanceId,
    entries: [
      { templateId: groceries, amount: Money.rands(500) },
      { templateId: transport, amount: Money.rands(500) },
      { templateId: savings, amount: Money.rands(500) },
    ],
    now: NOW,
  });
});

afterEach(() => close());

function list(name = 'Month-end shop', templateId = groceries) {
  return createList(db, { userId: USER_ID, name, templateId, now: NOW });
}

describe('createList', () => {
  it('makes a list run against the pocket’s row this month', () => {
    const listId = list();
    const detail = listDetailFor(db, USER_ID, listId, NOW)!;
    expect(detail.name).toBe('Month-end shop');
    expect(detail.pocket.name).toBe('Groceries');
    expect(detail.currentPocket?.allocated.cents).toBe(Money.rands(500).cents);
    expect(detail.items).toHaveLength(0);
  });

  it('refuses an empty name, a retired pocket and another student’s pocket', () => {
    expect(() => list('  ')).toThrow(ListRefused);
    archiveTemplate(db, { userId: USER_ID, templateId: savings });
    expect(() => list('Treats', savings)).toThrow(ListRefused);
    expect(() =>
      createList(db, { userId: 'someone-else', name: 'Mine', templateId: groceries })
    ).toThrow(RangeError);
  });

  it('is marked pending for sync', () => {
    const listId = list();
    expect(db.select().from(shoppingList).where(eq(shoppingList.listId, listId)).get()!.syncStatus).toBe(
      'PENDING'
    );
  });
});

describe('items', () => {
  it('adds lines in order and totals them, checked and not', () => {
    const listId = list();
    const bread = addItem(db, { userId: USER_ID, listId, name: 'Bread', quantity: 2, price: Money.fromRands(18.99) });
    addItem(db, { userId: USER_ID, listId, name: 'Airtime' });
    addItem(db, { userId: USER_ID, listId, name: 'Maize meal 10kg', price: Money.fromRands(129.99) });
    setItemChecked(db, { userId: USER_ID, itemId: bread, checked: true });

    const detail = listDetailFor(db, USER_ID, listId, NOW)!;
    expect(detail.items.map((i) => i.name)).toEqual(['Bread', 'Airtime', 'Maize meal 10kg']);
    expect(detail.totals.total.cents).toBe(3798 + 12999);
    expect(detail.totals.checkedTotal.cents).toBe(3798);
    expect(detail.totals.unpricedCount).toBe(1);
  });

  it('adds to the quantity when the same product at the same shop is added again', () => {
    const listId = list();
    const first = addItem(db, {
      userId: USER_ID,
      listId,
      name: 'White Bread Loaf 700g',
      price: Money.fromRands(19.99),
      productId: 'prd-white-bread-loaf-700g',
      retailerId: 'ret-shoprite-berea',
    });
    const again = addItem(db, {
      userId: USER_ID,
      listId,
      name: 'White Bread Loaf 700g',
      price: Money.fromRands(19.99),
      productId: 'prd-white-bread-loaf-700g',
      retailerId: 'ret-shoprite-berea',
    });
    expect(again).toBe(first);
    const [item] = listDetailFor(db, USER_ID, listId, NOW)!.items;
    expect(item.quantity).toBe(2);
    // The retailer's name comes from the local catalogue.
    expect(item.retailerName).toContain('Shoprite');
  });

  it('keeps a typed line separate even when its name repeats', () => {
    const listId = list();
    addItem(db, { userId: USER_ID, listId, name: 'Bread' });
    addItem(db, { userId: USER_ID, listId, name: 'Bread' });
    expect(listDetailFor(db, USER_ID, listId, NOW)!.items).toHaveLength(2);
  });

  it('edits, clears a price, and removes', () => {
    const listId = list();
    const itemId = addItem(db, { userId: USER_ID, listId, name: 'Bread', price: Money.rands(20) });
    updateItem(db, { userId: USER_ID, itemId, name: 'Brown bread', quantity: 3, price: null });
    const [item] = listDetailFor(db, USER_ID, listId, NOW)!.items;
    expect(item.name).toBe('Brown bread');
    expect(item.quantity).toBe(3);
    expect(item.price).toBeNull();

    removeItem(db, { userId: USER_ID, itemId });
    expect(listDetailFor(db, USER_ID, listId, NOW)!.items).toHaveLength(0);
  });

  it('refuses a quantity of none and a price of nothing', () => {
    const listId = list();
    expect(() => addItem(db, { userId: USER_ID, listId, name: 'Bread', quantity: 0 })).toThrow(ListRefused);
    expect(() => addItem(db, { userId: USER_ID, listId, name: 'Bread', price: Money.zero })).toThrow(
      ListRefused
    );
  });
});

describe('the loop: a list becomes a spend', () => {
  it('marks the list logged in the spend’s own transaction, and freezes it', () => {
    const listId = list();
    const itemId = addItem(db, { userId: USER_ID, listId, name: 'Bread', price: Money.rands(20) });
    setItemChecked(db, { userId: USER_ID, itemId, checked: true });
    const pocketId = listDetailFor(db, USER_ID, listId, NOW)!.currentPocket!.pocketId!;

    db.transaction((tx) => {
      recordSpendIn(tx, {
        transactionId: 'spend-1',
        pocketId,
        amount: Money.rands(20),
        description: 'Month-end shop',
        occurredAt: NOW,
      });
      markListLoggedIn(tx, { userId: USER_ID, listId, transactionId: 'spend-1', now: NOW });
    });

    const detail = listDetailFor(db, USER_ID, listId, NOW)!;
    expect(detail.loggedAt?.getTime()).toBe(NOW.getTime());
    expect(detail.loggedAmount?.cents).toBe(Money.rands(20).cents);
    expect(detail.currentPocket!.spent.cents).toBe(Money.rands(20).cents);
    expect(liveLinesFor(db, pocketId)).toHaveLength(1);

    // A logged list is a record, not a plan.
    expect(() => addItem(db, { userId: USER_ID, listId, name: 'Milk' })).toThrow(ListRefused);
    expect(() => setItemChecked(db, { userId: USER_ID, itemId, checked: false })).toThrow(ListRefused);
    expect(openListsFor(db, USER_ID)).toHaveLength(0);
  });

  it('rolls both back if either fails', () => {
    const listId = list();
    const pocketId = listDetailFor(db, USER_ID, listId, NOW)!.currentPocket!.pocketId!;
    expect(() =>
      db.transaction((tx) => {
        recordSpendIn(tx, { transactionId: 'spend-1', pocketId, amount: Money.rands(20), occurredAt: NOW });
        markListLoggedIn(tx, { userId: USER_ID, listId: 'no-such-list', transactionId: 'spend-1' });
      })
    ).toThrow();
    expect(liveLinesFor(db, pocketId)).toHaveLength(0);
  });

  it('shops a logged list again with every line back out of the trolley', () => {
    const listId = list();
    const itemId = addItem(db, { userId: USER_ID, listId, name: 'Bread', price: Money.rands(20) });
    setItemChecked(db, { userId: USER_ID, itemId, checked: true });
    const pocketId = listDetailFor(db, USER_ID, listId, NOW)!.currentPocket!.pocketId!;
    db.transaction((tx) => {
      recordSpendIn(tx, { transactionId: 'spend-1', pocketId, amount: Money.rands(20), occurredAt: NOW });
      markListLoggedIn(tx, { userId: USER_ID, listId, transactionId: 'spend-1' });
    });

    shopListAgain(db, { userId: USER_ID, listId });
    const detail = listDetailFor(db, USER_ID, listId, NOW)!;
    expect(detail.loggedAt).toBeNull();
    expect(detail.items.every((i) => !i.checked)).toBe(true);
    // The spend it became still stands: it happened.
    expect(liveLinesFor(db, pocketId)).toHaveLength(1);
  });
});

describe('listsFor', () => {
  it('puts open lists first, most recently touched first, then done ones', () => {
    const older = list('Older', groceries);
    const newer = createList(db, {
      userId: USER_ID,
      name: 'Newer',
      templateId: transport,
      now: new Date(NOW.getTime() + 1000),
    });
    const done = createList(db, { userId: USER_ID, name: 'Done', templateId: groceries, now: NOW });
    db.update(shoppingList).set({ loggedAt: NOW.getTime() }).where(eq(shoppingList.listId, done)).run();

    expect(listsFor(db, USER_ID, NOW).map((l) => l.listId)).toEqual([newer, older, done]);

    // Touching an item moves its list up.
    addItem(db, { userId: USER_ID, listId: older, name: 'Milk', now: new Date(NOW.getTime() + 5000) });
    expect(listsFor(db, USER_ID, NOW)[0].listId).toBe(older);
  });

  it('runs a list against next month’s pocket once next month opens', () => {
    const listId = list();
    const payday = nextPeriodAfter(currentPeriodFor(NOW).start).start;
    closeElapsedPeriod(db, { userId: USER_ID, asOf: payday });
    const detail = listDetailFor(db, USER_ID, listId, payday)!;
    // A new pocket row for the same template, carrying in last month's R500.
    expect(detail.currentPocket!.carriedIn.cents).toBe(Money.rands(500).cents);
  });

  it('has no pocket to run against once its template is retired and the month closes', () => {
    const listId = list('Treats', savings);
    archiveTemplate(db, { userId: USER_ID, templateId: savings });
    const payday = nextPeriodAfter(currentPeriodFor(NOW).start).start;
    closeElapsedPeriod(db, { userId: USER_ID, asOf: payday });
    const detail = listDetailFor(db, USER_ID, listId, payday)!;
    expect(detail.currentPocket).toBeNull();
    expect(detail.pocket.isActive).toBe(false);
  });

  it('moves a list to another pocket, and deletes it with its lines', () => {
    const listId = list();
    addItem(db, { userId: USER_ID, listId, name: 'Bread' });
    updateList(db, { userId: USER_ID, listId, name: 'Taxi money', templateId: transport });
    expect(listDetailFor(db, USER_ID, listId, NOW)!.pocket.name).toBe('Transport');

    deleteList(db, { userId: USER_ID, listId });
    expect(listsFor(db, USER_ID, NOW)).toHaveLength(0);
    expect(db.select().from(shoppingListItem).all()).toHaveLength(0);
    // The template is untouched.
    expect(db.select().from(userPocketTemplate).all()).toHaveLength(4);
  });
});

describe('addOfferToList', () => {
  it('adds a catalogue price as a line, and nothing for a price it does not hold', () => {
    const listId = list();
    const itemId = addOfferToList(db, {
      userId: USER_ID,
      listId,
      priceId: 'prc-white-bread-loaf-700g-shoprite-berea',
    });
    const [item] = listDetailFor(db, USER_ID, listId, NOW)!.items;
    expect(item.itemId).toBe(itemId);
    expect(item.productId).toBe('prd-white-bread-loaf-700g');
    expect(item.price?.cents).toBe(1999);
    expect(addOfferToList(db, { userId: USER_ID, listId, priceId: 'prc-gone' })).toBeNull();
  });
});
