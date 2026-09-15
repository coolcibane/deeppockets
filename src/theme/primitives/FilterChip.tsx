import { Pressable } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { Surface } from './Surface';
import { Text } from './Text';

export interface FilterChipProps {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  onPress?: () => void;
}

/** §7.12 — one spec for every chip. No ink-filled chip, no sunken unselected chip. */
export function FilterChip({ label, selected = false, disabled = false, onPress }: FilterChipProps) {
  const theme = useTheme();
  const { color } = theme;
  const slop = (MIN_HIT_TARGET - theme.size.controlSm) / 2;
  const on = selected && !disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={{ top: slop, bottom: slop }}
    >
      <Surface
        radius={theme.radius.pill}
        background={disabled ? color.recessed : on ? color.violetTint : undefined}
        border={on ? { color: color.violet, width: theme.elevation.hairlineWidth } : undefined}
        style={{ height: theme.size.controlSm, paddingHorizontal: layout.chipPaddingX, justifyContent: 'center' }}
      >
        <Text variant="meta" weight={600} color={disabled ? color.inkDim : on ? color.onVioletTint : color.ink}>
          {label}
        </Text>
      </Surface>
    </Pressable>
  );
}
