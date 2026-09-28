import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let nextId = 0;
vi.mock('../db/client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { eq } from 'drizzle-orm';

import { Money } from '../domain/money';
import { allowance, appUser, pocketRollover, shoppingList } from '../db/schema';
import { createTestDatabase } from '../db/testing/nodeSqliteClient';
import type { Database } from '../db/types';
import { OfflineError, pushOutbox } from './push';
import { bringBackServerCopy, fetchServerCopy, monthsToRestore, restoreServerCopy, syncAccount } from './pull';
import { FakeServer } from './testing/fakeServer';

const { writeOnboarding } = await import('../db/onboarding');
const { clearLocalData } = await import('../db/budget');
const { recordSpend, voidTransaction } = await import('../db/ledger');
const { addItem, createList } = await import('../db/lists');
const { outboxCounts } = await import('../db/syncOutbox');
const { currentAllowanceFor, pocketsIn } = await import('../db/pockets');

let db: Database;
let close: () => void;
let server: FakeServer;

const USER_ID = 'user-naledi';
const NOW = new Date(2025, 8, 20, 14, 30);

function onboard({ pinHash, names }: { pinHash: string; names: string[] }) {
  return writeOnboarding(db, {
    userId: USER_ID,
    displayName: 'Naledi',
    pinHash,
    biometricEnabled: false,
    pockets: names.map((name, index) => ({
      name,
      iconKey: 'shopping-basket',
      colourIndex: index,
      essential: index === 0,
    })),
    amount: Money.rands(3000),
    asOf: NOW,
  });
}

const month = () => currentAllowanceFor(db, USER_ID, NOW)!;
const pockets = () => pocketsIn(db, month().allowanceId);

/** A month on the server: onboarded, a spend, a voided spend, a list — pushed. */
async function aMonthOnTheServer() {
  const { allowanceId } = onboard({ pinHash: 'first-phone', names: ['Groceries', 'Transport', 'Data'] });
  const groceries = pockets().find((p) => p.name === 'Groceries')!;
  recordSpend(db, { transactionId: 'spend-kept', pocketId: groceries.pocketId!, amount: Money.rands(40), occurredAt: NOW });
  recordSpend(db, { transactionId: 'spend-voided', pocketId: groceries.pocketId!, amount: Money.rands(15), occurredAt: NOW });
  voidTransaction(db, 'spend-voided', { voidedAt: NOW });
  const listId = createList(db, { userId: USER_ID, name: 'Month-end shop', templateId: groceries.templateId });
  addItem(db, { userId: USER_ID, listId, name: 'Bread' });
  await pushOutbox(db, server, USER_ID);
  return { allowanceId, listId };
}

/** *Clear this phone*, then onboarding again: a new month for the same period. */
function clearAndStartOver() {
  clearLocalData(db, USER_ID);
  return onboard({ pinHash: 'this-phone', names: ['Food', 'Taxi', 'Airtime', 'Soap'] });
}

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
  server = new FakeServer();
  // The server-side trigger made this row when the account was created.
  server.table('app_user').set(USER_ID, {
    user_id: USER_ID,
    display_name: 'Student',
    updated_at: new Date(2025, 8, 1).toISOString(),
  });
});

afterEach(() => close());

describe('the first sync on a phone', () => {
  it('pushes as usual when the server has nothing this phone lacks', async () => {
    onboard({ pinHash: 'first-phone', names: ['Groceries', 'Transport', 'Data'] });
    const outcome = await syncAccount(db, server, USER_ID, { firstOnThisPhone: true });
    expect(outcome.kind).toBe('pushed');
    expect(server.table('allowance').has(month().allowanceId)).toBe(true);
  });

  it('is held after Clear this phone, with nothing sent, naming the month the server has', async () => {
    const { allowanceId } = await aMonthOnTheServer();
    clearAndStartOver();
    const upsertsBefore = server.upserts.length;

    const outcome = await syncAccount(db, server, USER_ID, { firstOnThisPhone: true });

    expect(outcome).toEqual({
      kind: 'held',
      serverOnly: [{ allowanceId, periodStart: '2025-09-05' }],
    });
    expect(server.upserts).toHaveLength(upsertsBefore);
    // The phone's fresh pockets have not landed beside the server's.
    expect([...server.table('user_pocket_template').values()].map((t) => t.name)).not.toContain('Food');
  });

  it('is held for the right reason: pushed anyway, the fresh month is refused for good', async () => {
    await aMonthOnTheServer();
    const { allowanceId: fresh } = clearAndStartOver();

    const result = await pushOutbox(db, server, USER_ID);

    expect(result.rejected.find((r) => r.id === fresh)?.message).toContain('allowance_one_per_period');
  });

  it('is not asked once this phone has synced', async () => {
    await aMonthOnTheServer();
    const asked = vi.spyOn(server, 'rowsWhere');
    const outcome = await syncAccount(db, server, USER_ID, { firstOnThisPhone: false });
    expect(outcome.kind).toBe('pushed');
    expect(asked).not.toHaveBeenCalled();
  });
});

describe('bringBackServerCopy', () => {
  it('replaces the fresh month with the server’s, spends and lists included', async () => {
    const { allowanceId, listId } = await aMonthOnTheServer();
    clearAndStartOver();

    const result = await bringBackServerCopy(db, server, USER_ID);

    expect(result.periods).toBe(1);
    expect(month().allowanceId).toBe(allowanceId);
    expect(pockets().map((p) => p.name).sort()).toEqual(['Data', 'Groceries', 'Transport']);
    const groceries = pockets().find((p) => p.name === 'Groceries')!;
    // The voided spend counts zero, as the ledger counts it.
    expect(groceries.spent.cents).toBe(Money.rands(40).cents);
    const list = db.select().from(shoppingList).where(eq(shoppingList.listId, listId)).get();
    expect(list?.name).toBe('Month-end shop');
  });

  it('keeps the PIN chosen on this phone, which the server never had', async () => {
    await aMonthOnTheServer();
    clearAndStartOver();
    await bringBackServerCopy(db, server, USER_ID);
    const user = db.select().from(appUser).where(eq(appUser.userId, USER_ID)).get()!;
    expect(user.pinHash).toBe('this-phone');
    expect(user.displayName).toBe('Naledi');
  });

  it('fills what the server never had by the phone’s own rules', async () => {
    await aMonthOnTheServer();
    clearAndStartOver();
    await bringBackServerCopy(db, server, USER_ID);
    const period = db.select().from(allowance).where(eq(allowance.userId, USER_ID)).get()!;
    expect(period.disbursedOn).toBe(period.periodStart);
    expect(db.select().from(pocketRollover).all()).toEqual([]);
  });

  it('leaves nothing to send, and the next first sync pushes and finds nothing new', async () => {
    await aMonthOnTheServer();
    clearAndStartOver();
    await bringBackServerCopy(db, server, USER_ID);

    expect(outboxCounts(db, USER_ID)).toEqual({ pending: 0, conflicts: 0, deletions: 0 });
    const outcome = await syncAccount(db, server, USER_ID, { firstOnThisPhone: true });
    expect(outcome.kind).toBe('pushed');
    expect(outcome.kind === 'pushed' && outcome.result.sent).toBe(0);
  });

  it('refuses a copy with no months in it, rather than replacing a month with nothing', async () => {
    const { allowanceId } = onboard({ pinHash: 'this-phone', names: ['Food', 'Taxi', 'Airtime'] });

    await expect(bringBackServerCopy(db, server, USER_ID)).rejects.toThrow('no months');

    expect(month().allowanceId).toBe(allowanceId);
  });

  it('changes nothing on the phone when the read fails part-way', async () => {
    await aMonthOnTheServer();
    const { allowanceId: fresh } = clearAndStartOver();
    let reads = 0;
    const real = server.rowsWhere.bind(server);
    server.rowsWhere = async (...args) => {
      if ((reads += 1) === 5) throw new OfflineError();
      return real(...args);
    };

    await expect(bringBackServerCopy(db, server, USER_ID)).rejects.toBeInstanceOf(OfflineError);

    expect(month().allowanceId).toBe(fresh);
    expect(pockets().map((p) => p.name)).toContain('Food');
  });
});

describe('restoring before onboarding', () => {
  it('offers the server’s months to a phone with none of its own', async () => {
    const { allowanceId } = await aMonthOnTheServer();
    clearLocalData(db, USER_ID);

    expect(await monthsToRestore(db, server, USER_ID)).toEqual([{ allowanceId, periodStart: '2025-09-05' }]);
  });

  it('offers nothing to a phone that has a month of its own, and does not ask', async () => {
    await aMonthOnTheServer();
    clearAndStartOver();
    const asked = vi.spyOn(server, 'rowsWhere');

    expect(await monthsToRestore(db, server, USER_ID)).toEqual([]);
    expect(asked).not.toHaveBeenCalled();
  });

  it('offers nothing when the server has nothing', async () => {
    expect(await monthsToRestore(db, server, USER_ID)).toEqual([]);
  });

  it('restores the account with the PIN chosen for this phone, with nothing left to send', async () => {
    const { allowanceId } = await aMonthOnTheServer();
    clearLocalData(db, USER_ID);

    const copy = await fetchServerCopy(server, USER_ID);
    restoreServerCopy(db, USER_ID, copy, { pinHash: 'chosen-at-restore', biometricEnabled: true });

    expect(month().allowanceId).toBe(allowanceId);
    const user = db.select().from(appUser).where(eq(appUser.userId, USER_ID)).get()!;
    expect(user.pinHash).toBe('chosen-at-restore');
    expect(user.biometricEnabled).toBe(true);
    expect(outboxCounts(db, USER_ID)).toEqual({ pending: 0, conflicts: 0, deletions: 0 });
  });

  it('will not bring a copy back to a phone with no PIN to open it with', async () => {
    await aMonthOnTheServer();
    clearLocalData(db, USER_ID);

    await expect(bringBackServerCopy(db, server, USER_ID)).rejects.toThrow('no PIN');
  });
});
