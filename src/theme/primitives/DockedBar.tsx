import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { formatMoney } from '../tokens/typography';
import { Meter } from './Meter';
import { AnimatedMoney } from './Money';
import { EdgeLight } from './Surface';
import { Text } from './Text';

/** The docked slot's material, shared by the tab bar's footprint, the toast and the total bar: raised, hairline top, no shadow. */
export function DockedBarSurface({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const { color } = theme;

  return (
    <View
      style={[
        {
          minHeight: layout.dockedBarHeight,
          borderRadius: layout.dockedBarRadius,
          paddingHorizontal: layout.barPaddingX,
          justifyContent: 'center',
          backgroundColor: color.surface,
          borderTopWidth: color.border ? theme.elevation.hairlineWidth : 0,
          borderTopColor: color.border,
        },
        style,
      ]}
    >
      {children}
      {theme.edgeLight ? <EdgeLight color={theme.edgeLight.onSurface} /> : null}
    </View>
  );
}

export interface DockedTotalBarProps {
  label: string;
  /** May be negative — "Left to allocate −R50,00" (§7.6). */
  totalCents: number;
  overByCents?: number;
  /** Nothing-state: the bar holds at R0,00 in ink-dim rather than disappearing (§7.10). */
  empty?: boolean;
}

/** §7.19. The figure stays ink even when over; the critical line and the hatch carry the status. */
export function DockedTotalBar({ label, totalCents, overByCents = 0, empty = false }: DockedTotalBarProps) {
  const theme = useTheme();
  const over = !empty && overByCents > 0;

  return (
    <DockedBarSurface style={{ paddingVertical: layout.barPaddingY }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text variant="meta" color={theme.color.subLine}>
          {label}
        </Text>
        <AnimatedMoney amountCents={empty ? 0 : totalCents} color={empty ? theme.color.inkDim : undefined} />
      </View>
      {over ? (
        <>
          <Text variant="meta" color={theme.color.critical} numeric>
            Over by {formatMoney(overByCents)}
          </Text>
          <View style={{ marginTop: layout.rowTextToMeterGap }}>
            <Meter level={1} health="critical" over />
          </View>
        </>
      ) : null}
    </DockedBarSurface>
  );
}
