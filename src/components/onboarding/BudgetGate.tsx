/**
 * Onboarding or the app, decided by whether there is a month to show.
 *
 * The test is "does this student have an allowance covering today", asked of
 * the local database through the same read Home uses. Not `onboarded_at`:
 * that says a student once finished onboarding, and a student who finished it
 * on a phone they no longer have, or who cleared their local data, needs to do
 * it again. What the app cannot render is a period that is not there, so that
 * is what it asks about.
 *
 * # A month on the server first
 *
 * "No month on this phone" does not mean a new student: the account may have
 * months on the server, from another phone or from before *Clear this phone*.
 * So where this gate would start onboarding it renders `ServerCopyGate`, which
 * asks the server first and offers those months back — skipping onboarding —
 * and runs onboarding only if the student declines or there is nothing there.
 *
 * A conditional render rather than a route, for the reason `RootNavigator`
 * gives for the login screen: there is no frame in which someone sees app
 * chrome they are not ready for, and nothing to unwind afterwards. It also
 * means onboarding cannot be deep-linked into, which it should not be — step 4
 * of a flow whose first three steps never ran is not a screen.
 *
 * # Why this does not use `usePeriod`
 *
 * That hook re-reads on focus, through `useFocusEffect`, which needs a
 * navigation context — and this component sits *outside* the stack, which is
 * the whole point of it. Calling it here would throw on the first render.
 *
 * It does not need the hook either. The driver is synchronous, so the read is
 * a plain expression, and only these can change its answer: onboarding
 * finishing or an account being restored, which call `reload` themselves;
 * Profile clearing the data and Settings bringing the server's copy back,
 * which do too; and the calendar.
 *
 * # The calendar: closing a period
 *
 * The first thing the read does is `closeElapsedPeriod`. On the first Friday
 * the student's allowance stops covering today, and without the close this
 * gate would see no month and start onboarding over a student who already has
 * one — which fails on their existing `app_user` row. So the close runs here,
 * before the question is asked, and the answer is the month it just opened.
 *
 * "When the app opens" includes coming back to it. A phone left with the app
 * in the background over payday resumes on last month's screens, so returning
 * to the foreground on a different day asks again.
 *
 * What the close did is offered to Home through `usePeriodCloseNotice`, which
 * pushes the summary once. The summary itself reads from the stored rollover
 * rows, so it is still reachable from Profile after that.
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AppState, View } from 'react-native';

import { isoDate } from '@/db/conversions';
import { useDatabase } from '@/db/DatabaseProvider';
import { closeElapsedPeriod, type ClosedPeriod } from '@/db/periodClose';
import { currentAllowanceFor, type CurrentAllowance } from '@/db/pockets';
import { useAuth } from '@/lib/auth';
import { NothingState, useTheme } from '@/theme';
import { ServerCopyGate } from './ServerCopyGate';

export interface BudgetGateProps {
  children: ReactNode;
  /** Shown for the frame the read takes. The same ground the app already draws. */
  fallback?: ReactNode;
}

type Read =
  | {
      status: 'ready';
      allowance: CurrentAllowance | null;
      /** The close this read ran, or null — which it is on every read but one a month. */
      closed: ClosedPeriod | null;
      /** The day the read was made, so a return from the background can tell if it is stale. */
      readOn: string;
    }
  | { status: 'error'; error: Error };

const ReloadContext = createContext<(() => void) | null>(null);

/** A close this launch has made and not yet shown, and the way to say it has been. */
export interface PeriodCloseNotice {
  readonly justClosed: ClosedPeriod | null;
  readonly acknowledge: () => void;
}

const CloseNoticeContext = createContext<PeriodCloseNotice | null>(null);

/**
 * The close the gate ran on this open, until something has shown it.
 *
 * Home reads this and pushes the summary; `acknowledge` is how it says it has,
 * so a second visit to Home does not push it again.
 */
export function usePeriodCloseNotice(): PeriodCloseNotice {
  const notice = useContext(CloseNoticeContext);
  if (notice === null) {
    throw new Error('usePeriodCloseNotice must be used inside a BudgetGate');
  }
  return notice;
}

/**
 * Asks the gate to look again.
 *
 * A screen under the gate that deletes the student's data has just made the
 * gate's answer wrong, and nothing else would notice: the read runs when this
 * component renders, and Profile clearing the database does not re-render it.
 * Calling this is what sends the student back to onboarding rather than
 * leaving them on a Home whose rows have been deleted underneath it.
 */
export function useBudgetReload(): () => void {
  const reload = useContext(ReloadContext);
  if (reload === null) {
    throw new Error('useBudgetReload must be used inside a BudgetGate');
  }
  return reload;
}

export function BudgetGate({ children, fallback = null }: BudgetGateProps) {
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;

  // Bumped by `reload`, which is what re-runs the read below.
  const [attempt, setAttempt] = useState(0);
  // Stable, because it goes into a context: an identity that changed every
  // render would re-render every consumer of it on every render of this one.
  const reload = useMemo(() => () => setAttempt((count) => count + 1), []);

  // Which close Home has already pushed, so a second visit does not push it again.
  const [shownCloseId, setShownCloseId] = useState<string | null>(null);

  const state = useMemo<Read>(() => {
    const now = new Date();
    // Signed out mid-read. There is nobody to have an allowance, and starting
    // onboarding for nobody would write a budget against no account.
    if (userId === undefined) {
      return { status: 'ready', allowance: null, closed: null, readOn: isoDate(now) };
    }
    try {
      // A write inside a read, deliberately: the question below has no right
      // answer until the close has run. Idempotent, so a re-read costs one
      // query that finds nothing to do.
      const closed = closeElapsedPeriod(database, { userId, asOf: now });
      return {
        status: 'ready',
        allowance: currentAllowanceFor(database, userId, now),
        closed,
        readOn: isoDate(now),
      };
    } catch (error) {
      return {
        status: 'error',
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
    // `attempt` is the retry, and is deliberately the only other dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [database, userId, attempt]);

  // Back from the background on a different day: the period may have ended
  // while the app sat there, so ask again. Same day, nothing can have changed.
  const readOn = state.status === 'ready' ? state.readOn : null;
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active' && readOn !== isoDate(new Date())) reload();
    });
    return () => subscription.remove();
  }, [readOn, reload]);

  const closed = state.status === 'ready' ? state.closed : null;
  const notice = useMemo<PeriodCloseNotice>(
    () => ({
      justClosed: closed !== null && closed.closedAllowanceId !== shownCloseId ? closed : null,
      acknowledge: () => setShownCloseId(closed?.closedAllowanceId ?? null),
    }),
    [closed, shownCloseId]
  );

  // A read that threw is not an empty month, and must not start onboarding: a
  // student whose database is unreadable would be walked through setting up a
  // budget that then failed to save. §7.10's error card, with a retry.
  if (state.status === 'error') return <ReadFailure error={state.error} onRetry={reload} />;

  if (userId === undefined) return <>{fallback}</>;

  if (state.allowance === null) {
    return (
      <ServerCopyGate
        // Keyed, so a second student signing in on this phone is asked afresh.
        key={userId}
        userId={userId}
        // The part of the email before the @, as a first guess at a name the
        // student then corrects. Better than an empty field, and never shown
        // anywhere without their having seen it on step 1.
        suggestedName={suggestedNameFrom(session?.user.email)}
        onDone={reload}
      />
    );
  }

  return (
    <ReloadContext.Provider value={reload}>
      <CloseNoticeContext.Provider value={notice}>{children}</CloseNoticeContext.Provider>
    </ReloadContext.Provider>
  );
}

/** `s221045678@dut4life.ac.za` → `s221045678`, and an empty string for none. */
function suggestedNameFrom(email: string | undefined): string {
  if (email === undefined) return '';
  return email.split('@')[0] ?? '';
}

function ReadFailure({ error, onRetry }: { error: Error; onRetry: () => void }) {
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
        title="Your pockets could not be read"
        message={`The app could not read this month from its storage, so it does not know what to show you. Your money and your spending are still on this phone. ${error.message}`}
        action={{ label: 'Try again', onPress: onRetry }}
      />
    </View>
  );
}
