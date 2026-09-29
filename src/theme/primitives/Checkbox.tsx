import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { Icon } from './Icon';
import { Press } from './Press';

export interface CheckboxProps {
  checked: boolean;
  onChange?: (next: boolean) => void;
  disabled?: boolean;
  accessibilityLabel: string;
}

/**
 * §7.16 — circular, `knob` 24. A checked item keeps full ink (no
 * strike-through) and its row takes the selected treatment. There is no
 * radio: the selected-row treatment already answers single-select.
 */
export function Checkbox({ checked, onChange, disabled = false, accessibilityLabel }: CheckboxProps) {
  const theme = useTheme();
  const { color, size } = theme;
  const filled = checked && !disabled;

  return (
    <Press
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange?.(!checked)}
      hitSlop={(MIN_HIT_TARGET - size.knob) / 2}
    >
      <View
        style={{
          width: size.knob,
          height: size.knob,
          borderRadius: theme.radius.pill,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: disabled ? color.recessed : filled ? color.violet : color.surface,
          borderWidth: filled ? 0 : theme.elevation.checkboxRingWidth,
          borderColor: disabled ? color.inkDim : color.trackPressed,
        }}
      >
        {checked ? (
          <Icon name="check" size={layout.checkboxGlyph} color={disabled ? color.inkDim : color.onViolet} />
        ) : null}
      </View>
    </Press>
  );
}
