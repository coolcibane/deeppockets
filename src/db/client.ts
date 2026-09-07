/**
 * Opening the local database.
 *
 * The only module that touches `expo-sqlite` directly. Everything else takes a
 * `Database` from `types.ts`, which is what lets the data layer be tested
 * against a plain SQLite build with no native module in the way.
 */

import { drizzle } from 'drizzle-orm/expo-sqlite';
import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import { schema } from './schema';
import type { Database } from './types';

export const DATABASE_NAME = 'deep-pockets.db';

/**
 * Opens the database and wraps it in Drizzle.
 *
 * `openDatabaseSync` rather than the async form: the driver is synchronous
 * (see the note on `Database`), so an async handle would buy nothing.
 *
 * Foreign keys are off by default in SQLite and have to be asked for on every
 * connection. Without this the cascade deletes declared in `schema.ts` are
 * decoration, and a deleted user leaves their allowances behind.
 */
export function openDatabase(name: string = DATABASE_NAME): Database {
  const client = SQLite.openDatabaseSync(name);
  client.execSync('PRAGMA foreign_keys = ON;');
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
