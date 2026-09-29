import { useRef, type ComponentProps, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';

import { layout } from '../derived';
import { useHeaderCollapse } from '../motion/useHeaderCollapse';
import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { formatMoney } from '../tokens/typography';
import { Icon } from './Icon';
import { Meter, type Health } from './Meter';
import { AnimatedMoney, Money } from './Money';
import { Press } from './Press';
import { IslandFootprint, TabIslandProvider, useTabIsland } from './TabIsland';
import { Text } from './Text';

type AnimatedViewStyle = ComponentProps<typeof Animated.View>['style'];

// §7.1: the back arrow's box is "optically inset −8px so the glyph aligns to the 16px gutter".
const BACK_OPTICAL_INSET = -8;

export interface HeroProps {
  /** micro over-label: "Remaining", or "Unallocated" for a hero-bearing empty state (§7.10). */
  overLabel: string;
  amountCents: number;
  subLine?: string;
  level: number;
  health: Health;
  over?: boolean;
  /**
   * The whole period spent to exactly nothing. A full critical meter, for the
   * reason `Meter` gives: an empty track reads as a month nobody has touched.
   */
  spentOut?: boolean;
  /**
   * How far past zero, when `over`. Drawn as the hero's own "Over by" line —
   * the equivalent of the one §7.2 gives a pocket row, because the full-width
   * hatch says that the hero is over but not by how much, and magnitude is the
   * part a student can act on.
   */
  overspendCents?: number;
}

/** §7.1 hero. Light: the one inverted card. Dark: no card — the figure sits naked on the ground over a violet meter. */
export function Hero({ overLabel, amountCents, subLine, level, health, over, spentOut, overspendCents }: HeroProps) {
  const theme = useTheme();
  const { hero } = theme;

  return (
    <View
      style={{
        borderRadius: theme.radius.card,
        padding: theme.spacing.space5,
        backgroundColor: hero.kind === 'card' ? hero.surface : undefined,
      }}
    >
      <Text variant="micro" color={hero.dim}>
        {overLabel}
      </Text>
      <AnimatedMoney amountCents={amountCents} step="figure" centsTreatment="hero" color={hero.ink} centsColor={hero.dim} />
      {over && overspendCents !== undefined ? (
        // `hero.critical`, not `color.critical`: the health red is 2.4:1 on
        // surface-hero. Same substitution the hero already makes for dim ink.
        <Text variant="meta" color={hero.critical} numeric>
          Over by {formatMoney(overspendCents)}
        </Text>
      ) : null}
      {subLine ? (
        <Text variant="meta" color={hero.dim}>
          {subLine}
        </Text>
      ) : null}
      <View style={{ marginTop: layout.heroMeterGap }}>
        <Meter level={level} health={health} over={over} spentOut={spentOut} trackColor={hero.track} fill={hero.fill} />
      </View>
    </View>
  );
}

export interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  /** Trailing: the sync pill when offline. */
  accessory?: ReactNode;
  /** The balance the collapsed header keeps: body 600 rands, meta cents. */
  compactAmountCents?: number;
  compactStyle?: AnimatedViewStyle;
  hairlineStyle?: AnimatedViewStyle;
}

/** `chrome` 56. The hairline exists only when content sits under it; its alpha rides the scroll progress. */
export function ScreenHeader({ title, onBack, accessory, compactAmountCents, compactStyle, hairlineStyle }: ScreenHeaderProps) {
  const theme = useTheme();
  const box = theme.size.controlSm;

  return (
    <View
      style={{
        height: theme.size.chrome,
        paddingHorizontal: theme.spacing.space4,
        flexDirection: 'row',
        alignItems: 'center',
        columnGap: layout.inlineGap,
        backgroundColor: theme.color.background,
      }}
    >
      {onBack ? (
        <Press
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={onBack}
          hitSlop={(MIN_HIT_TARGET - box) / 2}
          style={{ width: box, height: box, marginLeft: BACK_OPTICAL_INSET, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="arrow-left" size="lg" color={theme.color.ink} />
        </Press>
      ) : null}
      <Text variant="screenHeader" numberOfLines={1} style={{ flex: 1 }}>
        {title}
      </Text>
      {compactAmountCents !== undefined ? (
        <Animated.View style={compactStyle}>
          <Money amountCents={compactAmountCents} step="body" centsTreatment="hero" />
        </Animated.View>
      ) : null}
      {accessory}
      {theme.color.border ? (
        <Animated.View
          style={[
            {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: theme.elevation.hairlineWidth,
              backgroundColor: theme.color.border,
            },
            hairlineStyle,
          ]}
        />
      ) : null}
    </View>
  );
}

export interface ScreenShellProps {
  title: string;
  onBack?: () => void;
  headerAccessory?: ReactNode;
  /** Scrolls away over `collapse-distance`; the compact header keeps its balance. */
  hero?: HeroProps;
  children: ReactNode;
  /** The docked slot's one occupant. Confirm wins: the toast takes the slot and the screen's bar returns underneath. */
  docked?: ReactNode;
  /**
   * An island to float over this screen, for a screen staged outside the
   * app's tabs — the kitchen sink's. The app's own tab screens get theirs from
   * the tab layout, which also tells them to keep the island's clearance.
   */
  tabBar?: ReactNode;
  /** Opens already scrolled — for showing the collapsed state without a touch. */
  initialScrollY?: number;
  /**
   * The content fills the screen, so a block with `marginTop: 'auto'` sits at
   * the bottom of it — how a PIN keypad is drawn in thumb reach (§7.17). A
   * screen too short for everything scrolls as usual.
   */
  fill?: boolean;
}

/**
 * §7.1 — header `chrome` 56 / scrolling content / the tab island, gutter
 * `space-4`. On a tab screen the content scrolls under the island and keeps
 * its 96 of clearance (§7.13); a pushed screen has no island and keeps
 * `space-8`.
 */
export function ScreenShell(props: ScreenShellProps) {
  if (props.tabBar === undefined) return <ShellBody {...props} />;
  return (
    <TabIslandProvider>
      <ShellBody {...props} />
    </TabIslandProvider>
  );
}

function ShellBody({
  title,
  onBack,
  headerAccessory,
  hero,
  children,
  docked,
  tabBar,
  initialScrollY,
  fill = false,
}: ScreenShellProps) {
  const theme = useTheme();
  const island = useTabIsland();
  const { scrollHandler, compactBalanceStyle, hairlineStyle } = useHeaderCollapse();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const initialised = useRef(false);

  return (
    <View style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenHeader
        title={title}
        onBack={onBack}
        accessory={headerAccessory}
        compactAmountCents={hero?.amountCents}
        compactStyle={compactBalanceStyle}
        hairlineStyle={hairlineStyle}
      />
      <Animated.ScrollView
        ref={scroll}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        nestedScrollEnabled
        onContentSizeChange={() => {
          if (initialScrollY === undefined || initialised.current) return;
          initialised.current = true;
          scroll.current?.scrollTo({ y: initialScrollY, animated: false });
        }}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.space4,
          paddingBottom: island?.clearance ?? theme.spacing.space8,
          rowGap: theme.spacing.space4,
          ...(fill ? { flexGrow: 1 } : null),
        }}
      >
        {hero ? <Hero {...hero} /> : null}
        {children}
      </Animated.ScrollView>
      {docked}
      {tabBar !== undefined && island !== null ? (
        <IslandFootprint bottom={island.bottom} hidden={island.replaced}>
          {tabBar}
        </IslandFootprint>
      ) : null}
    </View>
  );
}
