/**
 * Opening the local database.
 *
 * The only module that touches `expo-sqlite` directly. Everything else takes a
 * `Database` from `types.ts`, which is what lets the data layer be tested
 * against a plain SQLite build with no native module in the way.
 *
 * # One connection, for the life of the bundle
 *
 * The connection is opened once and kept in a module-level variable, and that
 * is load-bearing rather than tidiness. `expo-sqlite` keys its native
 * connections by file path and hands the *same* native handle back to a second
 * `openDatabaseSync` for a path it already has open. Each of those calls gets
 * its own JavaScript object, and when one of them is collected, expo closes the
 * native handle underneath — `NativeDatabase.sharedObjectDidRelease` calls
 * `sqlite3_close` — without marking it closed and without dropping it from the
 * cache. The surviving handle then looks open, passes every guard, and fails on
 * its next `prepareSync`.
 *
 * That is not a hypothetical. `DatabaseProvider` used to open the database in a
 * `useState` initialiser, so a discarded render or a remount — and
 * `RootNavigator` swaps the whole subtree on every auth transition — opened a
 * second handle. Migrations ran before the first was collected and passed; by
 * the time Home read a pocket, the connection under it had been closed. What
 * reaches the screen is `NativeDatabase.prepareSync ... java.lang.
 * NullPointerException`, because expo builds its error message from a closed
 * handle and gets nothing back.
 *
 * Holding the connection here means one `openDatabaseSync` per runtime, one
 * shared object, and a strong reference that nothing can drop — so there is no
 * collection and no close.
 */

// The driver subpath, not the package index: the index re-exports the
// live-query helper, which pulls `expo-sqlite` into the graph of anything that
// imports it. Nothing here uses `useLiveQuery`.
import { drizzle } from 'drizzle-orm/expo-sqlite/driver';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { schema } from './schema';
import type { Database } from './types';

export const DATABASE_NAME = 'deep-pockets.db';

/**
 * The native handle and the Drizzle wrapper around it, memoised separately so
 * that a failed `connect` can be retried without ever asking `expo-sqlite` for
 * a second handle on the same file — which is the thing that must not happen.
 */
let client: SQLite.SQLiteDatabase | undefined;
let connection: Database | undefined;

/**
 * The database, opening it on the first call.
 *
 * Lazy rather than opened at module scope so that importing this file does not
 * touch the filesystem — but memoised, so every caller after the first gets the
 * connection that is already open. Safe to call during a render.
 *
 * `openDatabaseSync` rather than the async form: the driver is synchronous
 * (see the note on `Database`), so an async handle would buy nothing.
 */
export function openDatabase(): Database {
  client ??= SQLite.openDatabaseSync(DATABASE_NAME);
  connection ??= connect(client);
  return connection;
}

/**
 * Turns an open native handle into a Drizzle database, having checked it works.
 *
 * Foreign keys are off by default in SQLite and have to be asked for on every
 * connection. Without this the cascade deletes declared in `schema.ts` are
 * decoration, and a deleted user leaves their allowances behind.
 *
 * The pragma is then *read back*, which is the check. `execSync` throws away
 * `sqlite3_exec`'s return code, so a pragma that did not take is silent; and a
 * handle that expo has closed underneath us answers no statement at all. One
 * round trip catches both, here, where the failure can be reported as the
 * database failing to open — instead of surfacing three screens away as an
 * unreadable native error in the middle of reading someone's pockets.
 *
 * Exported for `client.test.ts`, which has no native module to open.
 */
export function connect(client: SQLite.SQLiteDatabase): Database {
  client.execSync('PRAGMA foreign_keys = ON;');

  const row = client.prepareSync('PRAGMA foreign_keys').executeSync().getFirstSync() as
    | { foreign_keys: number }
    | null;

  if (row?.foreign_keys !== 1) {
    throw new Error(
      'The database opened but would not take `PRAGMA foreign_keys = ON`, so its ' +
        'cascade deletes are not being enforced. Refusing to read or write through it.'
    );
  }

  return drizzle(client, { schema });
}

/**
 * A new row id.
 *
 * `expo-crypto`'s `randomUUID` is a v4 UUID from the platform's secure random
 * source, which is what makes it safe to generate ids on the device: two
 * handsets writing offline will not collide, so a sync that retries cannot
 * create a duplicate row.
 */
export function newId(): string {
  return Crypto.randomUUID();
}
