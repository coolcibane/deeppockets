import { Pressable, View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { Text } from './Text';

const COLUMNS = 7;
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

export interface DayPickerProps {
  value?: number;
  onChange?: (day: number) => void;
}

/**
 * §7.18 — a 1–31 grid, not a calendar: a payday recurs on a day of the
 * month. 29–31 are never disabled; the edge is stated in copy instead.
 */
export function DayPicker({ value, onChange }: DayPickerProps) {
  const theme = useTheme();
  const { color } = theme;
  const cell = theme.size.controlMd;
  const gap = theme.spacing.space1;

  return (
    <View style={{ rowGap: layout.fieldStackGap }}>
      <View style={{ width: COLUMNS * cell + (COLUMNS - 1) * gap, flexDirection: 'row', flexWrap: 'wrap', gap }}>
        {DAYS.map((day) => {
          const selected = day === value;
          return (
            <Pressable
              key={day}
              accessibilityRole="button"
              accessibilityLabel={`Day ${day}`}
              accessibilityState={{ selected }}
              onPress={() => onChange?.(day)}
              style={{
                width: cell,
                height: cell,
                borderRadius: theme.radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? color.violet : undefined,
              }}
            >
              <Text variant="meta" weight={500} numeric color={selected ? color.onViolet : color.idleGlyph}>
                {day}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text variant="meta" color={color.subLine}>
        Months with fewer days pay on the last one
      </Text>
    </View>
  );
}
