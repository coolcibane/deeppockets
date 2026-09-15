import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useTabCrossfade } from '../motion/useTabCrossfade';
import { useTheme } from '../ThemeProvider';
import { Icon, type IconName } from './Icon';
import { EdgeLight } from './Surface';
import { Text } from './Text';

export type TabKey = 'home' | 'shop' | 'lists' | 'profile';

const TABS: readonly { key: TabKey; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'shop', label: 'Shop' },
  { key: 'lists', label: 'Lists' },
  { key: 'profile', label: 'Profile' },
];

export interface TabBarProps {
  active: TabKey;
  onChange?: (tab: TabKey) => void;
  /** The centre action — Log spend, reachable from every screen. */
  onLogSpend?: () => void;
  forcePressed?: TabKey;
}

/**
 * §7.13 — `chrome` 56, raised, hairline top, no shadow. Four fixed slots
 * around one centre action. No pill, no filled shape and no travel behind
 * the selected tab.
 */
export function TabBar({ active, onChange, onLogSpend, forcePressed }: TabBarProps) {
  const theme = useTheme();
  const { color } = theme;
  const slot = ({ key, label }: (typeof TABS)[number]) => (
    <TabSlot
      key={key}
      label={label}
      icon={layout.tabIcons[key]}
      active={active === key}
      forcePressed={forcePressed === key}
      onPress={() => onChange?.(key)}
    />
  );

  return (
    <View
      accessibilityRole="tablist"
      style={{
        height: theme.size.chrome,
        flexDirection: 'row',
        backgroundColor: color.surface,
        borderTopWidth: color.border ? theme.elevation.hairlineWidth : 0,
        borderTopColor: color.border,
      }}
    >
      {slot(TABS[0])}
      {slot(TABS[1])}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log spend"
          onPress={onLogSpend}
          style={({ pressed }) => ({
            width: layout.tabCentreDisc,
            height: layout.tabCentreDisc,
            borderRadius: theme.radius.pill,
            backgroundColor: pressed ? color.violetPressed : color.violet,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          {({ pressed }) => <Icon name="plus" size="lg" color={pressed ? color.onVioletPressed : color.onViolet} />}
        </Pressable>
      </View>
      {slot(TABS[2])}
      {slot(TABS[3])}
      {theme.edgeLight ? <EdgeLight color={theme.edgeLight.onSurface} /> : null}
    </View>
  );
}

interface TabSlotProps {
  label: string;
  icon: IconName;
  active: boolean;
  forcePressed: boolean;
  onPress: () => void;
}

/** Behaviour 5: a dim copy and a violet copy of the same slot, crossfaded — colour changes without repainting the bar. */
function TabSlot({ label, icon, active, forcePressed, onPress }: TabSlotProps) {
  const theme = useTheme();
  const { color } = theme;
  const { activeStyle, inactiveStyle } = useTabCrossfade(active);

  const copy = (ink: string, weight: 500 | 600) => (
    <View style={{ alignItems: 'center' }}>
      <Icon name={icon} size="lg" color={ink} />
      <Text variant="caption" weight={weight} color={ink}>
        {label}
      </Text>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
    >
      {({ pressed }) => {
        // Pressed: ink glyph, no ground.
        const down = pressed || forcePressed;
        return (
          <View>
            <Animated.View style={inactiveStyle}>{copy(down ? color.ink : color.inkDim, 500)}</Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, activeStyle]}>
              {copy(down ? color.ink : color.violet, 600)}
            </Animated.View>
          </View>
        );
      }}
    </Pressable>
  );
}
