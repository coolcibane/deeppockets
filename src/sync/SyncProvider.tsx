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
 * # The first sync on a phone
 *
 * Until a sync for this account has completed on this phone — after *Clear
 * this phone*, or on a new phone — each sync asks the server first, and holds
 * the push if the server has months this phone does not. `pull.ts` has why;
 * Settings offers to bring the server's copy back.
 *
 * # Offline changes nothing but the pill
 *
 * The push is never awaited by a screen. A failure to reach the server leaves
 * every row pending and the pill saying "Offline"; every read and write in the
 * app carries on against the local database exactly as before (NFR3).
 */

import * as Network from 'expo-network';
import { usePathname } from 'expo-router';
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

import { useBudgetReload } from '@/components/onboarding/BudgetGate';
import { useDatabase } from '@/db/DatabaseProvider';
import { keepPhoneVersions, outboxCounts, type OutboxCounts } from '@/db/syncOutbox';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { readSyncOnMobileData } from '@/lib/devicePreferences';
import { readLastSync, writeLastSync } from './lastSync';
import { holdForWifi } from './networkPolicy';
import { bringBackServerCopy, syncAccount, type ServerOnlyPeriod } from './pull';
import { OfflineError, SignedOutError, type RejectedRow } from './push';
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
  /**
   * Months the server has for this account and this phone does not, found on
   * the first sync on this phone (`pull.ts`). While there are any, nothing is
   * pushed.
   */
  readonly serverOnly: readonly ServerOnlyPeriod[];
  readonly syncNow: () => void;
  /** The student's answer to a conflict: this phone's version wins. */
  readonly keepPhoneVersions: () => void;
  /** The student's answer to `serverOnly`: the server's copy replaces the phone's. */
  readonly bringBack: () => Promise<void>;
}

const SyncContext = createContext<SyncState | null>(null);

const EMPTY: OutboxCounts = { pending: 0, conflicts: 0, deletions: 0 };

/** What the phone is connected by, as `expo-network` names it, or null when it cannot say. */
async function connectionType(): Promise<string | null> {
  try {
    return (await Network.getNetworkStateAsync()).type ?? null;
  } catch {
    return null;
  }
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const pathname = usePathname();
  const reloadBudget = useBudgetReload();

  const backend = useMemo(() => supabaseBackend(supabase), []);
  const [phase, setPhase] = useState<SyncPhase>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(() =>
    userId === undefined ? null : readLastSync(userId)
  );
  const [counts, setCounts] = useState<OutboxCounts>(EMPTY);
  const [rejected, setRejected] = useState<readonly RejectedRow[]>([]);
  const [failure, setFailure] = useState<string | null>(null);
  const [serverOnly, setServerOnly] = useState<readonly ServerOnlyPeriod[]>([]);

  // The run in flight, sync or bring-back; one at a time.
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);
  // A Sync now that arrived while a push was running: the next round is manual.
  const againManual = useRef(false);

  const recount = useCallback(() => {
    if (userId === undefined) return;
    try {
      setCounts(outboxCounts(database, userId));
    } catch {
      // A count that cannot be read is not worth a failure on screen; the
      // next push reads the outbox itself.
    }
  }, [database, userId]);

  /**
   * One push, or a round of them. `manual` is the student asking — Sync now,
   * keep this phone's, bring back — which is BR-06's override: it goes over
   * mobile data too. Everything else waits for Wi-Fi unless the student set
   * "Also sync on mobile data" (`networkPolicy.ts`).
   */
  const sync = useCallback(async (manual = false) => {
    if (userId === undefined) return;
    if (running.current !== null) {
      again.current = true;
      if (manual) againManual.current = true;
      return;
    }
    let manualThis = manual;
    const run = (async () => {
      do {
        again.current = false;
        const hold = holdForWifi({
          connectionType: await connectionType(),
          manual: manualThis,
          mobileDataAllowed: readSyncOnMobileData(),
        });
        manualThis = againManual.current;
        againManual.current = false;
        if (hold) {
          setPhase('waitingForWifi');
          recount();
          continue;
        }
        setPhase('syncing');
        try {
          const outcome = await syncAccount(database, backend, userId, {
            // Read each time, not from state: it is the kv-store that
            // *Clear this phone* forgets.
            firstOnThisPhone: readLastSync(userId) === null,
          });
          setFailure(null);
          if (outcome.kind === 'held') {
            // Nothing was sent, so nothing is synced; the pill says why.
            setServerOnly(outcome.serverOnly);
          } else {
            const now = new Date();
            setServerOnly([]);
            setRejected(outcome.result.rejected);
            setLastSyncedAt(now);
            writeLastSync(userId, now);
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
    })();
    running.current = run;
    try {
      await run;
    } finally {
      running.current = null;
    }
  }, [backend, database, recount, userId]);

  const bringBack = useCallback(async () => {
    if (userId === undefined) return;
    // After whatever is running: a push half-way through would be reading
    // the rows this is about to replace.
    while (running.current !== null) await running.current;
    const run = (async () => {
      setPhase('syncing');
      try {
        await bringBackServerCopy(database, backend, userId);
        setServerOnly([]);
        setRejected([]);
        setFailure(null);
        setPhase('idle');
        // The gate's answer came from the rows just replaced.
        reloadBudget();
      } catch (error) {
        // Read before written: whatever stopped it, the phone is unchanged.
        if (error instanceof OfflineError) setPhase('offline');
        else if (error instanceof SignedOutError) setPhase('signedOut');
        else {
          setPhase('idle');
          setFailure(error instanceof Error ? error.message : String(error));
        }
      }
      recount();
    })();
    running.current = run;
    try {
      await run;
    } finally {
      running.current = null;
    }
    // The first sync after it: the server now has nothing the phone lacks,
    // so it pushes, completes, and the check is not asked again. The student
    // asked for this, so it goes on mobile data too.
    void sync(true);
  }, [backend, database, recount, reloadBudget, sync, userId]);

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

  // BR-06: Wi-Fi arriving is when a push that waited for it goes.
  useEffect(() => {
    const subscription = Network.addNetworkStateListener((state) => {
      if (state.type === Network.NetworkStateType.WIFI) void sync();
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
      serverOnly,
      syncNow: () => void sync(true),
      keepPhoneVersions: () => {
        if (userId === undefined) return;
        database.transaction((tx) => keepPhoneVersions(tx, userId));
        setRejected([]);
        void sync(true);
      },
      bringBack,
    }),
    [bringBack, counts, database, failure, lastSyncedAt, phase, rejected, serverOnly, sync, userId]
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncState {
  const sync = useContext(SyncContext);
  if (sync === null) throw new Error('useSync must be used inside a SyncProvider');
  return sync;
}
