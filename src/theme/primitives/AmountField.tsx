import { useEffect, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { layout } from '../derived';
import { useErrorShake } from '../motion/useErrorShake';
import { useTheme } from '../ThemeProvider';
import { formatMoneyParts, spokenMoney, stepBelow } from '../tokens/typography';
import { Button } from './Button';
import { Text } from './Text';
import { FieldFrame } from './TextField';

export interface AmountFieldProps {
  label: string;
  valueCents: number;
  onChangeCents?: (cents: number) => void;
  /** States the limit, e.g. "Savings has R2 000,00 available". */
  helper?: string;
  /** Names the exact shortfall, e.g. "R400,00 more than Savings holds". */
  error?: string;
  onMax?: () => void;
  /** Change to shake — the submit was over balance. */
  shakeKey?: number;
  forceFocused?: boolean;
}

/**
 * §7.5. Cents-first: digits fill from the right and the comma is placed for
 * you. The keypad is digits only — there is no way to type R120.4.
 */
export function AmountField({
  label,
  valueCents,
  onChangeCents,
  helper,
  error,
  onMax,
  shakeKey,
  forceFocused = false,
}: AmountFieldProps) {
  const theme = useTheme();
  const { color } = theme;
  const input = useRef<TextInput>(null);
  const [hasFocus, setHasFocus] = useState(false);
  const focused = hasFocus || forceFocused;
  const { trigger, shakeStyle, messageStyle } = useErrorShake();
  const lastShakeKey = useRef(shakeKey);

  useEffect(() => {
    if (shakeKey === undefined || shakeKey === lastShakeKey.current) return;
    lastShakeKey.current = shakeKey;
    trigger();
  }, [shakeKey, trigger]);

  const { prefix, rand, cents } = formatMoneyParts(valueCents);
  const atRest = valueCents === 0 && !focused;

  return (
    <FieldFrame
      label={label}
      helper={helper}
      error={error}
      focused={focused}
      shakeStyle={shakeStyle}
      messageStyle={messageStyle}
    >
      <Pressable
        accessible={false}
        onPress={() => input.current?.focus()}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
      >
        <Text variant="figureSm" color={atRest ? color.inkDim : color.ink} numeric>
          <Text variant="figureSm" color={color.inkDim}>
            {prefix}
          </Text>
          {rand}
          <Text variant={stepBelow('figureSm')} color={color.inkDim} numeric>
            ,{cents}
          </Text>
        </Text>
        {focused ? (
          <View
            style={{ width: layout.amountCaret.width, height: layout.amountCaret.height, backgroundColor: color.violet }}
          />
        ) : null}
      </Pressable>
      <TextInput
        ref={input}
        value={valueCents > 0 ? String(valueCents) : ''}
        onChangeText={(text) => onChangeCents?.(Number(text.replace(/\D/g, '') || '0'))}
        keyboardType="number-pad"
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
        caretHidden
        accessibilityLabel={`${label}, ${spokenMoney(valueCents)}`}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
      />
      {onMax ? <Button tier="quiet" size="sm" label="Max" onPress={onMax} /> : null}
    </FieldFrame>
  );
}
