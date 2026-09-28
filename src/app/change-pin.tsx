/**
 * Changing the PIN.
 *
 * The current PIN, then the new one twice — or just the new one twice when
 * this launch was unlocked with the password, which is the way back for a
 * student who forgot their PIN (`lib/appLock.ts`). The steps themselves are
 * `components/lock/pinChange.ts`, where they are tested; this screen hashes
 * (NFR4 — only the hash is ever stored) and writes.
 *
 * §7.17 throughout: four dots, a bare keypad, and every refusal is the dots
 * shaking and clearing, with no red and no copy.
 */

import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  currentChecked,
  deletePinDigit,
  startPinChange,
  typePinDigit,
} from '@/components/lock/pinChange';
import { useDatabase } from '@/db/DatabaseProvider';
import { studentFor, updatePinHash } from '@/db/student';
import { unlockedThisLaunch } from '@/lib/appLock';
import { useAuth } from '@/lib/auth';
import { useGoBack } from '@/lib/navigation';
import { checkPin, hashPin } from '@/lib/pin';
import { pinWarning, wrongPinsSoFar } from '@/lib/pinAttempts';
import { Button, PinDots, PinKeypad, ScreenShell, Text, useTheme } from '@/theme';

const PROMPT = {
  current: 'Your current PIN first.',
  new: 'Now the new one — four digits.',
  confirm: 'Once more, so we know it is the one you meant.',
  done: 'Your PIN is changed. Use it the next time the app opens.',
} as const;

export default function ChangePinScreen() {
  const theme = useTheme();
  const database = useDatabase();
  const { session, signOut } = useAuth();
  const goBack = useGoBack('/profile');
  const userId = session?.user.id;

  const student = useMemo(
    () => (userId === undefined ? null : studentFor(database, userId)),
    [database, userId]
  );
  const [state, setState] = useState(() =>
    startPinChange({ needsCurrent: unlockedThisLaunch() !== 'password' })
  );
  const [failure, setFailure] = useState<string | null>(null);
  const [wrong, setWrong] = useState(wrongPinsSoFar);

  const digit = (value: string) => {
    const { state: next, checkCurrent } = typePinDigit(state, value);
    setState(next);

    if (checkCurrent !== null && student !== null) {
      void checkPin(checkCurrent, student.pinHash).then((answer) => {
        // NFR4: the fifth wrong PIN in a row signs out, here as on the lock.
        if (answer === 'tooMany') {
          void signOut();
          return;
        }
        setWrong(wrongPinsSoFar());
        setState((current) => currentChecked(current, answer === 'right'));
      });
      return;
    }

    if (next.step === 'done' && next.result !== null && userId !== undefined) {
      void hashPin(next.result)
        .then((pinHash) => updatePinHash(database, { userId, pinHash }))
        .catch((error: unknown) => {
          setFailure(
            `Your PIN was not changed — ${error instanceof Error ? error.message : String(error)}`
          );
          setState(startPinChange({ needsCurrent: false }));
        });
    }
  };

  const title = state.step === 'done' ? 'PIN changed' : 'Change PIN';

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title={title} onBack={goBack}>
        <Text variant="meta" color={theme.color.inkMute}>
          {failure ?? PROMPT[state.step]}
        </Text>

        {state.step === 'done' ? (
          <Button label="Done" size="lg" onPress={goBack} />
        ) : (
          <>
            <View style={{ alignItems: 'center', paddingVertical: theme.spacing.space4 }}>
              <PinDots filled={state.entry.length} shakeKey={state.shakeKey} />
            </View>
            {state.step === 'current' && pinWarning(wrong) !== null ? (
              <Text variant="meta" color={theme.color.subLine}>
                {pinWarning(wrong)}
              </Text>
            ) : null}
            <PinKeypad onDigit={digit} onDelete={() => setState((s) => deletePinDigit(s))} />
          </>
        )}
      </ScreenShell>
    </SafeAreaView>
  );
}
