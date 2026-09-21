import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { describe, expect, it, vi } from 'vitest';

// `onboarding.ts` reaches `client.ts` for `newId`, and that file loads
// expo-sqlite, which does not exist under Node. A counter is the better id
// here anyway: the rows are then the same on every run.
let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `seeded-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { DEFAULT_POCKET_ICON_KEY } from '../domain/models/pocketTemplate';
import { schema } from './schema';
import type { Database } from './types';
import {
  applyMigration,
  createNodeSQLiteClient,
  inlinedMigrations,
  migrationsInJournalOrder,
  type NodeSQLiteClient,
} from './testing/nodeSqliteClient';

const { writeOnboarding } = await import('./onboarding');
const { currentAllowanceFor, pocketsIn } = await import('./pockets');
const { Money } = await import('../domain/money');
const { POCKET_CATALOGUE } = await import('../domain/models/pocketCatalogue');

/**
 * Migrations have to survive a handset that already has data on it.
 *
 * `schema.test.ts` builds its database by migrating an *empty* file, which is
 * the one case where a destructive migration looks fine: there is nothing to
 * destroy. Every student who already has the app is the other case, and this
 * is the file that covers them.
 *
 * What it caught: `0001_pocket_template_icon_key` was generated as a table
 * rebuild — create, copy, `DROP TABLE user_pocket_template`, rename — guarded
 * by `PRAGMA foreign_keys=OFF`. The guard does nothing, because the migrator
 * runs each migration inside a transaction and SQLite documents that pragma as
 * a no-op inside one. So the drop cascaded through `budget_pocket` into
 * `transaction_record` and the migration committed, reporting success, having
 * deleted every pocket and every ledger line on the device.
 *
 * The test is deliberately written against the journal rather than against
 * that one migration, so the next rebuild drizzle-kit generates fails here too.
 */

/** A full set of rows, so a cascade anywhere has something to take with it. */
function seed(client: NodeSQLiteClient): void {
  const now = 1_757_980_800_000; // 2025-09-16, a fixed instant.
  const run = (sql: string) => client.execSync(sql);

  run(
    `INSERT INTO app_user (user_id, display_name, pin_hash, created_at, sync_status, updated_at)
     VALUES ('u1', 'Naledi', 'not-a-real-hash', ${now}, 'PENDING', ${now})`
  );
  run(
    `INSERT INTO user_pocket_template (template_id, user_id, name, is_essential, colour_index, display_order, rollover_policy, is_active, created_at, sync_status, updated_at)
     VALUES ('t1', 'u1', 'Groceries', 1, 0, 0, 'CARRY_OVER', 1, ${now}, 'PENDING', ${now})`
  );
  run(
    `INSERT INTO allowance (allowance_id, user_id, amount_cents, period_start, period_end, payout_status, source, is_closed, created_at, sync_status, updated_at)
     VALUES ('a1', 'u1', 500000, '2025-09-05', '2025-10-02', 'ACTIVE', 'MANUAL', 0, ${now}, 'PENDING', ${now})`
  );
  run(
    `INSERT INTO budget_pocket (pocket_id, allowance_id, template_id, allocated_amount, carried_in_amount, spent_amount, created_at, sync_status, updated_at)
     VALUES ('p1', 'a1', 't1', 200000, 0, 15000, ${now}, 'PENDING', ${now})`
  );
  run(
    `INSERT INTO transaction_record (transaction_id, pocket_id, amount_cents, occurred_at, entry_method, was_override, sync_status, updated_at, created_at)
     VALUES ('x1', 'p1', 15000, ${now}, 'MANUAL', 0, 'PENDING', ${now}, ${now})`
  );
}

function countOf(client: NodeSQLiteClient, table: string): number {
  const row = client
    .prepareSync(`SELECT COUNT(*) AS c FROM ${table}`)
    .executeSync()
    .getFirstSync() as { c: number } | null;
  return row?.c ?? 0;
}

/** The three tables a cascade from `user_pocket_template` would empty. */
const STUDENT_DATA = [
  'user_pocket_template',
  'budget_pocket',
  'transaction_record',
] as const;

describe('migrations on a handset that already has data', () => {
  it('never deletes a row the student put there', () => {
    const [first, ...rest] = migrationsInJournalOrder();
    const client = createNodeSQLiteClient();
    // Exactly what `openDatabase` does before the migrator runs.
    client.execSync('PRAGMA foreign_keys = ON;');

    applyMigration(client, first);
    seed(client);

    const before = Object.fromEntries(
      STUDENT_DATA.map((table) => [table, countOf(client, table)])
    );
    expect(before).toEqual({
      user_pocket_template: 1,
      budget_pocket: 1,
      transaction_record: 1,
    });

    for (const migration of rest) {
      applyMigration(client, migration);
      for (const table of STUDENT_DATA) {
        expect(
          countOf(client, table),
          `${migration.tag} dropped rows from ${table}`
        ).toBe(before[table]);
      }
    }

    client.closeSync();
  });

  it('leaves foreign keys enforced afterwards', () => {
    // A migration that turns foreign keys off and cannot turn them back on
    // would leave the app running with its cascades as decoration.
    const client = createNodeSQLiteClient();
    client.execSync('PRAGMA foreign_keys = ON;');
    for (const migration of migrationsInJournalOrder()) {
      applyMigration(client, migration);
    }

    const row = client
      .prepareSync('PRAGMA foreign_keys')
      .executeSync()
      .getFirstSync() as { foreign_keys: number } | null;
    expect(row?.foreign_keys).toBe(1);

    client.closeSync();
  });

  it('gives a pocket that predates the glyph column the default glyph', () => {
    const [first, ...rest] = migrationsInJournalOrder();
    const client = createNodeSQLiteClient();
    client.execSync('PRAGMA foreign_keys = ON;');

    applyMigration(client, first);
    seed(client);
    for (const migration of rest) applyMigration(client, migration);

    const row = client
      .prepareSync("SELECT icon_key FROM user_pocket_template WHERE template_id = 't1'")
      .executeSync()
      .getFirstSync() as { icon_key: string } | null;
    expect(row?.icon_key).toBe(DEFAULT_POCKET_ICON_KEY);

    client.closeSync();
  });
});

/**
 * The upgrade, end to end, through the code the handset actually runs.
 *
 * The tests above apply migrations with `applyMigration`, which splits the
 * statements itself. `drizzle-orm/expo-sqlite/migrator` splits them differently
 * — it does not trim, does not drop empty segments, and wraps the whole journal
 * in one transaction rather than one each — and it is the migrator that runs on
 * the phone. This runs *that* one, over a database still on last month's
 * schema, and then reads the result with the two statements Home prepares.
 *
 * It is the closest thing to "seed a demo month and open Home" that exists off
 * a device: the same migrator, the same Drizzle driver, the same SQL.
 */
function hasColumn(client: NodeSQLiteClient, table: string, column: string): boolean {
  const rows = client
    .prepareSync(`PRAGMA table_info(${table})`)
    .executeSync()
    .getAllSync() as { name: string }[];
  return rows.some((row) => row.name === column);
}

describe('a handset upgrading to the current schema', () => {
  it('can seed a month and read back everything Home draws', async () => {
    nextId = 0;

    const client = createNodeSQLiteClient();
    client.execSync('PRAGMA foreign_keys = ON;');
    const db = drizzle(client as never, { schema }) as unknown as Database;

    // Last month's app: its `migrations.js` held only the first journal entry,
    // and its run of the migrator is what wrote `__drizzle_migrations`. That
    // row is what this month's migrator reads to decide what it still owes —
    // so it has to be written by the migrator, not faked.
    const current = inlinedMigrations();
    await migrate(db, {
      journal: { entries: current.journal.entries.slice(0, 1) },
      migrations: { m0000: current.migrations.m0000 },
    } as never);
    expect(hasColumn(client, 'user_pocket_template', 'icon_key')).toBe(false);

    // This month's app, opening that same file.
    await migrate(db, current as never);
    expect(hasColumn(client, 'user_pocket_template', 'icon_key')).toBe(true);

    // Onboarding, against the just-upgraded file. This is the whole point of
    // the test: the first thing a student does after an update is the thing
    // that writes to the column the update added.
    const chosen = POCKET_CATALOGUE.slice(0, 5);
    writeOnboarding(db, {
      userId: 'user-under-test',
      displayName: 'Naledi',
      pinHash: 'sha256-of-a-pin',
      biometricEnabled: false,
      pockets: chosen.map((entry) => ({
        name: entry.name,
        iconKey: entry.iconKey,
        colourIndex: entry.colourIndex,
        essential: entry.essential,
      })),
      amount: Money.rands(3000),
      payday: 25,
    });

    const allowance = currentAllowanceFor(db, 'user-under-test', new Date());
    expect(allowance).not.toBeNull();
    expect(allowance!.period.contains(new Date())).toBe(true);

    const pockets = pocketsIn(db, allowance!.allowanceId);
    expect(pockets.map((pocket) => pocket.name)).toEqual(
      chosen.map((entry) => entry.name)
    );
    // The column 0001 added, on rows written after it ran.
    for (const pocket of pockets) {
      expect(pocket.iconKey, pocket.name).toBeTruthy();
      expect(pocket.allocated.isPositive, pocket.name).toBe(true);
    }

    client.closeSync();
  });
});
