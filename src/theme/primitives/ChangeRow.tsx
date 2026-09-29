import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { spokenMoney } from '../tokens/typography';
import { Icon } from './Icon';
import { HEALTH_GLYPH, Meter, type Health } from './Meter';
import { Money } from './Money';
import { Text } from './Text';

/** A pocket's meter at the after level, drawn by §7.14's fill rules. */
export interface ChangeRowMeter {
  level: number;
  health: Health;
  over?: boolean;
  spentOut?: boolean;
}

export interface ChangeRowProps {
  label: string;
  /** What it is now. With `after`, the row reads before → after. */
  before?: number;
  /** What it would be. Never below R0,00 — the owner's alert names any difference. */
  after?: number;
  /** A pocket's own meter, at the after level: the only status the row carries. */
  meter?: ChangeRowMeter;
  /** The first row of its column draws no hairline above it. */
  first?: boolean;
}

/**
 * §7.33, added 2026-09-30 for Log spend's preview: one figure becoming
 * another. A §7.2 statement row with a second figure — `radius-none`, a
 * hairline between rows, read down a column, never pressable — and no colour,
 * size or radius of its own.
 *
 * The label is `meta` `ink-mute` on the left. On the right, on one baseline:
 * the before figure at `body` 400 `ink-dim`, an `arrow-right` at `glyph-sm`
 * `ink-dim`, then the after figure at `body` 600 `ink`, both with the row's
 * cents. The before figure is demoted, never struck through, and the after
 * figure stays `ink` even when it is lower: money is never coloured by sign,
 * and the row states the change without judging it.
 *
 * A row with only a label states one fact in words ("Groceries has R30,00
 * left"), as the gate's own card does.
 */
export function ChangeRow({ label, before, after, meter, first = false }: ChangeRowProps) {
  const theme = useTheme();
  const { color } = theme;
  const state: Health | undefined = meter === undefined ? undefined : meter.over || meter.spentOut ? 'critical' : meter.health;
  const spoken =
    before !== undefined && after !== undefined
      ? `${label}, ${spokenMoney(before)}, becomes ${spokenMoney(after)}`
      : after !== undefined
        ? `${label}, ${spokenMoney(after)}`
        : label;

  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={{
        minHeight: theme.size.row,
        padding: theme.spacing.space3,
        justifyContent: 'center',
        borderRadius: theme.radius.none,
        backgroundColor: color.surface,
        borderTopWidth: first ? 0 : theme.elevation.hairlineWidth,
        borderTopColor: theme.rule ?? color.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: layout.inlineGap }}>
        <Text variant="meta" color={color.inkMute} style={{ flex: 1 }}>
          {label}
        </Text>
        {after === undefined ? null : (
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space1 }}>
            {before === undefined ? null : (
              <>
                <Money amountCents={before} weight={400} color={color.inkDim} centsColor={color.inkDim} />
                <Icon name="arrow-right" size="sm" color={color.inkDim} />
              </>
            )}
            <Money amountCents={after} />
          </View>
        )}
      </View>
      {meter === undefined || state === undefined ? null : (
        <View
          style={{
            marginTop: layout.rowTextToMeterGap,
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: layout.rowHealthGlyphGap,
          }}
        >
          <Icon name={HEALTH_GLYPH[state]} size={layout.rowHealthGlyph} color={color[state]} />
          <View style={{ flex: 1 }}>
            <Meter level={meter.level} health={meter.health} over={meter.over} spentOut={meter.spentOut} />
          </View>
        </View>
      )}
    </View>
  );
}
