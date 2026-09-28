/**
 * The PIN lock: on every cold start, before the tabs.
 *
 * The PIN has been collected since onboarding was built and checked by
 * nothing, so a handset left unlocked on a desk opened straight onto a
 * student's money. This is what checks it. It asks once per launch —
 * `lib/appLock.ts` says why that lifetime, and which other proofs count — and
 * never when the app merely comes back from the background.
 *
 * Inside `BudgetGate`, because there is nothing to lock before there is a
 * student: onboarding is where the PIN is chosen. A conditional render rather
 * than a route, for the reason the gate gives — no frame of app chrome is
 * drawn behind it, and there is no route to deep-link past it.
 *
 * §7.17 throughout: four dots, a bare keypad, and a wrong PIN shakes and
 * clears with no red and no copy.
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDatabase } from '@/db/DatabaseProvider';
import { studentFor, type Student } from '@/db/student';
import { markUnlocked, unlockedThisLaunch, type UnlockedBy } from '@/lib/appLock';
import { useAuth } from '@/lib/auth';
import { biometricAvailable, confirmWithBiometric } from '@/lib/biometrics';
import { checkPin, hashPin, needsRehash } from '@/lib/pin';
import { pinWarning, wrongPinsSoFar } from '@/lib/pinAttempts';
import { updatePinHash } from '@/db/student';
import { markFirstScreen } from '@/lib/startupTiming';
import {
  Button,
  PIN_LENGTH,
  PinDots,
  PinKeypad,
  ScreenShell,
  Text,
  useTheme,
} from '@/theme';

export function AppLock({ children }: { children: ReactNode }) {
  const database = useDatabase();
  const { session } = useAuth();
  const userId = session?.user.id;
  const [open, setOpen] = useState(() => unlockedThisLaunch() !== null);

  const student = useMemo(
    () => (userId === undefined ? null : studentFor(database, userId)),
    [database, userId]
  );

  // No student row means no PIN to ask for. The gate above has already sent
  // anyone without a month to onboarding, so this is not a way round the lock.
  if (open || student === null) return <>{children}</>;

  return (
    <LockScreen
      student={student}
      onUnlock={(by) => {
        markUnlocked(by);
        setOpen(true);
      }}
    />
  );
}

function LockScreen({
  student,
  onUnlock,
}: {
  student: Student;
  onUnlock: (by: UnlockedBy) => void;
}) {
  const theme = useTheme();
  const database = useDatabase();
  const { signOut } = useAuth();
  const [entry, setEntry] = useState('');
  const [checking, setChecking] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [sensor, setSensor] = useState(false);
  const [wrong, setWrong] = useState(wrongPinsSoFar);

  // The lock is a cold start's first usable screen when there is a PIN to ask
  // for — and the time it takes the student to type it is theirs, not ours.
  useEffect(() => markFirstScreen('lock'), []);

  // Offered only where the student turned it on and this phone can still do
  // it — a fingerprint removed from the phone since is a switch that lies.
  useEffect(() => {
    if (!student.biometricEnabled) return;
    let active = true;
    void biometricAvailable().then(async (available) => {
      if (!active) return;
      setSensor(available);
      // Asked straight away, once: the student chose this so as not to type.
      if (available && (await confirmWithBiometric('Open Deep Pockets')) && active) {
        onUnlock('biometric');
      }
    });
    return () => {
      active = false;
    };
    // Once per lock screen, not on every change of the callback's identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student.biometricEnabled]);

  const digit = (value: string) => {
    if (checking) return;
    const next = `${entry}${value}`;
    setEntry(next);
    if (next.length < PIN_LENGTH) return;

    setChecking(true);
    void checkPin(next, student.pinHash).then(async (answer) => {
      if (answer === 'right') {
        // NFR4: a PIN stored the old way, or at a lower cost, is replaced now
        // that the right one is in hand. Nothing is lost if it fails.
        if (needsRehash(student.pinHash)) {
          try {
            updatePinHash(database, { userId: student.userId, pinHash: await hashPin(next) });
          } catch {
            // The old hash still opens the app.
          }
        }
        onUnlock('pin');
        return;
      }
      if (answer === 'tooMany') {
        await signOut();
        return;
      }
      setChecking(false);
      setEntry('');
      setWrong(wrongPinsSoFar());
      setShakeKey((key) => key + 1);
    });
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenShell title="Deep Pockets">
        <Text variant="meta" color={theme.color.inkMute}>
          {`Enter your PIN, ${student.displayName}.`}
        </Text>

        <View style={{ alignItems: 'center', paddingVertical: theme.spacing.space4 }}>
          <PinDots filled={entry.length} shakeKey={shakeKey} />
        </View>
        {pinWarning(wrong) !== null ? (
          <Text variant="meta" color={theme.color.subLine}>
            {pinWarning(wrong)}
          </Text>
        ) : null}

        <PinKeypad
          onDigit={digit}
          onDelete={() => {
            if (!checking) setEntry((current) => current.slice(0, -1));
          }}
        />

        <View style={{ rowGap: theme.spacing.space2 }}>
          {sensor ? (
            <Button
              tier="secondary"
              label="Use fingerprint or face"
              onPress={() =>
                void confirmWithBiometric('Open Deep Pockets').then((ok) => {
                  if (ok) onUnlock('biometric');
                })
              }
            />
          ) : null}
          {/*
            The way back from a forgotten PIN: the password proves more than the
            PIN does, and after it Profile sets a new PIN without the old one.
            Nothing on the phone is deleted by signing out.
          */}
          <Button tier="quiet" label="Forgot your PIN? Sign out" onPress={() => void signOut()} />
        </View>
      </ScreenShell>
    </SafeAreaView>
  );
}
