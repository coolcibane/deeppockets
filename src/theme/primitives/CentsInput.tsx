import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { Keyboard, TextInput } from 'react-native';

import { spokenMoney } from '../tokens/typography';

/**
 * §7.5's cents-first entry, with no box around it.
 *
 * The amount field owns a `field` 52 box with a label above and a helper line
 * below; the stepper's editable value owns a slot 36 tall inside a `row` 68
 * that has room for neither. What the two actually share is the part §7.5
 * specifies as behaviour rather than anatomy — "digits fill from the right and
 * the comma is placed for you. The keypad is digits only — there is no decimal
 * key and no way to type `R120.4` and mean `R120,40`" — so that is what lives
 * here, and both draw their own box around it.
 *
 * The input is 1x1 and transparent. It is never seen: what the student reads
 * is the caller's formatted figure, and this is only what the keyboard is
 * attached to. It still carries the accessibility label, because it is the
 * node a screen reader lands on — the visible figure beside it is marked
 * `accessible={false}` by both callers so the amount is announced once.
 */

export interface CentsInputHandle {
  focus: () => void;
  blur: () => void;
}

export interface CentsInputProps {
  valueCents: number;
  onChangeCents?: (cents: number) => void;
  /** What the amount is called; the figure is spoken after it. */
  label: string;
  onFocus?: () => void;
  onBlur?: () => void;
}

export const CentsInput = forwardRef<CentsInputHandle, CentsInputProps>(function CentsInput(
  { valueCents, onChangeCents, label, onFocus, onBlur },
  ref
) {
  const input = useRef<TextInput>(null);
  const focused = useRef(false);

  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus(),
    blur: () => input.current?.blur(),
  }), []);

  /**
   * Dismissing the keyboard commits the value.
   *
   * On Android the back gesture closes the keyboard without blurring the
   * input, so without this the field keeps its focus border and its caret over
   * a keyboard that is no longer there, and the next digit typed anywhere else
   * on the screen would land in it.
   */
  useEffect(() => {
    const hidden = Keyboard.addListener('keyboardDidHide', () => {
      if (focused.current) input.current?.blur();
    });
    return () => hidden.remove();
  }, []);

  return (
    <TextInput
      ref={input}
      // Cents, not rands: the string the pad edits *is* the cents figure, so a
      // digit appends at the right and the comma moves up a place by itself.
      value={valueCents > 0 ? String(valueCents) : ''}
      onChangeText={(text) => {
        const digits = text.replace(/\D/g, '');
        const cents = Number(digits || '0');
        // Past 2^53 the digits stop being the number they read as, and `Money`
        // would hold a figure that does not add up. The keystroke is dropped
        // rather than rounded: a silent change to a figure the student is
        // looking at is the one thing money entry may not do.
        if (!Number.isSafeInteger(cents)) return;
        onChangeCents?.(cents);
      }}
      keyboardType="number-pad"
      onFocus={() => {
        focused.current = true;
        onFocus?.();
      }}
      onBlur={() => {
        focused.current = false;
        onBlur?.();
      }}
      caretHidden
      accessibilityLabel={`${label}, ${spokenMoney(valueCents)}`}
      style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
    />
  );
});
