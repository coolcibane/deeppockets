import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { CentsInput, type CentsInputHandle } from './CentsInput';
import { Icon } from './Icon';
import { Money } from './Money';
import { Press } from './Press';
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
  /**
   * Turns the figure into a tap target that opens §7.5's digit pad. Money
   * only: cents-first entry is what that pad does, and a count has no cents.
   *
   * R50 a press is twenty-seven presses to move R1 350, so any screen that
   * expects a real amount rather than a nudge wants this on.
   */
  editable?: boolean;
  /** What the figure is called to a screen reader. Required to be editable. */
  label?: string;
  /**
   * The largest figure the owning screen says this can hold. The slot reserves
   * its width, so the buttons do not walk while digits arrive from the right.
   */
  reserveCents?: number;
  /**
   * The figure is past what the screen can allow. Draws §7.4's error border in
   * `critical`; the figure stays `ink`, and the sentence belongs to the screen.
   * Never a clamp — §7.6's ceiling reports, it does not prevent.
   */
  error?: boolean;
  forceFocused?: boolean;
}

/**
 * §7.6. Plus is filled violet; minus is violet-tint — adding is the intended
 * act. The plus never blocks at a ceiling: the owning screen reports the
 * overshoot instead.
 *
 * # The figure between the buttons
 *
 * Read-only by default, and then §7.6 is drawn exactly as written. `editable`
 * gives it a `violet-tint` ground at `radius-chip`: the ground says pressable,
 * and the figure itself stays `ink`, so the reason §7.6 gives for keeping the
 * numeral ink under a held button — "violet on a figure would say the number
 * is pressable" — is not broken by making the number pressable. The ground is
 * the control; the figure is still just the figure.
 *
 * Typing and pressing are the same act as far as this component is concerned:
 * both go out through `onChange`, so a screen cannot end up validating one and
 * not the other.
 */
export function Stepper({
  value,
  onChange,
  kind,
  placement = 'standalone',
  disabled = false,
  disabledReason,
  forceHeld,
  editable = false,
  label,
  reserveCents,
  error = false,
  forceFocused = false,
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
      <Press
        accessibilityRole="button"
        accessibilityLabel={plus ? 'Increase' : 'Decrease'}
        accessibilityState={{ disabled: off }}
        disabled={off}
        hitSlop={slop}
        onPressIn={() => hold(direction)}
        onPressOut={stop}
      >
        {({ pressed }) => {
          // Held darkens one step and wobbles like every pressable (behaviour 8); the numeral stays ink.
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
      </Press>
    );
  };

  const figure = kind === 'money' ? (
    <Money amountCents={value} />
  ) : (
    <Text weight={600} numeric>
      {value}
    </Text>
  );

  return (
    <View style={{ alignItems: 'flex-start', rowGap: layout.fieldStackGap }}>
      <View
        style={{ flexDirection: 'row', alignItems: 'center', borderRadius: theme.radius.pill, backgroundColor: color.recessed }}
      >
        {control(-1)}
        {editable && kind === 'money' && !disabled ? (
          <EditableValue
            value={value}
            onChange={onChange}
            label={label ?? 'Amount'}
            height={px}
            hitSlop={slop}
            reserveCents={Math.max(0, reserveCents ?? value, value)}
            error={error}
            forceFocused={forceFocused}
          />
        ) : (
          <View style={{ paddingHorizontal: layout.stepperValuePaddingX }}>{figure}</View>
        )}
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

/**
 * The figure as a tap target.
 *
 * # Why there are two copies of the figure
 *
 * Cents fill from the right, so an amount gains a digit at a time on its way
 * up and a slot sized to its own content would widen under the thumb — walking
 * the minus button leftwards between one digit and the next, on a control the
 * student is aiming at. So the slot is sized by an invisible copy of the
 * largest figure it is allowed to hold, and the one that is read sits over it.
 * Nothing moves until the figure genuinely outgrows the reservation, which
 * only happens past the ceiling, where the slot is reporting an error anyway.
 *
 * The caret keeps its width whether or not it is drawn, for the same reason:
 * the figure must not shift sideways when the keyboard comes up.
 *
 * # The border ladder
 *
 * §7.4's, unchanged, including the trick that pays for it: the padding gives
 * back exactly what the border takes, so the 2px focus border moves nothing
 * horizontally and the fixed height absorbs it vertically. Height is `px`, the
 * same as the buttons either side, so display and edit are the same row.
 */
function EditableValue({
  value,
  onChange,
  label,
  height,
  hitSlop,
  reserveCents,
  error,
  forceFocused,
}: {
  value: number;
  onChange?: (next: number) => void;
  label: string;
  height: number;
  hitSlop: number;
  reserveCents: number;
  error: boolean;
  forceFocused: boolean;
}) {
  const theme = useTheme();
  const { color } = theme;
  const input = useRef<CentsInputHandle>(null);
  const [hasFocus, setHasFocus] = useState(false);
  const focused = hasFocus || forceFocused;
  const hairline = theme.elevation.hairlineWidth;

  const border = error
    ? { color: color.critical, width: focused ? theme.elevation.focusBorderWidth : hairline }
    : focused
      ? { color: color.violet, width: theme.elevation.focusBorderWidth }
      : { color: 'transparent', width: hairline };

  const caret = (
    <View
      style={{
        width: layout.stepperCaret.width,
        height: layout.stepperCaret.height,
        backgroundColor: focused ? color.violet : 'transparent',
      }}
    />
  );

  return (
    <View style={{ height, justifyContent: 'center' }}>
      {/* Measured, never read: it exists to fix the slot's width. */}
      <View
        pointerEvents="none"
        style={{
          opacity: 0,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: layout.stepperValuePaddingX + hairline,
        }}
      >
        <Money amountCents={reserveCents} />
        {caret}
      </View>

      <Pressable
        // One control, not two: the figure is the paint and `CentsInput` is
        // the node a screen reader lands on, as in §7.5's field.
        accessible={false}
        onPress={() => input.current?.focus()}
        hitSlop={hitSlop}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: layout.stepperValueRadius,
          backgroundColor: color.violetTint,
          borderWidth: border.width,
          borderColor: border.color,
          paddingHorizontal: layout.stepperValuePaddingX + hairline - border.width,
        }}
      >
        <Money amountCents={value} />
        {caret}
      </Pressable>

      <CentsInput
        ref={input}
        label={label}
        valueCents={value}
        onChangeCents={onChange}
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
      />
    </View>
  );
}
