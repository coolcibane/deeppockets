import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useToastMotion } from '../motion/useToastMotion';
import { useTheme } from '../ThemeProvider';
import { tabIsland } from '../tokens/tabIsland';
import { Button } from './Button';
import { Surface } from './Surface';
import { IslandFootprint, useTabIsland } from './TabIsland';
import { Text } from './Text';

export interface ToastProps {
  visible: boolean;
  /** success drains for 6s and pauses on touch; failure waits — no drain, no auto-dismiss. */
  kind: 'success' | 'failure';
  /** Failure says what did not happen first: "Nothing moved — you're offline". */
  message: string;
  /** "Undo" on success, "Try again" on failure — same slot. */
  action: { label: string; onPress?: () => void };
  onExpire?: () => void;
}

/**
 * §7.8 — "takes the tab island's footprint, radius and hairline": `raised`,
 * a hairline all round, corners at half its 64, no shadow, above nothing and
 * below nothing.
 *
 * On a tab screen it stands where the island stands, and the island steps out
 * of the footprint for as long as the toast shows (§7.13's "replaced"); the
 * island is back when it goes. A pushed screen has no island, so there the
 * toast takes the docked slot, in the island's shape and inset — and the
 * screen's own bar returns underneath when it expires. While it shows, the two
 * affected rows hold the selected treatment (that pairing is the owning
 * screen's job).
 */
export function Toast({ visible, kind, message, action, onExpire }: ToastProps) {
  const theme = useTheme();
  const island = useTabIsland();
  const replace = island?.replace;
  const drains = kind === 'success';
  const { style, drainStyle, pauseDrain, resumeDrain } = useToastMotion(visible, { drains, onExpire });

  useEffect(() => {
    if (!visible || replace === undefined) return;
    return replace();
  }, [visible, replace]);

  const toast = (
    <Animated.View
      accessibilityLiveRegion="polite"
      onTouchStart={pauseDrain}
      onTouchEnd={resumeDrain}
      onTouchCancel={resumeDrain}
      style={[{ pointerEvents: visible ? 'auto' : 'none' }, style]}
    >
      <Surface
        radius={tabIsland.height / 2}
        style={[
          {
            height: tabIsland.height,
            paddingHorizontal: layout.barPaddingX,
            flexDirection: 'row',
            alignItems: 'center',
            columnGap: layout.inlineGap,
            overflow: 'hidden',
          },
          Platform.OS === 'ios' ? { borderCurve: 'continuous' } : null,
        ]}
      >
        <Text weight={600} numberOfLines={1} style={{ flex: 1 }}>
          {message}
        </Text>
        <Button tier="quiet" size={layout.barActionSize} label={action.label} onPress={action.onPress} />
        {drains ? (
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: theme.size.timerTrack,
                backgroundColor: theme.color.violet,
              },
              drainStyle,
            ]}
          />
        ) : null}
      </Surface>
    </Animated.View>
  );

  if (island !== null) return <IslandFootprint bottom={island.bottom}>{toast}</IslandFootprint>;
  return <View style={{ marginHorizontal: tabIsland.inset, marginBottom: tabIsland.inset }}>{toast}</View>;
}
