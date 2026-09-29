import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { Press } from './Press';
import { Text } from './Text';

const COLUMNS = 7;
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);
const ROWS = Math.ceil(DAYS.length / COLUMNS);

/** How many days sit in a row. Every row is full except the last (29–31). */
function daysInRow(row: number): number {
  return Math.min(COLUMNS, DAYS.length - row * COLUMNS);
}

export interface DayPickerProps {
  value?: number;
  onChange?: (day: number) => void;
}

/**
 * §7.18 — a 1–31 grid, not a calendar: a payday recurs on a day of the
 * month. 29–31 are never disabled; the edge is stated in copy instead.
 *
 * The cells touch: seven 44s make 308, which fits the 328 a 360dp screen
 * leaves inside its gutters. Neighbouring cells are separated by a 1px rule
 * rather than by space. The rules are drawn behind the cells, centred on the
 * shared edge, so every cell keeps its full 44 hit box and the selected day's
 * pill sits over them.
 */
export function DayPicker({ value, onChange }: DayPickerProps) {
  const theme = useTheme();
  const { color } = theme;
  const cell = theme.size.controlMd;
  const rule = theme.elevation.hairlineWidth;
  const line = { position: 'absolute', backgroundColor: color.gridRule } as const;

  return (
    <View style={{ rowGap: layout.fieldStackGap }}>
      <View style={{ width: COLUMNS * cell, height: ROWS * cell }}>
        {/* Between row r-1 and row r, under the cells that exist in row r. */}
        {Array.from({ length: ROWS - 1 }, (_, i) => i + 1).map((r) => (
          <View
            key={`row-${r}`}
            style={[line, { left: 0, top: r * cell - rule / 2, width: daysInRow(r) * cell, height: rule }]}
          />
        ))}
        {/* Between column c-1 and column c, down every row that has both. */}
        {Array.from({ length: COLUMNS - 1 }, (_, i) => i + 1).map((c) => {
          const rows = Array.from({ length: ROWS }, (_, r) => r).filter((r) => daysInRow(r) > c).length;
          return (
            <View
              key={`column-${c}`}
              style={[line, { top: 0, left: c * cell - rule / 2, width: rule, height: rows * cell }]}
            />
          );
        })}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {DAYS.map((day) => {
            const selected = day === value;
            return (
              <Press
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
              </Press>
            );
          })}
        </View>
      </View>
      <Text variant="meta" color={color.subLine}>
        Months with fewer days pay on the last one
      </Text>
    </View>
  );
}
