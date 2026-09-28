import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let nextId = 0;
vi.mock('../db/client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { eq } from 'drizzle-orm';

import { Money } from '../domain/money';
import {
  appUser,
  syncDeletion,
  transactionRecord,
  userPocketTemplate,
} from '../db/schema';
import type { ServerRow, SyncedTable } from '../db/syncOutbox';
import { createTestDatabase } from '../db/testing/nodeSqliteClient';
import type { Database } from '../db/types';
import {
  OfflineError,
  RejectedError,
  pushOutbox,
  type ServerVersion,
  type SyncBackend,
} from './push';

const { writeOnboarding } = await import('../db/onboarding');
const { saveAllocation } = await import('../db/budget');
const { recordSpend } = await import('../db/ledger');
const { addItem, createList, deleteList } = await import('../db/lists');
const { keepPhoneVersions, outboxCounts } = await import('../db/syncOutbox');
const { currentAllowanceFor, pocketsIn } = await import('../db/pockets');

/**
 * A server in memory, holding itself to what the real one enforces: foreign
 * keys (a row naming a parent it does not have is refused), BR-01 on every
 * `budget_pocket` row as it lands (the `check_allocation_ceiling` trigger),
 * and a statement that fails whole when any row in it fails.
 */
class FakeServer implements SyncBackend {
  readonly tables = new Map<string, Map<string, ServerRow>>();
  readonly upserts: { table: string; ids: string[] }[] = [];
  offline = false;
  refuse: (table: string, row: ServerRow) => string | null = () => null;
  /** Runs inside the first upsert, to change the phone mid-push. */
  duringUpsert: (() => void) | null = null;

  table(name: string) {
    let found = this.tables.get(name);
    if (found === undefined) this.tables.set(name, (found = new Map()));
    return found;
  }

  async versions(table: SyncedTable, pk: string, ids: readonly string[]) {
    if (this.offline) throw new OfflineError();
    const out = new Map<string, ServerVersion>();
    for (const id of ids) {
      const row = this.table(table).get(id);
      if (row === undefined) continue;
      out.set(id, {
        updatedAt: Date.parse(String(row.updated_at)),
        allocatedCents: table === 'budget_pocket' ? Number(row.allocated_amount) : undefined,
      });
    }
    return out;
  }

  async upsert(table: SyncedTable, pk: string, rows: readonly ServerRow[]) {
    if (this.offline) throw new OfflineError();
    if (this.duringUpsert !== null) {
      const hook = this.duringUpsert;
      this.duringUpsert = null;
      hook();
    }
    // One statement: check every row before any lands.
    const staged = new Map(this.table(table));
    for (const row of rows) {
      const reason = this.refuse(table, row) ?? this.foreignKeys(table, row) ?? null;
      if (reason !== null) throw new RejectedError(reason, '23503');
      staged.set(String(row[pk]), { ...(staged.get(String(row[pk])) ?? {}), ...row });
      if (table === 'budget_pocket') {
        const reason2 = this.allocationCeiling(staged, String(row.allowance_id));
        if (reason2 !== null) throw new RejectedError(reason2, 'P0001');
      }
    }
    this.tables.set(table, staged);
    this.upserts.push({ table, ids: rows.map((row) => String(row[pk])) });
  }

  async remove(table: string, pk: string, ids: readonly string[]) {
    if (this.offline) throw new OfflineError();
    for (const id of ids) this.table(table).delete(id);
    if (table === 'shopping_list') {
      for (const [id, item] of this.table('shopping_list_item')) {
        if (ids.includes(String(item.list_id))) this.table('shopping_list_item').delete(id);
      }
    }
  }

  private has(table: string, id: unknown) {
    return id === null || id === undefined || this.table(table).has(String(id));
  }

  private foreignKeys(table: string, row: ServerRow): string | null {
    const needs: [string, unknown][] = {
      app_user: [],
      user_pocket_template: [['app_user', row.user_id]],
      allowance: [['app_user', row.user_id]],
      savings_goal: [['app_user', row.user_id]],
      budget_pocket: [['allowance', row.allowance_id], ['user_pocket_template', row.template_id]],
      transaction_record: [['budget_pocket', row.pocket_id]],
      pocket_rollover: [['budget_pocket', row.from_pocket_id], ['budget_pocket', row.to_pocket_id], ['savings_goal', row.to_goal_id]],
      shopping_list: [['user_pocket_template', row.template_id], ['transaction_record', row.logged_transaction_id]],
      shopping_list_item: [['shopping_list', row.list_id]],
    }[table] as [string, unknown][];
    const missing = needs.find(([parent, id]) => !this.has(parent, id));
    return missing === undefined ? null : `insert on ${table} violates foreign key to ${missing[0]}`;
  }

  private allocationCeiling(pockets: Map<string, ServerRow>, allowanceId: string): string | null {
    const period = this.table('allowance').get(allowanceId);
    if (period === undefined) return null;
    let allocated = 0;
    let carried = 0;
    for (const p of pockets.values()) {
      if (p.allowance_id !== allowanceId) continue;
      allocated += Number(p.allocated_amount);
      carried += Number(p.carried_in_amount);
    }
    return allocated > Number(period.amount_cents) + carried ? 'BR-01 violated' : null;
  }
}

let db: Database;
let close: () => void;
let server: FakeServer;

const USER_ID = 'user-naledi';
const NOW = new Date(2025, 8, 20, 14, 30);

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
  writeOnboarding(db, {
    userId: USER_ID,
    displayName: 'Naledi',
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
});

afterEach(() => close());

function pockets() {
  return pocketsIn(db, currentAllowanceFor(db, USER_ID, NOW)!.allowanceId);
}

describe('pushOutbox', () => {
  it('sends a whole onboarded month in foreign-key order, then has nothing left', async () => {
    const result = await pushOutbox(db, server, USER_ID);

    expect(result.rejected).toEqual([]);
    expect(result.conflicts).toBe(0);
    expect(server.upserts.map((u) => u.table)).toEqual([
      'app_user',
      'user_pocket_template',
      'allowance',
      'budget_pocket',
      'budget_pocket',
      'budget_pocket',
    ]);
    expect(server.table('app_user').get(USER_ID)!.display_name).toBe('Naledi');
    expect(outboxCounts(db, USER_ID)).toEqual({ pending: 0, conflicts: 0, deletions: 0 });

    server.upserts.length = 0;
    const again = await pushOutbox(db, server, USER_ID);
    expect(again.sent).toBe(0);
    expect(server.upserts).toHaveLength(0);
  });

  it('never sends the local-only columns, spent_amount or catalogue ids', async () => {
    const [groceries] = pockets();
    recordSpend(db, {
      transactionId: 'spend-1',
      pocketId: groceries.pocketId!,
      amount: Money.rands(40),
      occurredAt: NOW,
      productId: 'prd-white-bread-loaf-700g',
      retailerId: 'ret-shoprite-berea',
    });
    await pushOutbox(db, server, USER_ID);

    const user = server.table('app_user').get(USER_ID)!;
    expect(user).not.toHaveProperty('pin_hash');
    expect(user).not.toHaveProperty('biometric_enabled');
    expect(user).not.toHaveProperty('sync_status');
    expect(server.table('allowance').values().next().value).not.toHaveProperty('disbursed_on');
    expect(server.table('budget_pocket').get(groceries.pocketId!)).not.toHaveProperty('spent_amount');
    const spend = server.table('transaction_record').get('spend-1')!;
    expect(spend.product_id).toBeNull();
    expect(spend.retailer_id).toBeNull();
    expect(spend.sync_status).toBe('SYNCED');
    expect(spend.updated_at).toMatch(/Z$/);
  });

  it('leaves everything pending, and says so, when the server cannot be reached', async () => {
    server.offline = true;
    await expect(pushOutbox(db, server, USER_ID)).rejects.toBeInstanceOf(OfflineError);
    expect(outboxCounts(db, USER_ID).pending).toBeGreaterThan(0);

    // The app works the same meanwhile: a spend still lands locally.
    recordSpend(db, { transactionId: 's', pocketId: pockets()[0].pocketId!, amount: Money.rands(5), occurredAt: NOW });

    server.offline = false;
    await pushOutbox(db, server, USER_ID);
    expect(outboxCounts(db, USER_ID).pending).toBe(0);
    expect(server.table('transaction_record').has('s')).toBe(true);
  });

  it('does not overwrite a newer server copy; marks it, and lets the student keep the phone’s', async () => {
    await pushOutbox(db, server, USER_ID);
    const [groceries] = pockets();

    // Another phone renamed it later than this one will.
    server.table('user_pocket_template').get(groceries.templateId)!.name = 'Food';
    server.table('user_pocket_template').get(groceries.templateId)!.updated_at = new Date(2025, 8, 25).toISOString();
    db.update(userPocketTemplate)
      .set({ name: 'Groceries & toiletries', syncStatus: 'PENDING', updatedAt: new Date(2025, 8, 21).getTime() })
      .where(eq(userPocketTemplate.templateId, groceries.templateId))
      .run();

    const result = await pushOutbox(db, server, USER_ID);
    expect(result.conflicts).toBe(1);
    expect(server.table('user_pocket_template').get(groceries.templateId)!.name).toBe('Food');
    expect(outboxCounts(db, USER_ID).conflicts).toBe(1);

    db.transaction((tx) => keepPhoneVersions(tx, USER_ID, new Date(2025, 8, 26)));
    await pushOutbox(db, server, USER_ID);
    expect(server.table('user_pocket_template').get(groceries.templateId)!.name).toBe('Groceries & toiletries');
    expect(outboxCounts(db, USER_ID).conflicts).toBe(0);
  });

  it('lands the rest of a batch the server partly refuses, and keeps its reason', async () => {
    await pushOutbox(db, server, USER_ID);
    const [groceries] = pockets();
    for (const id of ['a', 'b', 'c']) {
      recordSpend(db, { transactionId: id, pocketId: groceries.pocketId!, amount: Money.rands(1), occurredAt: NOW });
    }
    server.refuse = (table, row) =>
      table === 'transaction_record' && row.transaction_id === 'b' ? 'new row violates row-level security policy' : null;

    const result = await pushOutbox(db, server, USER_ID);
    expect([...server.table('transaction_record').keys()].sort()).toEqual(['a', 'c']);
    expect(result.rejected).toEqual([
      { table: 'transaction_record', id: 'b', message: 'new row violates row-level security policy' },
    ]);
    const b = db.select().from(transactionRecord).where(eq(transactionRecord.transactionId, 'b')).get()!;
    expect(b.syncStatus).toBe('CONFLICT');
  });

  it('keeps a row pending when it changes while the push is in flight', async () => {
    server.duringUpsert = () => {
      db.update(appUser)
        .set({ displayName: 'Naledi M', updatedAt: NOW.getTime() + 60_000 })
        .where(eq(appUser.userId, USER_ID))
        .run();
    };
    await pushOutbox(db, server, USER_ID);
    expect(db.select().from(appUser).get()!.syncStatus).toBe('PENDING');

    await pushOutbox(db, server, USER_ID);
    expect(server.table('app_user').get(USER_ID)!.display_name).toBe('Naledi M');
  });

  it('moves money between pockets without the server ever seeing the period over', async () => {
    await pushOutbox(db, server, USER_ID);
    const [groceries, transport, data] = pockets();
    // Fully allocated at R1 000 each; move R500 from Data to Groceries.
    saveAllocation(db, {
      allowanceId: currentAllowanceFor(db, USER_ID, NOW)!.allowanceId,
      entries: [
        { templateId: groceries.templateId, amount: groceries.allocated.add(Money.rands(500)) },
        { templateId: transport.templateId, amount: transport.allocated },
        { templateId: data.templateId, amount: data.allocated.subtract(Money.rands(500)) },
      ],
    });

    const result = await pushOutbox(db, server, USER_ID);
    expect(result.rejected).toEqual([]);
    expect(Number(server.table('budget_pocket').get(groceries.pocketId!)!.allocated_amount)).toBe(
      groceries.allocated.add(Money.rands(500)).cents
    );
  });

  it('sends a delete, and forgets it once the server has it', async () => {
    const [groceries] = pockets();
    const listId = createList(db, { userId: USER_ID, name: 'Shop', templateId: groceries.templateId });
    addItem(db, { userId: USER_ID, listId, name: 'Bread' });
    await pushOutbox(db, server, USER_ID);
    expect(server.table('shopping_list').has(listId)).toBe(true);

    deleteList(db, { userId: USER_ID, listId });
    expect(outboxCounts(db, USER_ID).deletions).toBe(1);
    const result = await pushOutbox(db, server, USER_ID);
    expect(result.deleted).toBe(1);
    expect(server.table('shopping_list').has(listId)).toBe(false);
    expect(server.table('shopping_list_item').size).toBe(0);
    expect(db.select().from(syncDeletion).all()).toHaveLength(0);
  });

  it('never offers another student’s rows, even on the same phone', async () => {
    writeOnboarding(db, {
      userId: 'user-other',
      displayName: 'Other',
      pinHash: 'h',
      biometricEnabled: false,
      pockets: [
        { name: 'A', iconKey: 'bus', colourIndex: 0, essential: false },
        { name: 'B', iconKey: 'bus', colourIndex: 1, essential: false },
        { name: 'C', iconKey: 'bus', colourIndex: 2, essential: false },
      ],
      amount: Money.rands(100),
      asOf: NOW,
    });
    await pushOutbox(db, server, USER_ID);
    const sentUsers = [...server.table('allowance').values()].map((row) => row.user_id);
    expect(new Set(sentUsers)).toEqual(new Set([USER_ID]));
    // Theirs are still waiting for them.
    expect(outboxCounts(db, 'user-other').pending).toBeGreaterThan(0);
  });
});
