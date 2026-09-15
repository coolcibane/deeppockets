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
import { readFileSync, readdirSync } from 'node:fs';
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

/**
 * An in-memory database with the generated migration applied.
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

  const directory = join(process.cwd(), 'src', 'db', 'migrations');
  const files = readdirSync(directory)
    .filter((name) => name.endsWith('.sql'))
    .sort();
  if (files.length === 0) {
    throw new Error(
      'no migrations found — run `npx drizzle-kit generate` before testing'
    );
  }
  for (const file of files) {
    const sql = readFileSync(join(directory, file), 'utf8');
    for (const statement of sql.split('--> statement-breakpoint')) {
      const trimmed = statement.trim();
      if (trimmed !== '') client.execSync(trimmed);
    }
  }

  // The cast is the whole point of the shim: Drizzle only ever calls the
  // methods implemented above, and expo-sqlite's full type cannot be
  // constructed outside React Native.
  const db = drizzle(client as never, { schema }) as unknown as Database;
  return { db, client, close: () => client.closeSync() };
}
