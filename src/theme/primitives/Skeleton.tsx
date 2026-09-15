import type { ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useSkeletonReveal } from '../motion/useSkeletonReveal';
import { useTheme } from '../ThemeProvider';
import { Surface } from './Surface';

/** "Never more than three rows. Past that it is a wall, not a promise." (§7.9) */
export const MAX_SKELETON_ROWS = 3;

// Placeholders sit at the cap height of the step they stand in for (§7.9).
const CAP_HEIGHT = { body: 14, meta: 12 } as const;

export interface SkeletonRowProps {
  loaded: boolean;
  /** The row that replaces the skeleton. Mounted throughout, so the handoff never reflows. */
  children: ReactNode;
}

/** §7.9 — the row minus its facts: same `row`, same `radius-card`, same disc position, filled in `track`. */
export function SkeletonRow({ loaded, children }: SkeletonRowProps) {
  const theme = useTheme();
  const { skeletonStyle, contentStyle } = useSkeletonReveal(loaded);
  const { track } = theme.color;

  const line = (step: keyof typeof CAP_HEIGHT, width: DimensionValue) => (
    <View style={{ width, height: theme.type[step].lineHeight, justifyContent: 'center' }}>
      <View style={{ height: CAP_HEIGHT[step], borderRadius: layout.skeletonRadius, backgroundColor: track }} />
    </View>
  );

  return (
    <View>
      <Animated.View style={contentStyle}>{children}</Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }, skeletonStyle]}>
        <Surface
          radius={theme.radius.card}
          style={{
            flex: 1,
            padding: theme.spacing.space3,
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: theme.spacing.space3,
          }}
        >
          <View
            style={{
              width: theme.size.discMd,
              height: theme.size.discMd,
              borderRadius: theme.radius.pill,
              backgroundColor: track,
            }}
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {line('body', layout.skeletonWidths.name)}
              {line('body', layout.skeletonWidths.amount)}
            </View>
            {line('meta', layout.skeletonWidths.subLine)}
          </View>
        </Surface>
      </Animated.View>
    </View>
  );
}
