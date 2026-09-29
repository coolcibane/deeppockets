import { View } from 'react-native';

import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { Press } from './Press';
import { Surface } from './Surface';
import { Text } from './Text';

export interface Segment<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  segments: readonly Segment<T>[];
  value: T;
  onChange?: (value: T) => void;
}

/**
 * §7.19 — sunken pill track, selected pill raised + hairline, labels meta
 * 600. Height is `control-sm` 36, so it must sit inside a bar ≥ 44 (§4.3).
 */
export function SegmentedControl<T extends string>({ segments, value, onChange }: SegmentedControlProps<T>) {
  const theme = useTheme();
  const height = theme.size.controlSm;
  const slop = (MIN_HIT_TARGET - height) / 2;
  const centred = { flex: 1, alignItems: 'center', justifyContent: 'center' } as const;

  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', height, borderRadius: theme.radius.pill, backgroundColor: theme.color.recessed }}
    >
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <Press
            key={segment.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange?.(segment.value)}
            hitSlop={{ top: slop, bottom: slop }}
            style={{ flex: 1 }}
          >
            {selected ? (
              <Surface radius={theme.radius.pill} style={centred}>
                <Text variant="meta" weight={600}>
                  {segment.label}
                </Text>
              </Surface>
            ) : (
              <View style={centred}>
                <Text variant="meta" weight={600} color={theme.color.inkDim}>
                  {segment.label}
                </Text>
              </View>
            )}
          </Press>
        );
      })}
    </View>
  );
}
