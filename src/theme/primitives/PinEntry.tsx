import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { useErrorShake } from '../motion/useErrorShake';
import { useTheme } from '../ThemeProvider';
import { Icon } from './Icon';
import { Press } from './Press';
import { Text } from './Text';

/** §7.17 — "The primary stays disabled until four digits are in." */
export const PIN_LENGTH = 4;

export interface PinDotsProps {
  filled: number;
  /** Change to shake the row (wrong PIN). No red, no copy. */
  shakeKey?: number;
  /** Fires once the shake has run, so the caller can clear the dots. */
  onShakeEnd?: () => void;
}

export function PinDots({ filled, shakeKey, onShakeEnd }: PinDotsProps) {
  const theme = useTheme();
  const { trigger, shakeStyle } = useErrorShake();
  const lastKey = useRef(shakeKey);
  const shakeEnded = useRef(onShakeEnd);

  useEffect(() => {
    shakeEnded.current = onShakeEnd;
  });

  useEffect(() => {
    if (shakeKey === undefined || shakeKey === lastKey.current) return;
    lastKey.current = shakeKey;
    trigger();
    const timer = setTimeout(() => shakeEnded.current?.(), theme.motion.duration.quick);
    return () => clearTimeout(timer);
  }, [shakeKey, trigger, theme.motion.duration.quick]);

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${filled} of ${PIN_LENGTH} digits entered`}
      style={[{ flexDirection: 'row', alignSelf: 'center', columnGap: theme.spacing.space3 }, shakeStyle]}
    >
      {Array.from({ length: PIN_LENGTH }, (_, i) => (
        <View
          key={i}
          style={{
            width: theme.size.dot,
            height: theme.size.dot,
            borderRadius: theme.radius.pill,
            backgroundColor: i < filled ? theme.color.ink : theme.color.track,
          }}
        />
      ))}
    </Animated.View>
  );
}

const KEY_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  [null, '0', 'delete'],
] as const;

export interface PinKeypadProps {
  onDigit?: (digit: string) => void;
  onDelete?: () => void;
  /** Renders one key pressed without a touch — for the kitchen sink. */
  forcePressedKey?: string;
}

/**
 * 3 × 4 bare `chrome` 56 keys on paper, gap `space-2` — 248px tall. No key
 * borders; the pressed state (sunken at `radius-chip`) does the work.
 */
export function PinKeypad({ onDigit, onDelete, forcePressedKey }: PinKeypadProps) {
  const theme = useTheme();

  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      {KEY_ROWS.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', columnGap: theme.spacing.space2 }}>
          {row.map((key) => {
            if (key === null) return <View key="blank" style={{ flex: 1 }} />;
            const isDelete = key === 'delete';
            return (
              <Press
                key={key}
                accessibilityRole="button"
                accessibilityLabel={isDelete ? 'Delete' : key}
                onPress={() => (isDelete ? onDelete?.() : onDigit?.(key))}
                style={{ flex: 1, height: theme.size.chrome }}
              >
                {({ pressed }) => (
                  <View
                    style={{
                      flex: 1,
                      borderRadius: theme.radius.chip,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: pressed || forcePressedKey === key ? theme.color.recessed : undefined,
                    }}
                  >
                    {isDelete ? (
                      <Icon name="delete" size="lg" color={theme.color.ink} />
                    ) : (
                      <Text variant="heading" numeric>
                        {key}
                      </Text>
                    )}
                  </View>
                )}
              </Press>
            );
          })}
        </View>
      ))}
    </View>
  );
}
