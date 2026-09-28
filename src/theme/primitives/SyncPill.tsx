import { View } from 'react-native';
import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useContinuousRotation } from '../motion/useContinuousRotation';
import { useTheme } from '../ThemeProvider';
import { Icon } from './Icon';
import { Text } from './Text';

export interface SyncPillProps {
  /**
   * §7.19's three, plus `attention`: rows the server refused or holds a newer
   * copy of. Not in the doc — assembled from existing parts and flagged in
   * `derived.ts` (`syncPillAttention`) for a decision.
   */
  state: 'synced' | 'offline' | 'syncing' | 'attention';
  /** "Synced 14:02", or the age of cached data when offline. */
  label: string;
}

/** §7.19 — sunken + radius-pill + control-sm + meta + glyph-sm. */
export function SyncPill({ state, label }: SyncPillProps) {
  const theme = useTheme();
  const { style } = useContinuousRotation(state === 'syncing');
  const ink = theme.color.pillInk;

  return (
    <View
      style={{
        height: theme.size.controlSm,
        paddingHorizontal: layout.pillPaddingX,
        borderRadius: theme.radius.pill,
        backgroundColor: theme.color.recessed,
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        columnGap: theme.spacing.space1,
      }}
    >
      {state === 'offline' ? <Icon name="wifi-off" size="sm" color={ink} /> : null}
      {state === 'attention' ? <Icon name={layout.syncPillAttentionGlyph} size="sm" color={ink} /> : null}
      {state === 'syncing' ? (
        <Animated.View style={style}>
          <Icon name="refresh-cw" size="sm" color={ink} />
        </Animated.View>
      ) : null}
      <Text variant="meta" color={ink}>
        {label}
      </Text>
    </View>
  );
}
