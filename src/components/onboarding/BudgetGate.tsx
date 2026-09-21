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
 * a plain expression, and the only thing that can change its answer is
 * onboarding finishing — which calls `reload` itself. There is no other writer
 * of an allowance and no screen above this one to come back from.
 */

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { useDatabase } from '@/db/DatabaseProvider';
import { currentAllowanceFor, type CurrentAllowance } from '@/db/pockets';
import { useAuth } from '@/lib/auth';
import { NothingState, useTheme } from '@/theme';
import { OnboardingFlow } from './OnboardingFlow';

export interface BudgetGateProps {
  children: ReactNode;
  /** Shown for the frame the read takes. The same ground the app already draws. */
  fallback?: ReactNode;
}

type Read =
  | { status: 'ready'; allowance: CurrentAllowance | null }
  | { status: 'error'; error: Error };

const ReloadContext = createContext<(() => void) | null>(null);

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

  const state = useMemo<Read>(() => {
    // Signed out mid-read. There is nobody to have an allowance, and starting
    // onboarding for nobody would write a budget against no account.
    if (userId === undefined) return { status: 'ready', allowance: null };
    try {
      return {
        status: 'ready',
        allowance: currentAllowanceFor(database, userId, new Date()),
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

  // A read that threw is not an empty month, and must not start onboarding: a
  // student whose database is unreadable would be walked through setting up a
  // budget that then failed to save. §7.10's error card, with a retry.
  if (state.status === 'error') return <ReadFailure error={state.error} onRetry={reload} />;

  if (userId === undefined) return <>{fallback}</>;

  if (state.allowance === null) {
    return (
      <OnboardingFlow
        userId={userId}
        // The part of the email before the @, as a first guess at a name the
        // student then corrects. Better than an empty field, and never shown
        // anywhere without their having seen it on step 1.
        suggestedName={suggestedNameFrom(session?.user.email)}
        onComplete={reload}
      />
    );
  }

  return <ReloadContext.Provider value={reload}>{children}</ReloadContext.Provider>;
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
