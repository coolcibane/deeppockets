/**
 * The connection, and the one rule it has to obey.
 *
 * # What this file is for
 *
 * Home showed §7.10's error card reading "Call to function
 * 'NativeDatabase.prepareSync' has been rejected. Caused by:
 * java.lang.NullPointerException", while migrations, auth and every other
 * screen were fine. Nothing in the SQL was wrong — `pockets.test.ts` and
 * `migrations.test.ts` run the same statements through the same Drizzle driver
 * and pass. The fault was in how often the database was opened.
 *
 * `expo-sqlite` keys native connections by file path. A second
 * `openDatabaseSync` on a path it already has open returns the *same* native
 * handle to a *new* JavaScript object (`SQLiteModule.kt`: "Try to find opened
 * database for fast refresh"). When either of those JavaScript objects is
 * collected, `NativeDatabase.sharedObjectDidRelease` calls `sqlite3_close` — and
 * it neither sets `isClosed` nor drops the entry from the cache. So the handle
 * the app is still holding reports itself open, passes
 * `maybeThrowForClosedDatabase`, and fails on its next `prepareSync`, inside a
 * closed connection, where expo cannot build an error message and Kotlin throws
 * an NPE instead. An opaque native error, three screens from its cause.
 *
 * `DatabaseProvider` opened the database in a `useState` initialiser, and
 * `RootNavigator` swaps that whole subtree as auth resolves — so a second
 * handle was one discarded render or one remount away. Migrations ran before
 * the first handle was collected, which is why they passed.
 *
 * These tests do not reproduce the NPE, which needs Android. They hold the
 * invariant that makes it unreachable: **`expo-sqlite` is asked to open the
 * file exactly once, no matter how many times the app asks for the database.**
 * That is the property whose absence caused this, and it is checkable here.
 */

import { sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createNodeSQLiteClient } from './testing/nodeSqliteClient';

/** How many native handles `expo-sqlite` has been asked for. */
let opened: string[] = [];

vi.mock('expo-sqlite', () => ({
  openDatabaseSync: (name: string) => {
    opened.push(name);
    return createNodeSQLiteClient();
  },
}));

vi.mock('expo-crypto', () => ({ randomUUID: () => 'not-used-here' }));

beforeEach(() => {
  opened = [];
  // `openDatabase` memoises in module scope, which is the whole point of it —
  // so each test needs a fresh module, not a fresh call.
  vi.resetModules();
});

describe('openDatabase', () => {
  it('opens the file once however many times it is asked for', async () => {
    const { openDatabase, DATABASE_NAME } = await import('./client');

    const first = openDatabase();
    for (let i = 0; i < 20; i++) openDatabase();

    expect(opened).toEqual([DATABASE_NAME]);
    expect(openDatabase()).toBe(first);
  });

  it('opens the file once even when the connection check fails and is retried', async () => {
    // A handle that will not take the pragma: `connect` rejects it. The retry
    // must not reach for a second native handle — a second handle on a path
    // expo already has open is exactly what closes the first one.
    vi.doMock('expo-sqlite', () => ({
      openDatabaseSync: (name: string) => {
        opened.push(name);
        const client = createNodeSQLiteClient();
        client.execSync('PRAGMA foreign_keys = OFF;');
        return { ...client, execSync: () => {} };
      },
    }));

    const { openDatabase } = await import('./client');

    expect(() => openDatabase()).toThrow(/foreign_keys/);
    expect(() => openDatabase()).toThrow(/foreign_keys/);
    expect(() => openDatabase()).toThrow(/foreign_keys/);

    expect(opened).toHaveLength(1);
  });
});

describe('connect', () => {
  it('hands back a database that can be read through', async () => {
    const { connect } = await import('./client');
    const client = createNodeSQLiteClient();

    const database = connect(client as never);

    // Not a mock: this is the real Drizzle expo driver preparing a real
    // statement, which is the call that failed on the handset.
    expect(database.all<{ one: number }>(sql`select 1 as one`)).toEqual([{ one: 1 }]);
  });

  it('refuses a connection whose cascades would not be enforced', async () => {
    const { connect } = await import('./client');
    const client = createNodeSQLiteClient();
    // `node:sqlite` enables foreign keys by default and `expo-sqlite` does not,
    // so the handle has to be put into the state a handset's would be in.
    client.execSync('PRAGMA foreign_keys = OFF;');

    // A handle that swallows the pragma, which is what `expo-sqlite` does: its
    // `execSync` discards `sqlite3_exec`'s return code, so a pragma that did
    // not take says nothing. Reading it back is the only way to know.
    expect(() => connect({ ...client, execSync: () => {} } as never)).toThrow(
      /cascade deletes are not being enforced/
    );
  });

  it('reports a handle closed underneath it at the gate, not at a screen', async () => {
    // What the handset actually had: a connection expo had already closed,
    // which still looks open and only fails when something prepares against
    // it. `connect` prepares one statement precisely so this surfaces here.
    const { connect } = await import('./client');
    const closedUnderneath = {
      execSync: () => {},
      prepareSync: () => {
        throw new Error(
          "Call to function 'NativeDatabase.prepareSync' has been rejected. " +
            '→ Caused by: java.lang.NullPointerException'
        );
      },
    };

    expect(() => connect(closedUnderneath as never)).toThrow(/prepareSync/);
  });
});
