/**
 * The database handle types, kept apart from `client.ts` so that anything
 * needing only the type does not pull `expo-sqlite` — a native module — into
 * its module graph. Tests import these; only the app imports `client.ts`.
 */

import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite/driver';
import type { schema } from './schema';

/**
 * The local database.
 *
 * Synchronous, because `drizzle-orm/expo-sqlite` is: its `transaction()` runs
 * the callback and commits in one turn of the event loop. Handing it an async
 * callback would commit before the body had run, so nothing in the data layer
 * is async.
 */
export type Database = ExpoSQLiteDatabase<typeof schema>;

/**
 * A handle inside a transaction. Every function that must run within one takes
 * this rather than `Database`, so the type says where it may be called from.
 */
export type Transactor = Parameters<Parameters<Database['transaction']>[0]>[0];

/** Either handle, for reads that do not care which they are given. */
export type Readable = Database | Transactor;
