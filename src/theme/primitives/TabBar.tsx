import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useTabCrossfade } from '../motion/useTabCrossfade';
import { useTheme } from '../ThemeProvider';
import { Icon } from './Icon';
import { NavGlyph, type NavGlyphName } from './NavGlyph';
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
  icon: NavGlyphName;
  active: boolean;
  forcePressed: boolean;
  onPress: () => void;
}

/**
 * Behaviour 5: a dim copy and a violet copy of the same slot, crossfaded —
 * colour changes without repainting the bar.
 *
 * # Which copy is in flow, and why it matters
 *
 * The two copies are stacked, so one of them sizes the box and the other is
 * absolutely positioned inside it. That choice is not cosmetic: an absolute
 * child is `left: 0, right: 0` of the box, so it gets exactly the width the
 * other copy asked for.
 *
 * The selected copy is caption 600 and the unselected one caption 500, and
 * Archivo SemiBold is wider than Archivo Medium. With the *unselected* copy in
 * flow — which is how this was built — every slot was measured at 500 and the
 * selected label was then squeezed into it: "Profile" broke to "Profil / e",
 * "Home" to "Hom / e". The slot has to be sized for the wider of the two, so
 * the selected copy is the one in flow.
 *
 * `numberOfLines` then holds the guarantee rather than relying on that
 * argument staying true — if a label, a type step or a font scale ever makes
 * the text too wide for its fifth of the bar, it must not become two lines in
 * a 56pt bar.
 */
function TabSlot({ label, icon, active, forcePressed, onPress }: TabSlotProps) {
  const theme = useTheme();
  const { color } = theme;
  const { activeStyle, inactiveStyle } = useTabCrossfade(active);

  const copy = (ink: string, weight: 500 | 600) => (
    <View style={{ alignItems: 'center' }}>
      <NavGlyph name={icon} size="lg" color={ink} />
      <Text variant="caption" weight={weight} color={ink} numberOfLines={1}>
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
            {/* In flow, so the box is the selected label's width. */}
            <Animated.View style={activeStyle}>{copy(down ? color.ink : color.violet, 600)}</Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, inactiveStyle]}>
              {copy(down ? color.ink : color.inkDim, 500)}
            </Animated.View>
          </View>
        );
      }}
    </Pressable>
  );
}
