/**
 * The dots and the keypad, in the lower part of the screen (§7.17, decided
 * 2026-09-28): where a thumb already is when the phone is held in one hand,
 * rather than under the header where it has to reach. The prompt, and any
 * alert about what the PIN is for, stay at the top of the screen; this block
 * takes `marginTop: 'auto'` inside a shell drawn with `fill`, so it rests at
 * the bottom and the space opens up above it. On a phone too short for both,
 * the screen scrolls as any other does.
 *
 * `note` is a line between the dots and the keypad (the wrong-PIN warning);
 * `children` go under the keypad (the lock's fingerprint and sign-out, the
 * onboarding step's biometric switch, Delete account's way out).
 */

import type { ReactNode } from 'react';
import { View } from 'react-native';

import { PinDots, PinKeypad, Text, useTheme } from '@/theme';

export function PinArea({
  filled,
  shakeKey,
  onDigit,
  onDelete,
  note = null,
  children,
}: {
  filled: number;
  shakeKey: number;
  onDigit: (digit: string) => void;
  onDelete: () => void;
  note?: string | null;
  children?: ReactNode;
}) {
  const theme = useTheme();
  return (
    <View style={{ marginTop: 'auto', rowGap: theme.spacing.space4 }}>
      <View style={{ alignItems: 'center', paddingVertical: theme.spacing.space4 }}>
        <PinDots filled={filled} shakeKey={shakeKey} />
      </View>
      {note !== null ? (
        <Text variant="meta" color={theme.color.subLine}>
          {note}
        </Text>
      ) : null}
      <PinKeypad onDigit={onDigit} onDelete={onDelete} />
      {children}
    </View>
  );
}
