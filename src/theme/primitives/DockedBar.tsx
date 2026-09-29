import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { formatMoney } from '../tokens/typography';
import { Meter } from './Meter';
import { AnimatedMoney } from './Money';
import { EdgeLight } from './Surface';
import { Text } from './Text';

/** The docked slot's band — the total bar and a screen's docked actions: raised, hairline top, no shadow. The toast takes the island's shape instead (§7.8). */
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
  /**
   * The screen's one action, under the figure.
   *
   * §7.1 gives the docked slot a single occupant — "the screen owns it (a live
   * total on Allocate) until a write lands, then the toast takes it". A screen
   * that both reports a total and commits it therefore puts both in this one
   * bar; a second docked surface underneath would be the stacking that rule
   * exists to prevent. The toast that replaces it carries its action the same
   * way, in the same footprint.
   */
  action?: ReactNode;
}

/** §7.19. The figure stays ink even when over; the critical line and the hatch carry the status. */
export function DockedTotalBar({ label, totalCents, overByCents = 0, empty = false, action }: DockedTotalBarProps) {
  const theme = useTheme();
  const over = !empty && overByCents > 0;

  return (
    <DockedBarSurface style={{ paddingVertical: layout.barPaddingY, rowGap: theme.spacing.space2 }}>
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
      {action}
    </DockedBarSurface>
  );
}
