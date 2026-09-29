import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';

import { layout } from '../derived';
import { tabGlide, tabGliderShown, tabInPlace, tabLabel } from '../motion/plans';
import { play } from '../motion/play';
import { useReducedMotion, useTheme } from '../ThemeProvider';
import { tabIsland, tabIslandLayout, type TabIslandLayout } from '../tokens/tabIsland';
import { Icon } from './Icon';
import { NavGlyph, type NavGlyphName } from './NavGlyph';
import { Press } from './Press';
import { Surface } from './Surface';
import { Text } from './Text';

export type TabKey = 'home' | 'shop' | 'lists' | 'profile';

const TABS: readonly { key: TabKey; label: string }[] = [
  { key: 'home', label: 'Home' },
  { key: 'shop', label: 'Shop' },
  { key: 'lists', label: 'Lists' },
  { key: 'profile', label: 'Profile' },
];

/**
 * "`superellipse(1.5)` (iOS `borderCurve: 'continuous'`; Android draws
 * round)." Android has no continuous corner, so it gets none rather than an
 * imitation.
 */
const CONTINUOUS = Platform.OS === 'ios' ? ({ borderCurve: 'continuous' } as const) : null;

export interface TabBarProps {
  active: TabKey;
  onChange?: (tab: TabKey) => void;
  /** The centre action — Log spend, reachable from every screen. */
  onLogSpend?: () => void;
  forcePressed?: TabKey;
}

/**
 * §7.13, revised 2026-09-30: a floating island, 64 tall, `raised` with a
 * hairline all round (dark: the edge-light), corners at half its height, no
 * shadow. Four slots around the "+ Spend" pill. The island is drawn here; where
 * it stands is `IslandFootprint`'s job.
 *
 * # One highlight, and the pill it never crosses
 *
 * A `violet-tint` highlight, one slot wide, glides to the active slot on
 * `spring.glide` (behaviour 5). Spend is an action, not a place, so the
 * highlight never lands on it or passes behind it — and between Shop and
 * Lists it has to get past it. It is drawn twice, through a window either
 * side of the pill, both copies at the same place: going from Shop to Lists
 * it slides into the pill's near edge and out of the far one, and inside the
 * pill's own span there is no highlight to see. The distance it travels is
 * the real one across the pill (decided 2026-09-30).
 *
 * Reduced: nothing travels. Each slot has its own highlight, and the old and
 * new ones crossfade in place on `duration.quick`.
 *
 * # Neither label copy sizes the other
 *
 * Each slot stacks two copies of its glyph and label — `ink` at 600 and
 * `ink-dim` at 500 — and crossfades them on `duration.quick`. The two weights
 * set the same word to different widths, so the box they share is the slot's
 * own width and neither copy is laid out inside the other. That was got wrong
 * twice before the island: sized for the unselected copy, `Profile` shipped
 * as `Profil / e`; sized for the selected one, `Home` read `Ho…`.
 * `numberOfLines` stays as the backstop.
 */
export function TabBar({ active, onChange, onLogSpend, forcePressed }: TabBarProps) {
  const [width, setWidth] = useState(0);
  const grid = width > 0 ? tabIslandLayout(width) : null;

  return (
    <Surface
      accessibilityRole="tablist"
      radius={tabIsland.height / 2}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[{ height: tabIsland.height, overflow: 'hidden' }, CONTINUOUS]}
    >
      {grid ? (
        <>
          <Glider grid={grid} width={width} active={TABS.findIndex((tab) => tab.key === active)} />
          {TABS.map(({ key, label }, i) => (
            <TabSlot
              key={key}
              label={label}
              icon={layout.tabIcons[key]}
              active={active === key}
              forcePressed={forcePressed === key}
              onPress={() => onChange?.(key)}
              left={grid.slotX[i]}
              grid={grid}
            />
          ))}
          <SpendPill left={grid.pillX} width={grid.pill} onPress={onLogSpend} />
        </>
      ) : null}
    </Surface>
  );
}

function Glider({ grid, width, active }: { grid: TabIslandLayout; width: number; active: number }) {
  const reduced = useReducedMotion();
  const to = grid.slotX[Math.max(0, active)];
  const x = useSharedValue(to);
  const shown = useSharedValue(tabGliderShown(reduced));

  useEffect(() => {
    play(x, tabGlide(reduced, to));
  }, [to, reduced, x]);

  useEffect(() => {
    shown.set(tabGliderShown(reduced));
  }, [reduced, shown]);

  const pillEnd = grid.pillX + grid.pill;
  return (
    <>
      <GliderWindow grid={grid} x={x} shown={shown} left={0} width={grid.pillX} />
      <GliderWindow grid={grid} x={x} shown={shown} left={pillEnd} width={width - pillEnd} />
    </>
  );
}

/** One side of the pill, clipped to it: the highlight shows through where it is on this side. */
function GliderWindow({
  grid,
  x,
  shown,
  left,
  width,
}: {
  grid: TabIslandLayout;
  x: SharedValue<number>;
  shown: SharedValue<number>;
  left: number;
  width: number;
}) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateX: x.get() - left }],
  }));

  return (
    <View
      style={{
        position: 'absolute',
        top: grid.padding,
        left,
        width,
        height: tabIsland.highlightHeight,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <Animated.View
        style={[
          {
            width: grid.slot,
            height: tabIsland.highlightHeight,
            borderRadius: grid.highlightCorner,
            backgroundColor: theme.color.violetTint,
          },
          CONTINUOUS,
          style,
        ]}
      />
    </View>
  );
}

interface TabSlotProps {
  label: string;
  icon: NavGlyphName;
  active: boolean;
  forcePressed: boolean;
  onPress: () => void;
  left: number;
  grid: TabIslandLayout;
}

function TabSlot({ label, icon, active, forcePressed, onPress, left, grid }: TabSlotProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const { color } = theme;
  const weight = useSharedValue(active ? 1 : 0);
  const inPlace = useSharedValue(reduced && active ? 1 : 0);

  useEffect(() => {
    play(weight, tabLabel(active));
  }, [active, weight]);

  useEffect(() => {
    play(inPlace, tabInPlace(reduced, active));
  }, [active, reduced, inPlace]);

  const activeStyle = useAnimatedStyle(() => ({ opacity: weight.get() }));
  const inactiveStyle = useAnimatedStyle(() => ({ opacity: 1 - weight.get() }));
  const inPlaceStyle = useAnimatedStyle(() => ({ opacity: inPlace.get() }));

  const copy = (ink: string, fontWeight: 500 | 600) => (
    <View style={{ alignItems: 'center' }}>
      <NavGlyph name={icon} size="lg" color={ink} />
      <Text variant="caption" weight={fontWeight} color={ink} numberOfLines={1}>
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
      style={{
        position: 'absolute',
        top: grid.padding,
        left,
        width: grid.slot,
        height: tabIsland.highlightHeight,
        justifyContent: 'center',
      }}
    >
      {({ pressed }) => {
        // Pressed: ink glyph, no ground. The highlight says which tab is open; a press adds nothing to it.
        const down = pressed || forcePressed;
        return (
          <>
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { borderRadius: grid.highlightCorner, backgroundColor: color.violetTint },
                CONTINUOUS,
                inPlaceStyle,
              ]}
            />
            <View style={{ alignSelf: 'stretch' }}>
              <Animated.View style={activeStyle}>{copy(color.ink, 600)}</Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, inactiveStyle]}>
                {copy(down ? color.ink : color.inkDim, 500)}
              </Animated.View>
            </View>
          </>
        );
      }}
    </Press>
  );
}

/**
 * Log spend: "a `violet` pill 44 tall labelled "+ Spend" (`glyph-sm` plus,
 * `meta` 600 `paper`), 1.3× a slot's width". The label is the point — a bare
 * plus did not say what it adds. Pressed follows the primary button.
 */
function SpendPill({ left, width, onPress }: { left: number; width: number; onPress?: () => void }) {
  const theme = useTheme();
  const { color } = theme;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel="Log spend"
      onPress={onPress}
      style={{
        position: 'absolute',
        left,
        width,
        top: (tabIsland.height - tabIsland.pillHeight) / 2,
        height: tabIsland.pillHeight,
      }}
    >
      {({ pressed }) => {
        const ink = pressed ? color.onVioletPressed : color.onViolet;
        return (
          <View
            style={{
              flex: 1,
              borderRadius: theme.radius.pill,
              backgroundColor: pressed ? color.violetPressed : color.violet,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              columnGap: theme.spacing.space1,
            }}
          >
            <Icon name="plus" size="sm" color={ink} />
            <Text variant="meta" weight={600} color={ink} numberOfLines={1}>
              Spend
            </Text>
          </View>
        );
      }}
    </Press>
  );
}
