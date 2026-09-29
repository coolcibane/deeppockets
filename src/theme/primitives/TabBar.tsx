import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useTabCrossfade } from '../motion/useTabCrossfade';
import { useTheme } from '../ThemeProvider';
import { Icon } from './Icon';
import { NavGlyph, type NavGlyphName } from './NavGlyph';
import { Press } from './Press';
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
        <Press accessibilityRole="button" accessibilityLabel="Log spend" onPress={onLogSpend}>
          {({ pressed }) => (
            <View
              style={{
                width: layout.tabCentreDisc,
                height: layout.tabCentreDisc,
                borderRadius: theme.radius.pill,
                backgroundColor: pressed ? color.violetPressed : color.violet,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="plus" size="lg" color={pressed ? color.onVioletPressed : color.onViolet} />
            </View>
          )}
        </Press>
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
 * # Neither copy sizes the other
 *
 * The two copies are stacked: one sits in flow and the other is absolutely
 * positioned over it, at `left: 0, right: 0` of whatever box the first
 * produced. So if the box is shrink-to-fit, the in-flow copy's width becomes a
 * hard cap on the other's, and the two are *not* the same width — the selected
 * copy is caption 600 and the unselected one caption 500, and Archivo SemiBold
 * and Medium set the same word to different widths.
 *
 * This was got wrong twice, once in each direction. With the unselected copy
 * in flow, every slot was measured at 500 and the selected label was squeezed
 * into it: `Profile` shipped reading `Profil / e`. Swapping them sized the box
 * for the wider copy, which looked like the fix and was not — it only moved
 * the squeeze onto the unselected copy, which then truncated: `Home` read
 * `Ho…` in the Home slot while Shop was open.
 *
 * The box is not shrink-to-fit any more. `alignSelf: 'stretch'` gives it the
 * slot's full width — §7.13 fixes that at screen ÷ 5, which is 72 at 360dp —
 * so both copies lay out in the same 72 and neither is measured against the
 * other. Each `copy` centres its own glyph and label inside it.
 *
 * `numberOfLines` stays as the backstop: if a label, a type step or a font
 * scale ever outgrows a fifth of the bar, it must not become two lines in a
 * 56pt bar. It is no longer doing the work of the fix.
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
    <Press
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
          // Stretched to the slot, so both copies get the same width and
          // neither is laid out inside the other's.
          <View style={{ alignSelf: 'stretch' }}>
            <Animated.View style={activeStyle}>{copy(down ? color.ink : color.violet, 600)}</Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, inactiveStyle]}>
              {copy(down ? color.ink : color.inkDim, 500)}
            </Animated.View>
          </View>
        );
      }}
    </Press>
  );
}
