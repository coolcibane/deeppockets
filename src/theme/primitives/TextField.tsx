import { useState, type ComponentProps, type ReactNode } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import type { PocketIconName } from '../tokens/pocketIdentity';
import { PocketDisc } from './PocketDisc';
import { Surface } from './Surface';
import { Text } from './Text';

type AnimatedViewStyle = ComponentProps<typeof Animated.View>['style'];

// Reserves the helper line so validation never moves the field (§7.4).
const BLANK_LINE = '\u00A0';

export interface FieldFrameProps {
  label: string;
  helper?: string;
  /** Replaces the helper and turns the border critical; the value stays ink. */
  error?: string;
  disabled?: boolean;
  focused: boolean;
  children: ReactNode;
  shakeStyle?: AnimatedViewStyle;
  messageStyle?: AnimatedViewStyle;
}

/** The §7.4 box shared by the text and amount fields: fixed `field` height, label above, helper always present. */
export function FieldFrame({ label, helper, error, disabled = false, focused, children, shakeStyle, messageStyle }: FieldFrameProps) {
  const theme = useTheme();
  const { color, elevation } = theme;
  const border = error
    ? { color: color.critical, width: focused ? elevation.focusBorderWidth : elevation.hairlineWidth }
    : focused
      ? { color: color.violet, width: elevation.focusBorderWidth }
      : undefined;
  const borderWidth = border?.width ?? (color.border ? elevation.hairlineWidth : 0);

  return (
    <View style={{ rowGap: layout.fieldStackGap }}>
      <Text variant="label">{label}</Text>
      <Animated.View style={shakeStyle}>
        <Surface
          radius={theme.radius.chip}
          background={disabled ? color.recessed : undefined}
          border={border}
          style={{
            height: theme.size.field,
            // Padding absorbs the border, so a 2px focus border moves nothing.
            paddingHorizontal: layout.fieldPaddingX + elevation.hairlineWidth - borderWidth,
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: theme.spacing.space3,
          }}
        >
          {children}
        </Surface>
      </Animated.View>
      <Animated.View style={messageStyle}>
        <Text variant="meta" color={error ? color.critical : disabled ? color.inkDim : color.inkMute}>
          {error ?? helper ?? BLANK_LINE}
        </Text>
      </Animated.View>
    </View>
  );
}

// Keyboard and autofill behaviour passes straight through to the input.
type InputBehaviour = Pick<
  TextInputProps,
  | 'autoCapitalize'
  | 'autoComplete'
  | 'autoCorrect'
  | 'inputMode'
  | 'keyboardType'
  | 'onSubmitEditing'
  | 'returnKeyType'
  | 'secureTextEntry'
  | 'textContentType'
>;

export interface TextFieldProps extends InputBehaviour {
  label: string;
  value: string;
  onChangeText?: (text: string) => void;
  placeholder?: string;
  helper?: string;
  error?: string;
  disabled?: boolean;
  /** meta ink-dim, trailing — e.g. "12/40". */
  counter?: string;
  leading?: { hue: number; icon: PocketIconName };
  trailing?: ReactNode;
  forceFocused?: boolean;
  /**
   * Runs alongside the field's own focus tracking, for a caller that has to
   * react to the keyboard coming up — scrolling the field into view above it.
   * Not part of `InputBehaviour`: the field needs `onFocus` for its own border
   * and a spread one would be overwritten by it.
   */
  onFocus?: () => void;
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  helper,
  error,
  disabled = false,
  counter,
  leading,
  trailing,
  forceFocused = false,
  onFocus,
  ...inputBehaviour
}: TextFieldProps) {
  const theme = useTheme();
  const { color } = theme;
  const [hasFocus, setHasFocus] = useState(false);
  const focused = !disabled && (hasFocus || forceFocused);

  return (
    <FieldFrame label={label} helper={helper} error={error} disabled={disabled} focused={focused}>
      {leading ? <PocketDisc hue={leading.hue} icon={leading.icon} size="sm" muted={disabled} /> : null}
      <TextInput
        {...inputBehaviour}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={color.inkDim}
        editable={!disabled}
        caretHidden={disabled}
        cursorColor={color.violet}
        selectionColor={color.violet}
        onFocus={() => {
          setHasFocus(true);
          onFocus?.();
        }}
        onBlur={() => setHasFocus(false)}
        accessibilityLabel={label}
        style={{
          flex: 1,
          padding: 0,
          fontFamily: theme.fontFamilyForWeight(theme.type.body.weight),
          fontSize: theme.type.body.fontSize,
          color: disabled ? color.inkDim : color.ink,
        }}
      />
      {counter ? (
        <Text variant="meta" color={color.inkDim} numeric>
          {counter}
        </Text>
      ) : null}
      {trailing}
    </FieldFrame>
  );
}
