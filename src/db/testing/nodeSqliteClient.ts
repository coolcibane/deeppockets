/**
 * A Node-side stand-in for `expo-sqlite`, so the data layer can be tested.
 *
 * `expo-sqlite` is a native module and does not load outside a React Native
 * runtime. This implements the small surface that `drizzle-orm/expo-sqlite`
 * actually calls — `prepareSync`, `executeSync`, `executeForRawResultSync`,
 * `execSync` — on top of Node's built-in `node:sqlite`.
 *
 * The point is that the *driver* is not mocked. Tests using this run the real
 * Drizzle expo code path, generating the same SQL and going through the same
 * transaction handling as the app; only the C library underneath is a
 * different build of SQLite. A test double for the query layer would prove
 * nothing about the query layer.
 */

import { DatabaseSync } from 'node:sqlite';
// The package index re-exports the live-query helper, which imports
// `expo-sqlite` at runtime; the driver subpath does not. Importing the driver
// directly is what keeps this file loadable under Node.
import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { schema } from '../schema';
import type { Database } from '../types';

type Bindable = string | number | bigint | null | Uint8Array;

/** Drizzle hands parameters over as an array; node:sqlite wants them spread. */
function bindable(params: readonly unknown[]): Bindable[] {
  return params.map((param) => {
    if (param === undefined || param === null) return null;
    if (typeof param === 'boolean') return param ? 1 : 0;
    return param as Bindable;
  });
}

function prepared(statement: ReturnType<DatabaseSync['prepare']>) {
  // A statement with result columns is a query; one without is a mutation.
  // Deciding up front means the statement is executed exactly once, which
  // matters: running an INSERT twice to satisfy two accessors would double
  // every row the tests write.
  const isQuery = statement.columns().length > 0;

  const execute = <T>(params: readonly unknown[], asArrays: boolean) => {
    const bound = bindable(params);
    if (isQuery) {
      statement.setReturnArrays(asArrays);
      const rows = statement.all(...bound) as T[];
      return { rows, changes: 0, lastInsertRowid: 0 };
    }
    const info = statement.run(...bound);
    return {
      rows: [] as T[],
      changes: Number(info.changes),
      lastInsertRowid: Number(info.lastInsertRowid),
    };
  };

  return {
    executeSync(params: readonly unknown[] = []) {
      const result = execute<Record<string, unknown>>(params, false);
      return {
        changes: result.changes,
        lastInsertRowId: result.lastInsertRowid,
        getAllSync: () => result.rows,
        getFirstSync: () => result.rows[0] ?? null,
      };
    },
    executeForRawResultSync(params: readonly unknown[] = []) {
      // Values mode: Drizzle maps positionally, so the row has to arrive as an
      // array. Reading it as an object and taking `Object.values` looks
      // equivalent and is not — a join whose two tables share a column name
      // (`allowance.amount_cents` and `transaction_record.amount_cents`, say)
      // collapses to one key, and every value after the collision is then read
      // into the wrong column. `setReturnArrays` keeps all of them.
      const result = execute<unknown[]>(params, true);
      return { getAllSync: () => result.rows };
    },
  };
}

/** The `expo-sqlite` shape Drizzle expects, backed by `node:sqlite`. */
export function createNodeSQLiteClient(path = ':memory:') {
  const database = new DatabaseSync(path);
  return {
    raw: database,
    prepareSync(sql: string) {
      return prepared(database.prepare(sql));
    },
    execSync(sql: string) {
      database.exec(sql);
    },
    closeSync() {
      database.close();
    },
  };
}

export type NodeSQLiteClient = ReturnType<typeof createNodeSQLiteClient>;

/** One migration, as the journal orders them. */
export interface Migration {
  /** The journal's `tag`, e.g. `0001_pocket_template_icon_key`. */
  readonly tag: string;
  /** Split on `--> statement-breakpoint`, exactly as the migrator splits it. */
  readonly statements: readonly string[];
}

/**
 * Every migration, in the order the device will apply them.
 *
 * Read from `meta/_journal.json` rather than by sorting the directory, because
 * the journal is what `drizzle-orm/expo-sqlite/migrator` itself walks. A file
 * that is present but unjournalled never runs on a handset, and must not run
 * here either.
 */
export function migrationsInJournalOrder(): Migration[] {
  const directory = join(process.cwd(), 'src', 'db', 'migrations');
  const journal = JSON.parse(
    readFileSync(join(directory, 'meta', '_journal.json'), 'utf8')
  ) as { entries: { idx: number; tag: string }[] };

  if (journal.entries.length === 0) {
    throw new Error(
      'no migrations journalled — run `npx drizzle-kit generate` before testing'
    );
  }

  return [...journal.entries]
    .sort((a, b) => a.idx - b.idx)
    .map((entry) => ({
      tag: entry.tag,
      statements: readFileSync(join(directory, `${entry.tag}.sql`), 'utf8')
        .split('--> statement-breakpoint')
        .map((statement) => statement.trim())
        .filter((statement) => statement !== ''),
    }));
}

/**
 * The migrations exactly as the device sees them.
 *
 * `migrations.js` is an ES module whose `.sql` imports only become strings
 * after `babel-plugin-inline-import` has run, so it cannot be imported under
 * Node. This rebuilds the object that file evaluates to — same journal, same
 * `m0000`/`m0001` keys, same untouched file contents — so a test can hand it
 * to `drizzle-orm/expo-sqlite/migrator` and run the migrator the handset runs,
 * rather than a stand-in that splits the statements differently.
 */
export function inlinedMigrations(): {
  journal: { entries: { idx: number; tag: string; when: number }[] };
  migrations: Record<string, string>;
} {
  const directory = join(process.cwd(), 'src', 'db', 'migrations');
  const journal = JSON.parse(
    readFileSync(join(directory, 'meta', '_journal.json'), 'utf8')
  ) as { entries: { idx: number; tag: string; when: number }[] };

  const migrations: Record<string, string> = {};
  for (const entry of journal.entries) {
    migrations[`m${entry.idx.toString().padStart(4, '0')}`] = readFileSync(
      join(directory, `${entry.tag}.sql`),
      'utf8'
    );
  }

  return { journal, migrations };
}

/**
 * Applies one migration the way the device does: inside a transaction.
 *
 * The transaction is not incidental. Drizzle's SQLite dialect wraps each
 * migration in `BEGIN`/`COMMIT`, and that is what makes `PRAGMA foreign_keys`
 * a no-op inside a migration file — so a migration tested outside one can pass
 * here and still destroy a student's ledger on their phone. See
 * `migrations.test.ts`.
 */
export function applyMigration(
  client: NodeSQLiteClient,
  migration: Migration
): void {
  client.execSync('BEGIN');
  try {
    for (const statement of migration.statements) client.execSync(statement);
    client.execSync('COMMIT');
  } catch (error) {
    client.execSync('ROLLBACK');
    throw error;
  }
}

/**
 * An in-memory database with the generated migrations applied.
 *
 * Runs the real `drizzle-kit generate` output rather than a hand-written
 * `CREATE TABLE`, so a schema change that does not survive migration fails
 * here instead of on a handset.
 */
export function createTestDatabase(): {
  db: Database;
  client: NodeSQLiteClient;
  close: () => void;
} {
  const client = createNodeSQLiteClient();
  client.execSync('PRAGMA foreign_keys = ON;');

  for (const migration of migrationsInJournalOrder()) {
    applyMigration(client, migration);
  }

  // The cast is the whole point of the shim: Drizzle only ever calls the
  // methods implemented above, and expo-sqlite's full type cannot be
  // constructed outside React Native.
  const db = drizzle(client as never, { schema }) as unknown as Database;
  return { db, client, close: () => client.closeSync() };
}
