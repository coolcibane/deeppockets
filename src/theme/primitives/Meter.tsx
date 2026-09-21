import { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';

import type { PocketHealth } from '../../domain/models/pocketHealth';
import { decided, layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import type { IconName } from './Icon';

/** The domain's four states (§2.4). The theme draws them; it does not define them. */
export type Health = PocketHealth;

// §8: every health state carries a hue, a fill pattern, and a word or glyph.
export const HEALTH_WORD: Record<Health, string> = {
  healthy: 'Healthy',
  caution: 'Caution',
  warning: 'Warning',
  critical: 'Critical',
};

export const HEALTH_GLYPH: Record<Health, IconName> = {
  healthy: 'check',
  caution: 'triangle-alert',
  warning: 'triangle-alert',
  critical: 'x',
};

export interface MeterProps {
  /** Share of the track the level fills, 0–1. */
  level: number;
  health: Health;
  /** Overspent: a full-width critical hatch, never a bar wider than its track (§7.14). */
  over?: boolean;
  /**
   * Funded and spent to exactly nothing: a full-width critical fill.
   *
   * The meter draws the money that has gone, not the money that is left, at
   * the one point where the two readings diverge. A pocket spent to zero left
   * an empty track behind, and an empty track is what an untouched pocket
   * looks like — so R0,00 left read as "never funded" rather than "all gone",
   * which is the opposite of the truth and the more comfortable of the two.
   *
   * Solid, where `over` is hatched. Both are full and both are critical, and
   * the hatch is what still separates "spent all of it" from "spent past it".
   */
  spentOut?: boolean;
  trackColor?: string;
  /** The dark hero's violet meter (§2.6). */
  fill?: 'health' | 'violet';
}

/** The `bar` 6 meter — the only thing that ever carries status. Not focusable; the row's label carries its state (§8). */
export function Meter({ level, health, over = false, spentOut = false, trackColor, fill = 'health' }: MeterProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const patternId = `meter-${useId().replace(/[^A-Za-z0-9]/g, '')}`;
  const height = theme.size.bar;
  const state: Health = over || spentOut ? 'critical' : health;
  const color = fill === 'violet' ? theme.color.violet : theme.color[state];
  // `over` keeps §7.14's hatch. A spent-out bar is solid: it is the same red
  // and the same width, and the hatch is the only thing left to tell them
  // apart. An unfunded pocket draws no meter at all, so it cannot be confused
  // with either — see `PocketRow`.
  const patterned = fill === 'health' && state !== 'healthy' && !spentOut;
  // min-fill: a non-zero level never draws under 12px; zero draws nothing (§7.14).
  const fillWidth =
    over || spentOut
      ? width
      : level > 0
        ? Math.min(width, Math.max(theme.size.minFill, level * width))
        : 0;

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        height,
        borderRadius: layout.meterRadius,
        overflow: 'hidden',
        backgroundColor: trackColor ?? theme.color.track,
      }}
    >
      {fillWidth > 0 ? (
        <Svg width={fillWidth} height={height}>
          {patterned ? (
            <Defs>
              <FillPattern id={patternId} state={state} color={color} height={height} />
            </Defs>
          ) : null}
          <Rect width={fillWidth} height={height} fill={patterned ? `url(#${patternId})` : color} />
        </Svg>
      ) : null}
    </View>
  );
}

function FillPattern({ id, state, color, height }: { id: string; state: Health; color: string; height: number }) {
  const { caution, warning, critical } = decided.meterPattern;

  if (state === 'critical') {
    const period = critical.stripe + critical.gap;
    return (
      <Pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={period}
        height={period}
        patternTransform={`rotate(${critical.angle})`}
      >
        <Rect width={critical.stripe} height={period} fill={color} />
      </Pattern>
    );
  }

  const { dash, gap } = state === 'caution' ? caution : warning;
  return (
    <Pattern id={id} patternUnits="userSpaceOnUse" width={dash + gap} height={height}>
      <Rect width={dash} height={height} fill={color} />
    </Pattern>
  );
}
