import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { Icon } from './Icon';
import { Money } from './Money';
import { Text } from './Text';

/** §7.6 `step-money`: R50 per press on money; a count steps by 1. */
export const STEP_MONEY_CENTS = 5000;

export interface StepperProps {
  /** Cents when `kind` is money. */
  value: number;
  onChange?: (next: number) => void;
  kind: 'money' | 'count';
  /** `row`: control-sm 36, legal only inside a row 68. `standalone`: control-md 44. */
  placement?: 'row' | 'standalone';
  disabled?: boolean;
  /** The meta line a disabled stepper owes the student (§7.6). */
  disabledReason?: string;
  forceHeld?: 'minus' | 'plus';
}

/**
 * §7.6. Plus is filled violet; minus is violet-tint — adding is the intended
 * act. The plus never blocks at a ceiling: the owning screen reports the
 * overshoot instead.
 */
export function Stepper({
  value,
  onChange,
  kind,
  placement = 'standalone',
  disabled = false,
  disabledReason,
  forceHeld,
}: StepperProps) {
  const theme = useTheme();
  const { color } = theme;
  const { stepperHoldDelayMs, stepperRepeatMs } = theme.motion.component;
  const step = kind === 'money' ? STEP_MONEY_CENTS : 1;
  const px = placement === 'row' ? theme.size.controlSm : theme.size.controlMd;
  const slop = Math.max(0, (MIN_HIT_TARGET - px) / 2);

  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });
  const timers = useRef<{ delay?: ReturnType<typeof setTimeout>; repeat?: ReturnType<typeof setInterval> }>({});

  const stop = () => {
    clearTimeout(timers.current.delay);
    clearInterval(timers.current.repeat);
    timers.current = {};
  };
  useEffect(() => stop, []);

  // Constant repeat, no acceleration: "money must stay countable while it runs."
  const nudge = (direction: 1 | -1) => {
    const next = Math.max(0, latest.current.value + direction * step);
    if (next === latest.current.value) {
      stop();
      return;
    }
    latest.current.value = next;
    latest.current.onChange?.(next);
  };

  const hold = (direction: 1 | -1) => {
    nudge(direction);
    timers.current.delay = setTimeout(() => {
      timers.current.repeat = setInterval(() => nudge(direction), stepperRepeatMs);
    }, stepperHoldDelayMs);
  };

  const control = (direction: 1 | -1) => {
    const plus = direction === 1;
    const off = disabled || (!plus && value <= 0);
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={plus ? 'Increase' : 'Decrease'}
        accessibilityState={{ disabled: off }}
        disabled={off}
        hitSlop={slop}
        onPressIn={() => hold(direction)}
        onPressOut={stop}
      >
        {({ pressed }) => {
          // Held darkens one step; nothing scales, and the numeral stays ink.
          const held = !off && (pressed || forceHeld === (plus ? 'plus' : 'minus'));
          const ground = off
            ? color.recessed
            : plus
              ? held
                ? color.violetPressed
                : color.violet
              : held
                ? color.violetTintPressed
                : color.violetTint;
          const glyph = off ? color.inkDim : plus ? (held ? color.onVioletPressed : color.onViolet) : color.violet;
          return (
            <View
              style={{
                width: px,
                height: px,
                borderRadius: theme.radius.pill,
                backgroundColor: ground,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name={plus ? 'plus' : 'minus'} size={layout.stepperGlyph} color={glyph} />
            </View>
          );
        }}
      </Pressable>
    );
  };

  return (
    <View style={{ alignItems: 'flex-start', rowGap: layout.fieldStackGap }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', borderRadius: theme.radius.pill, backgroundColor: color.recessed }}
      >
        {control(-1)}
        <View style={{ paddingHorizontal: layout.stepperValuePaddingX }}>
          {kind === 'money' ? (
            <Money amountCents={value} />
          ) : (
            <Text weight={600} numeric>
              {value}
            </Text>
          )}
        </View>
        {control(1)}
      </View>
      {disabled && disabledReason ? (
        <Text variant="meta" color={color.subLine}>
          {disabledReason}
        </Text>
      ) : null}
    </View>
  );
}
