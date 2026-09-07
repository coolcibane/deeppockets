import type { Config } from 'drizzle-kit';

/**
 * Drizzle Kit, pointed at the local SQLite schema.
 *
 * `driver: 'expo'` makes the generator emit a `migrations.js` bundle alongside
 * the SQL, which is what `drizzle-orm/expo-sqlite/migrator` reads at runtime —
 * a React Native bundle has no filesystem to read `.sql` files from.
 *
 * The server's Postgres schema is generated and migrated separately; this
 * config is only ever about the on-device copy.
 */
export default {
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
} satisfies Config;
