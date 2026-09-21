/**
 * Opening the database and bringing it up to date, before any screen reads it.
 *
 * Two things have to happen on a handset before a query is safe, and neither
 * happened anywhere until this file existed. The database file has to be
 * opened, and the migrations have to be applied to it — a student who installed
 * the app a month ago has last month's tables, and `drizzle-kit`'s output is
 * inert unless something runs it.
 *
 * `useMigrations` is the migrator's own hook. It applies every journal entry
 * the device has not seen, inside a transaction each, and reports one of three
 * states. The gate below is the point of the file: children do not render, so
 * no screen can run a query against a schema that is still being changed.
 *
 * `migrations.js` is generated, and reaching it needs both halves of the build
 * pipeline — `metro.config.js` resolves `.sql`, `babel.config.js` inlines it.
 * See those files.
 *
 * What this file does *not* do is own the connection. It used to, in a
 * `useState` initialiser, and that was the bug behind Home's unreadable
 * `prepareSync` failure: this component is mounted and unmounted by
 * `RootNavigator` as auth resolves, and a second handle on the same file lets
 * `expo-sqlite` close the first one underneath the app. `client.ts` holds the
 * connection for the life of the bundle and explains the mechanism in full.
 */

import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { NothingState, useTheme } from '@/theme';
import { openDatabase } from './client';
import migrations from './migrations/migrations';
import type { Database } from './types';

const DatabaseContext = createContext<Database | null>(null);

/**
 * The open database.
 *
 * Throws rather than returning null: `DatabaseProvider` does not render its
 * children until migrations have succeeded, so a component that got here at
 * all has a migrated database. A nullable return would push that check into
 * every caller for a case that cannot happen.
 */
export function useDatabase(): Database {
  const database = useContext(DatabaseContext);
  if (database === null) {
    throw new Error('useDatabase must be used inside a DatabaseProvider');
  }
  return database;
}

export interface DatabaseProviderProps {
  children: ReactNode;
  /**
   * Shown while the migrations run. The app already draws its own ground
   * during the font and session reads, and this is the same wait, so the
   * caller passes the same thing rather than this file inventing a second
   * loading treatment.
   */
  fallback?: ReactNode;
}

export function DatabaseProvider({ children, fallback = null }: DatabaseProviderProps) {
  // `useMigrations` runs its migration once, on mount, and offers no way to ask
  // again — so the retry below remounts the component that holds it. That is
  // why the hook lives in `Migrate` rather than here: this component owns the
  // attempt count, and a remount has to start the migration over.
  const [attempt, setAttempt] = useState(0);
  const retry = () => setAttempt((count) => count + 1);

  // Idempotent, so calling it during a render is safe: the first call opens the
  // file and every call after it returns that same connection. `useMigrations`
  // depends on the handle being identical across renders, and this is a
  // stronger guarantee than component state was — it holds across remounts too.
  //
  // Caught rather than thrown on: `client.ts` checks the connection before
  // handing it over, and a failure there is the same kind of thing as a failed
  // migration — the storage is unusable and there is nothing behind this to
  // fall back to. It gets the same card rather than an unhandled render error,
  // which on a handset is a blank screen.
  let database: Database;
  try {
    database = openDatabase();
  } catch (error) {
    return (
      <StorageFailure
        error={error instanceof Error ? error : new Error(String(error))}
        detail="The app could not open its storage, so nothing has been read yet."
        onRetry={retry}
      />
    );
  }

  return (
    <Migrate key={attempt} database={database} fallback={fallback} onRetry={retry}>
      {children}
    </Migrate>
  );
}

function Migrate({
  database,
  children,
  fallback,
  onRetry,
}: {
  database: Database;
  children: ReactNode;
  fallback: ReactNode;
  onRetry: () => void;
}) {
  const { success, error } = useMigrations(database, migrations);

  if (error !== undefined) {
    return (
      <StorageFailure
        error={error}
        detail="The app could not finish updating its storage, so nothing has been read yet."
        onRetry={onRetry}
      />
    );
  }
  if (!success) return <>{fallback}</>;

  return <DatabaseContext.Provider value={database}>{children}</DatabaseContext.Provider>;
}

/**
 * Storage that could not be opened or could not be migrated is the one error
 * the app cannot route around: every screen reads this database, so there is no
 * part of the app still working to offer as a way out.
 *
 * It is drawn as §7.10's `error` — the bordered card — and not as `fullScreen`,
 * which the doc earns once and gives to Shop's cold start. The card sits on the
 * ground in the screen gutter because there is no shell yet to put it in.
 *
 * `Try again` is §7.8's word for a failed write, reused here: it remounts the
 * migrator, which is worth a tap when the failure was a locked file or a device
 * that ran out of room mid-write.
 */
function StorageFailure({
  error,
  detail,
  onRetry,
}: {
  error: Error;
  detail: string;
  onRetry: () => void;
}) {
  const theme = useTheme();

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.space4,
        backgroundColor: theme.color.background,
      }}
    >
      <NothingState
        variant="error"
        icon="triangle-alert"
        title="Your pockets could not be opened"
        message={`${detail} Your money and your spending are still on this phone. ${error.message}`}
        action={{ label: 'Try again', onPress: onRetry }}
      />
    </View>
  );
}
