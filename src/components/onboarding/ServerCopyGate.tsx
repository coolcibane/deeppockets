/**
 * Before onboarding: does this account already have months on the server?
 *
 * Rendered by `BudgetGate` wherever it would have started onboarding — a
 * phone with no month covering today. A student who has used Deep Pockets
 * before (on another phone, or on this one before *Clear this phone*) would
 * otherwise set up seven pockets and then be offered the server's months in
 * place of them, and would think the app had lost their work. So the server
 * is asked here, first (§7.26):
 *
 * - **It has months** → *Welcome back*: bring them back and skip onboarding.
 *   The one thing left is a PIN for this phone, which is never on the server,
 *   so the student chooses one on onboarding's own PIN step, and then Home.
 * - **It has none** → onboarding, as before.
 * - **It cannot be reached** → said so, with *Try again*. The app cannot tell
 *   a new account from a returning one without the server, and guessing
 *   "new" is how the lost-work case happens.
 *
 * *Set up from scratch* is on every one of those screens. Declining changes
 * nothing on the server; once the student has set up, the first sync still
 * finds the server's months and Settings offers them back (`sync/pull.ts`).
 *
 * The copy is fetched when the student says yes and written only once the
 * PIN is chosen, in one transaction, so a failure at either point leaves the
 * phone exactly as it was.
 */

import { useEffect, useMemo, useState } from 'react';

import { useDatabase } from '@/db/DatabaseProvider';
import type { ServerCopy } from '@/db/syncOutbox';
import { markUnlocked } from '@/lib/appLock';
import { hashPin } from '@/lib/pin';
import { markFirstScreen } from '@/lib/startupTiming';
import { supabase } from '@/lib/supabase';
import {
  fetchServerCopy,
  monthsToRestore,
  restoreServerCopy,
  type ServerOnlyPeriod,
} from '@/sync/pull';
import { OfflineError, SignedOutError } from '@/sync/push';
import { supabaseBackend } from '@/sync/supabaseBackend';
import { monthsIn } from '@/sync/syncWords';
import { Button, InlineAlert, Text, useTheme } from '@/theme';
import { OnboardingFlow } from './OnboardingFlow';
import { OnboardingShell } from './OnboardingShell';
import { PinStep } from './PinStep';

type Stage =
  | { readonly kind: 'checking' }
  | { readonly kind: 'unreachable' }
  | { readonly kind: 'offer'; readonly months: readonly ServerOnlyPeriod[] }
  | { readonly kind: 'pin'; readonly months: readonly ServerOnlyPeriod[]; readonly copy: ServerCopy }
  | { readonly kind: 'onboarding' };

export interface ServerCopyGateProps {
  userId: string;
  /** Passed on to onboarding, for its name field. */
  suggestedName: string;
  /** Re-reads the period — after a restore or onboarding, that is what takes the student to Home. */
  onDone: () => void;
}

/** Why a read failed, in words the student can act on. */
function reasonFor(error: unknown): string {
  if (error instanceof OfflineError) return 'The server could not be reached.';
  if (error instanceof SignedOutError) return 'This phone is no longer signed in.';
  return error instanceof Error ? error.message : String(error);
}

export function ServerCopyGate({ userId, suggestedName, onDone }: ServerCopyGateProps) {
  const theme = useTheme();
  const database = useDatabase();
  const backend = useMemo(() => supabaseBackend(supabase), []);

  const [stage, setStage] = useState<Stage>({ kind: 'checking' });
  const [attempt, setAttempt] = useState(0);
  const [fetching, setFetching] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [biometric, setBiometric] = useState(false);
  const [writing, setWriting] = useState(false);

  // The question, on arrival and on each *Try again*.
  useEffect(() => {
    let active = true;
    monthsToRestore(database, backend, userId)
      .then((months) => {
        if (active) setStage(months.length > 0 ? { kind: 'offer', months } : { kind: 'onboarding' });
      })
      .catch(() => {
        if (active) setStage({ kind: 'unreachable' });
      });
    return () => {
      active = false;
    };
  }, [attempt, backend, database, userId]);

  // Onboarding marks its own first screen; these are the ones before it.
  useEffect(() => {
    if (stage.kind === 'offer' || stage.kind === 'unreachable') markFirstScreen('restore');
  }, [stage.kind]);

  const fromScratch = () => {
    setFailure(null);
    setStage({ kind: 'onboarding' });
  };

  const bringBack = async (months: readonly ServerOnlyPeriod[]) => {
    // The loading button still takes a tap.
    if (fetching) return;
    setFetching(true);
    setFailure(null);
    try {
      setStage({ kind: 'pin', months, copy: await fetchServerCopy(backend, userId) });
    } catch (error) {
      setFailure(`${reasonFor(error)} Nothing has changed on this phone.`);
    } finally {
      setFetching(false);
    }
  };

  const finish = async (pin: string, copy: ServerCopy) => {
    setWriting(true);
    setFailure(null);
    try {
      // NFR4, as onboarding: the data layer only ever sees the hash.
      const pinHash = await hashPin(pin);
      restoreServerCopy(database, userId, copy, { pinHash, biometricEnabled: biometric });
      // They chose the PIN a moment ago, as at the end of onboarding.
      markUnlocked('onboarding');
      onDone();
    } catch (error) {
      // One transaction: nothing was written, and the student can try again.
      setWriting(false);
      setFailure(error instanceof Error ? error.message : String(error));
    }
  };

  const scratch = (label: string, note: string | null) => (
    <>
      <Button tier="quiet" label={label} onPress={fromScratch} />
      {note !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          {note}
        </Text>
      ) : null}
    </>
  );

  switch (stage.kind) {
    case 'checking':
      return (
        <OnboardingShell
          title="Welcome"
          completed={null}
          intro="Looking for this account on the server…"
        >
          {scratch('Set up from scratch', null)}
        </OnboardingShell>
      );

    case 'unreachable':
      return (
        <OnboardingShell
          title="Welcome"
          completed={null}
          intro="The server could not be reached, so the app cannot tell whether this account already has months on it."
          action={{
            label: 'Try again',
            onPress: () => {
              setStage({ kind: 'checking' });
              setAttempt((count) => count + 1);
            },
          }}
        >
          <Text variant="meta" color={theme.color.subLine}>
            If you have used Deep Pockets before, connect and try again, and your months can come
            straight back to this phone.
          </Text>
          {scratch(
            'Set up from scratch',
            'Setting up works without signal. If the server does have months, Settings will offer them later, in place of what you set up.'
          )}
        </OnboardingShell>
      );

    case 'offer': {
      const { months } = stage;
      const them = months.length === 1 ? 'it' : 'them';
      return (
        <OnboardingShell
          title="Welcome back"
          completed={null}
          intro={`This account already has ${monthsIn(months)} on the server: its pockets, spending, goals and lists. Bring ${them} back to this phone and skip setting up — all that is left is a PIN for this phone, which the server never has.`}
          action={{
            label: `Bring ${them} back`,
            loadingLabel: fetching ? `Bringing ${them} back…` : undefined,
            onPress: () => void bringBack(months),
          }}
        >
          {failure !== null ? (
            <InlineAlert
              flavour="critical"
              title="Your months could not be brought back"
              message={failure}
            />
          ) : null}
          {scratch(
            'Set up from scratch instead',
            'Your months stay on the server either way. Once you have set up, Settings can still bring them back, in place of what you set up.'
          )}
        </OnboardingShell>
      );
    }

    case 'pin': {
      const { months, copy } = stage;
      return (
        <PinStep
          completed={null}
          onBack={() => {
            if (writing) return;
            setFailure(null);
            setStage({ kind: 'offer', months });
          }}
          biometric={biometric}
          onBiometricChange={setBiometric}
          writing={writing}
          failure={failure}
          onFinish={(pin) => void finish(pin, copy)}
        />
      );
    }

    case 'onboarding':
      return <OnboardingFlow userId={userId} suggestedName={suggestedName} onComplete={onDone} />;
  }
}
