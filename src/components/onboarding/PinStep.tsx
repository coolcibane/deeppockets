/**
 * Step 5 — the PIN, and the biometric opt-in.
 *
 * Entered, then confirmed. A four-digit PIN typed once and stored is a PIN
 * nobody can check against the one in the student's head, and §7.17 has the
 * dots shake without copy or red for exactly this — a mismatch clears and
 * starts the confirmation again rather than announcing a failure.
 *
 * The PIN is hashed before it leaves this screen (`lib/pin.ts`, NFR4) and the
 * data layer only ever sees the hash.
 *
 * # The biometric switch
 *
 * Drawn only where the handset has a sensor with something enrolled on it —
 * `expo-local-authentication` answers both — because a switch offering
 * something the phone cannot do is worse than no switch. Turning it on records
 * the preference in `app_user.biometric_enabled`, which is local-only: which
 * sensor a handset offers is a property of that handset and is meaningless on
 * the next one.
 *
 * It does not prompt. There is nothing to authorise yet: the app is opened by
 * the Supabase session, and the PIN lock screen that will consume both of
 * these is not built. The choice is recorded now because this is the one
 * moment the student is being asked about unlocking; the prompt belongs with
 * the screen that does the unlocking.
 */

import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import {
  InlineAlert,
  PIN_LENGTH,
  PinDots,
  PinKeypad,
  Switch,
  Text,
  useTheme,
} from '@/theme';
import { OnboardingShell } from './OnboardingShell';

export interface PinStepProps {
  /** Null when restoring an account (§7.26), which is not one of the five steps. */
  completed: number | null;
  onBack?: () => void;
  biometric: boolean;
  onBiometricChange: (enabled: boolean) => void;
  writing: boolean;
  failure: string | null;
  onFinish: (pin: string) => void;
}

export function PinStep({
  completed,
  onBack,
  biometric,
  onBiometricChange,
  writing,
  failure,
  onFinish,
}: PinStepProps) {
  const theme = useTheme();

  const [first, setFirst] = useState('');
  const [entry, setEntry] = useState('');
  const [shakeKey, setShakeKey] = useState(0);

  const confirming = first.length === PIN_LENGTH;
  const [sensor, setSensor] = useState(false);

  useEffect(() => {
    let active = true;
    // Both questions, because hardware with nothing enrolled cannot
    // authenticate anyone.
    Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ])
      .then(([hasHardware, isEnrolled]) => {
        if (active) setSensor(hasHardware && isEnrolled);
      })
      // A handset that will not answer is a handset without a usable sensor.
      .catch(() => {
        if (active) setSensor(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const digit = (value: string) => {
    if (writing) return;
    const next = `${entry}${value}`;
    if (next.length < PIN_LENGTH) {
      setEntry(next);
      return;
    }

    setEntry('');
    if (!confirming) {
      setFirst(next);
      return;
    }
    if (next === first) {
      onFinish(next);
      return;
    }
    // §7.17: the dots shake. No red and no copy — a mismatch is a slip, not an
    // error worth a message. Both passes clear, so the student sets it again
    // rather than confirming a PIN they may have mistyped first.
    setFirst('');
    setShakeKey((key) => key + 1);
  };

  const remove = () => {
    if (writing) return;
    // Delete on an empty confirmation goes back to choosing, rather than doing
    // nothing. Without it, a student who changed their mind mid-confirm has no
    // way back to the first pass except typing four digits they know are
    // wrong — the back arrow leaves the step entirely.
    if (entry.length === 0 && confirming) {
      setFirst('');
      return;
    }
    setEntry((current) => current.slice(0, -1));
  };

  return (
    <OnboardingShell
      title={confirming ? 'Confirm your PIN' : 'Choose a PIN'}
      completed={completed}
      onBack={onBack}
      intro={
        confirming
          ? 'Once more, so we know it is the one you meant.'
          : 'Four digits, to open the app on this phone. It is stored on the phone only, and never as the digits themselves.'
      }
      // No forward action: the fourth digit of a matching confirmation is the
      // submit, so a button would have nothing left to do. §7.17 keeps the
      // primary disabled until four digits are in, and a primary that can
      // never be enabled is worse than none.
      actionNote={
        writing ? (
          <Text variant="meta" color={theme.color.subLine}>
            Setting up your pockets…
          </Text>
        ) : null
      }
    >
      {failure !== null ? (
        <InlineAlert
          flavour="critical"
          title="Your pockets could not be saved"
          message={`${failure} Nothing was written, so you can try again.`}
        />
      ) : null}

      <View style={{ alignItems: 'center', paddingVertical: theme.spacing.space4 }}>
        <PinDots filled={entry.length} shakeKey={shakeKey} />
      </View>

      <PinKeypad onDigit={digit} onDelete={remove} />

      {sensor ? (
        <Switch
          value={biometric}
          onValueChange={onBiometricChange}
          label="Use your fingerprint or face instead"
          subLine="You will still need the PIN sometimes. This setting stays on this phone."
        />
      ) : (
        <Text variant="meta" color={theme.color.subLine}>
          This phone has no fingerprint or face unlock set up, so the PIN is how
          you will open the app.
        </Text>
      )}
    </OnboardingShell>
  );
}
