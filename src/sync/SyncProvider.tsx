/**
 * When the push runs, and what the pill says about it.
 *
 * # When
 *
 * On opening the app (this mounts once the lock is open), on coming back to
 * the foreground, whenever the student moves to another screen — which is
 * when a write has just finished, since every write in the app happens on one
 * screen and then leaves it — and on demand, from the pill or Settings. No
 * timer: an app that is not being used has nothing new to send, and a timer
 * on an entry-level Android is battery spent on a question already answered.
 *
 * One push at a time. A trigger that arrives while one is running is not
 * lost: the running push is asked to go round once more when it finishes, so
 * a write made during a push is sent without waiting for the next screen.
 *
 * # Offline changes nothing but the pill
 *
 * The push is never awaited by a screen. A failure to reach the server leaves
 * every row pending and the pill saying "Offline"; every read and write in the
 * app carries on against the local database exactly as before (NFR3).
 */

import { usePathname } from 'expo-router';
import Storage from 'expo-sqlite/kv-store';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { useDatabase } from '@/db/DatabaseProvider';
import { keepPhoneVersions, outboxCounts, type OutboxCounts } from '@/db/syncOutbox';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { OfflineError, SignedOutError, pushOutbox, type RejectedRow } from './push';
import { supabaseBackend } from './supabaseBackend';
import type { SyncPhase } from './syncWords';

export interface SyncState {
  readonly phase: SyncPhase;
  readonly lastSyncedAt: Date | null;
  readonly counts: OutboxCounts;
  /** What the server said no to on the last push, for Settings. */
  readonly rejected: readonly RejectedRow[];
  /** A push that failed for a reason that is neither the connection nor the session. */
  readonly failure: string | null;
  readonly syncNow: () => void;
  /** The student's answer to a conflict: this phone's version wins. */
  readonly keepPhoneVersions: () => void;
}

const SyncContext = createContext<SyncState | null>(null);

const EMPTY: OutboxCounts = { pending: 0, conflicts: 0, deletions: 0 };

/** Kept on the phone, so "Synced 14:02" survives the app being closed. */
const lastSyncKey = (userId: string) => `deep-pockets.last-sync.${userId}`;

function readLastSync(userId: string): Date | null {
  try {
    const value = Storage.getItemSync(lastSyncKey(userId));
    return value === null ? null : new Date(Number(value));
  } catch {
    return null;
  }
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const pathname = usePathname();

  const backend = useMemo(() => supabaseBackend(supabase), []);
  const [phase, setPhase] = useState<SyncPhase>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(() =>
    userId === undefined ? null : readLastSync(userId)
  );
  const [counts, setCounts] = useState<OutboxCounts>(EMPTY);
  const [rejected, setRejected] = useState<readonly RejectedRow[]>([]);
  const [failure, setFailure] = useState<string | null>(null);

  const running = useRef(false);
  const again = useRef(false);

  const recount = useCallback(() => {
    if (userId === undefined) return;
    try {
      setCounts(outboxCounts(database, userId));
    } catch {
      // A count that cannot be read is not worth a failure on screen; the
      // next push reads the outbox itself.
    }
  }, [database, userId]);

  const sync = useCallback(async () => {
    if (userId === undefined) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    try {
      do {
        again.current = false;
        setPhase('syncing');
        try {
          const result = await pushOutbox(database, backend, userId);
          const now = new Date();
          setRejected(result.rejected);
          setFailure(null);
          setLastSyncedAt(now);
          try {
            Storage.setItemSync(lastSyncKey(userId), String(now.getTime()));
          } catch {
            // The time is a courtesy; failing to keep it loses nothing.
          }
          setPhase('idle');
        } catch (error) {
          // Offline and signed out are states the pill names. Anything else is
          // not the student's connection, so the pill must not blame it: the
          // rows stay waiting, the pill says how many, and Settings says why.
          if (error instanceof OfflineError) setPhase('offline');
          else if (error instanceof SignedOutError) setPhase('signedOut');
          else {
            setPhase('idle');
            setFailure(error instanceof Error ? error.message : String(error));
          }
          again.current = false;
        }
        recount();
      } while (again.current);
    } finally {
      running.current = false;
    }
  }, [backend, database, recount, userId]);

  // Opening the app, and every screen change after it.
  useEffect(() => {
    void sync();
  }, [pathname, sync]);

  // Coming back to the foreground.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void sync();
    });
    return () => subscription.remove();
  }, [sync]);

  const value = useMemo<SyncState>(
    () => ({
      phase,
      lastSyncedAt,
      counts,
      rejected,
      failure,
      syncNow: () => void sync(),
      keepPhoneVersions: () => {
        if (userId === undefined) return;
        database.transaction((tx) => keepPhoneVersions(tx, userId));
        setRejected([]);
        void sync();
      },
    }),
    [counts, database, failure, lastSyncedAt, phase, rejected, sync, userId]
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncState {
  const sync = useContext(SyncContext);
  if (sync === null) throw new Error('useSync must be used inside a SyncProvider');
  return sync;
}
