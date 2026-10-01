import { useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

import type { PeriodDayState } from '../../domain/dates';
import { decided, layout } from '../derived';
import {
  heroBarHandover,
  heroCount,
  heroCrossfade,
  heroDot,
  heroGap,
  heroLine,
  heroSegment,
  valueChange,
} from '../motion/plans';
import { play } from '../motion/play';
import { useReducedMotion, useTheme } from '../ThemeProvider';
import { formatMoney, formatMoneyParts, spokenMoney } from '../tokens/typography';
import { Meter, type Health } from './Meter';
import { AnimatedMoney } from './Money';
import { Press } from './Press';
import { Text } from './Text';

/** "Two 6px dots top-right say which view is showing." (§7.1) */
const VIEW_DOT = 6;

/** "The gap grows 0 → 4" (behaviour 7) — within a week. Between weeks, `decided.heroDays.weekGap`. */
const DAY_GAP = 4;

export type HeroView = 'remaining' | 'perDay';

/** One day of the period, as the Per day meter draws it (`periodDays`). */
export interface HeroDay {
  readonly state: PeriodDayState;
  readonly startsWeek: boolean;
}

/** Home's second view (§7.1, added 2026-09-30). */
export interface HeroPerDay {
  /** "Per day" — the screen's words, as `overLabel` is. */
  overLabel: string;
  /** What is left ÷ days to payday, cents floored (`perDayUntilPayday`). */
  amountCents: number;
  subLine: string;
  /** Every day of the period, in order. */
  days: readonly HeroDay[];
}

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
  /**
   * Home's Per day view. With it, a tap anywhere on the hero switches views
   * (behaviour 7); without it the hero is one view and takes no press — a
   * pocket's hero has no allowance or payday of its own to divide.
   */
  perDay?: HeroPerDay;
  /** The view it opens on — for the kitchen sink. The app always opens on Remaining. */
  initialView?: HeroView;
}

/**
 * §7.1 hero. Light: the one inverted card. Dark: no card — the figure sits
 * naked on the ground over a violet meter.
 *
 * # Two views, one tap
 *
 * With `perDay`, the hero is Remaining (the balance, of the allowance, days to
 * payday, one meter) and Per day (what is left ÷ days to payday, one meter
 * segment per day grouped by calendar week, today lit), and a tap switches
 * between them. Behaviour 7: the figure counts from one to the other on
 * `spring.value`, the over-label and sub-line swap, the meter opens into its
 * days and the view dot glides. Reduced: the two views crossfade, whole.
 *
 * The view lives here, in memory: it is not stored, so a cold start opens on
 * Remaining. The compact header keeps the balance in both views (decided
 * 2026-09-30) — it has no over-label to say it is showing anything else.
 */
export function Hero(props: HeroProps) {
  if (props.perDay === undefined) {
    return (
      <HeroCard>
        <Body {...props} meter={<RemainingMeter {...props} />} />
      </HeroCard>
    );
  }
  return <SwitchingHero {...props} perDay={props.perDay} />;
}

function HeroCard({ children }: { children: ReactNode }) {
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
      {children}
    </View>
  );
}

function SwitchingHero(props: HeroProps & { perDay: HeroPerDay }) {
  const reduced = useReducedMotion();
  const [view, setView] = useState<HeroView>(props.initialView ?? 'remaining');
  const days = view === 'perDay';
  const shown = days ? props.perDay : props;
  const other = days ? props : props.perDay;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={[shown.overLabel, spokenMoney(shown.amountCents), shown.subLine].filter(Boolean).join(', ')}
      accessibilityHint={`Switches to ${other.overLabel}`}
      onPress={() => setView(days ? 'remaining' : 'perDay')}
    >
      <HeroCard>{reduced ? <CrossfadingViews {...props} view={view} /> : <MovingViews {...props} view={view} />}</HeroCard>
    </Press>
  );
}

// ─── One view, standing still ───────────────────────────────────────────────

interface BodyProps {
  overLabel: string;
  amountCents: number;
  subLine?: string;
  over?: boolean;
  overspendCents?: number;
  meter: ReactNode;
  /** Which view dot is lit, when there are two views — whose sub-lines then keep to one line, so the views stack. */
  dot?: number;
}

function Body({ overLabel, amountCents, subLine, over, overspendCents, meter, dot }: BodyProps) {
  const theme = useTheme();
  const { hero } = theme;
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="micro" color={hero.dim} numberOfLines={1}>
          {overLabel}
        </Text>
        {dot === undefined ? null : <ViewDots index={dot} />}
      </View>
      <AnimatedMoney amountCents={amountCents} step="figure" centsTreatment="hero" color={hero.ink} centsColor={hero.dim} />
      <OverLine over={over} overspendCents={overspendCents} />
      {subLine ? (
        <Text variant="meta" color={hero.dim} numberOfLines={dot === undefined ? undefined : 1}>
          {subLine}
        </Text>
      ) : null}
      <View style={{ marginTop: layout.heroMeterGap }}>{meter}</View>
    </>
  );
}

function OverLine({ over, overspendCents }: { over?: boolean; overspendCents?: number }) {
  const { hero } = useTheme();
  if (!over || overspendCents === undefined) return null;
  // `hero.critical`, not `color.critical`: the health red is 2.4:1 on
  // surface-hero. Same substitution the hero already makes for dim ink.
  return (
    <Text variant="meta" color={hero.critical} numeric>
      Over by {formatMoney(overspendCents)}
    </Text>
  );
}

function RemainingMeter({ level, health, over, spentOut }: Pick<HeroProps, 'level' | 'health' | 'over' | 'spentOut'>) {
  const { hero } = useTheme();
  return <Meter level={level} health={health} over={over} spentOut={spentOut} trackColor={hero.track} fill={hero.fill} />;
}

// ─── Reduced: the two views crossfade, whole ────────────────────────────────

function CrossfadingViews(props: HeroProps & { perDay: HeroPerDay; view: HeroView }) {
  const { perDay, view } = props;
  const days = view === 'perDay';
  return (
    <View>
      <Fading showing={!days}>
        <Body {...props} meter={<RemainingMeter {...props} />} dot={0} />
      </Fading>
      <Fading showing={days} overlay>
        <Body
          {...props}
          overLabel={perDay.overLabel}
          amountCents={perDay.amountCents}
          subLine={perDay.subLine}
          meter={<SplitDays days={perDay.days} />}
          dot={1}
        />
      </Fading>
    </View>
  );
}

function Fading({ showing, overlay = false, children }: { showing: boolean; overlay?: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(showing ? 1 : 0);
  const last = useRef(showing);

  useEffect(() => {
    if (last.current === showing) return;
    last.current = showing;
    play(opacity, heroCrossfade(reduced, showing));
  }, [showing, reduced, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[overlay && StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/** The Per day meter at rest: split, rounded, a colour per day. */
function SplitDays({ days }: { days: readonly HeroDay[] }) {
  const theme = useTheme();
  const colours = useDayColours();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', height: theme.size.bar }}
    >
      {days.map((day, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            marginLeft: i === 0 ? 0 : day.startsWeek ? decided.heroDays.weekGap : DAY_GAP,
            borderRadius: theme.radius.pill,
            backgroundColor: colours[day.state],
          }}
        />
      ))}
    </View>
  );
}

// ─── Full motion ────────────────────────────────────────────────────────────

function MovingViews(props: HeroProps & { perDay: HeroPerDay; view: HeroView }) {
  const { perDay, view } = props;
  const { hero } = useTheme();
  const days = view === 'perDay';

  const line = (text: string | undefined) =>
    text ? (
      <Text variant="meta" color={hero.dim} numberOfLines={1}>
        {text}
      </Text>
    ) : null;

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Swapping showing={!days}>
            <Text variant="micro" color={hero.dim} numberOfLines={1}>
              {props.overLabel}
            </Text>
          </Swapping>
          <Swapping showing={days} overlay>
            <Text variant="micro" color={hero.dim} numberOfLines={1}>
              {perDay.overLabel}
            </Text>
          </Swapping>
        </View>
        <ViewDots index={days ? 1 : 0} />
      </View>
      <CountingFigure view={view} amountCents={days ? perDay.amountCents : props.amountCents} />
      <OverLine over={props.over} overspendCents={props.overspendCents} />
      <View>
        <Swapping showing={!days}>{line(props.subLine)}</Swapping>
        <Swapping showing={days} overlay>
          {line(perDay.subLine)}
        </Swapping>
      </View>
      <View style={{ marginTop: layout.heroMeterGap }}>
        <OpeningMeter {...props} showingDays={days} days={perDay.days} />
      </View>
    </>
  );
}

/** An over-label or sub-line: outgoing rises 10 and fades, incoming rises in from 10 below (`heroLine`). */
function Swapping({ showing, overlay = false, children }: { showing: boolean; overlay?: boolean; children: ReactNode }) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(showing ? 1 : 0);
  const translateY = useSharedValue(0);
  const last = useRef(showing);

  useEffect(() => {
    if (last.current === showing) return;
    last.current = showing;
    const plan = heroLine(reduced, showing);
    play(opacity, plan.opacity);
    play(translateY, plan.translateY);
  }, [showing, reduced, opacity, translateY]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ translateY: translateY.get() }] }));
  return <Animated.View style={[overlay && StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/** The two view dots; the lit one glides between them on `spring.glide`. */
function ViewDots({ index }: { index: number }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const step = VIEW_DOT + decided.heroViewDots.gap;
  const x = useSharedValue(index * step);

  useEffect(() => {
    play(x, heroDot(reduced, index * step));
  }, [index, step, reduced, x]);

  const lit = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const dot = { width: VIEW_DOT, height: VIEW_DOT, borderRadius: theme.radius.pill };

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ flexDirection: 'row', columnGap: decided.heroViewDots.gap }}
    >
      <View style={[dot, { backgroundColor: theme.hero.track }]} />
      <View style={[dot, { backgroundColor: theme.hero.track }]} />
      <Animated.View style={[dot, { position: 'absolute', left: 0, top: 0, backgroundColor: theme.hero.ink }, lit]} />
    </View>
  );
}

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput);

/**
 * The figure, as one animated node (behaviour 7's RN note): a Reanimated
 * shared value drives `animatedProps.text` on a non-editable `TextInput`,
 * because Expo Go cannot animate `<Text>` content on the UI thread. The rand
 * digits count; the cents ride along beside them at `figure-sm` in the hero's
 * dim ink, already showing where the count lands (§3.4). Left-anchored on the
 * R, so a change in the number of digits mid-count moves nothing behind it.
 *
 * A figure that changes while the view stays — a spend landing — is
 * behaviour 2 instead: it swaps at once, then settles in scale.
 *
 * # Plain text at rest
 *
 * The input is drawn only while the count runs. At rest the rands are plain
 * `Text` from `amountCents`, like the cents beside them. An input's text is
 * whatever was last written into it, and nothing rewrites it on a render: when
 * Home came back from another tab, Android could show it as it was made — the
 * figure from when Home first mounted — beside the right cents
 * (*fixed 2026-09-30*). Text drawn from the figure it is given cannot.
 */
function CountingFigure({ view, amountCents }: { view: HeroView; amountCents: number }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const { hero } = theme;
  const count = useSharedValue(amountCents);
  // While the count runs, the figure it started from — the input is made
  // showing it; null at rest, when the figure is plain text.
  const [countingFrom, setCountingFrom] = useState<number | null>(null);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(1);
  const last = useRef({ view, amountCents });

  useEffect(() => {
    const was = last.current;
    last.current = { view, amountCents };
    if (was.view !== view) {
      setCountingFrom(was.amountCents);
      play(count, heroCount(reduced, amountCents), () => setCountingFrom(null));
      return;
    }
    if (was.amountCents === amountCents) return;
    count.set(amountCents);
    const plan = valueChange(reduced);
    play(opacity, plan.opacity);
    play(scale, plan.scale);
  }, [view, amountCents, reduced, count, opacity, scale]);

  const rands = useAnimatedProps(() => {
    // Money is never signed, so a count that springs past nothing reads R0.
    const { prefix, rand } = formatMoneyParts(Math.max(0, count.get()));
    return { text: `${prefix}${rand}` } as unknown as TextInputProps;
  });

  const settle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
    transformOrigin: 'left',
  }));

  const shown = formatMoneyParts(Math.max(0, amountCents));
  const from = countingFrom === null ? null : formatMoneyParts(Math.max(0, countingFrom));
  const figure = theme.type.figure;
  const cents = shown.cents;

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ flexDirection: 'row', alignItems: 'baseline', alignSelf: 'flex-start' }, settle]}
    >
      {from === null ? (
        <Text variant="figure" color={hero.ink} numeric>
          {`${shown.prefix}${shown.rand}`}
        </Text>
      ) : (
        <AnimatedTextInput
          editable={false}
          caretHidden
          contextMenuHidden
          pointerEvents="none"
          underlineColorAndroid="transparent"
          defaultValue={`${from.prefix}${from.rand}`}
          animatedProps={rands}
          style={{
            padding: 0,
            margin: 0,
            fontFamily: theme.fontFamilyForWeight(figure.weight),
            fontSize: figure.fontSize,
            lineHeight: figure.lineHeight,
            color: hero.ink,
            fontVariant: [...theme.numeric.fontVariant],
          }}
        />
      )}
      <Text variant="figureSm" color={hero.dim} numeric>
        ,{cents}
      </Text>
    </Animated.View>
  );
}

/**
 * The meter opening into its days: the bar hands over to one segment per day,
 * which start as the bar looks; the gaps open on `spring.glide`, and each
 * segment rounds and takes its day's colour, `stagger.segment` after the one
 * before it. Back to Remaining it runs the other way and the bar takes over
 * again once the last segment has merged.
 *
 * The segments are solid: the bar's dash and hatch cannot be cut into 4px
 * pieces, so for the instant the segments stand in for the bar they carry its
 * colour and not its pattern.
 */
function OpeningMeter({
  level,
  health,
  over,
  spentOut,
  showingDays,
  days,
}: Pick<HeroProps, 'level' | 'health' | 'over' | 'spentOut'> & { showingDays: boolean; days: readonly HeroDay[] }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const colours = useDayColours();
  const bar = useSharedValue(showingDays ? 0 : 1);
  const shown = useSharedValue(showingDays ? 1 : 0);
  const split = useSharedValue(showingDays ? 1 : 0);
  const last = useRef(showingDays);

  useEffect(() => {
    if (last.current === showingDays) return;
    last.current = showingDays;
    const handover = heroBarHandover(reduced, showingDays, days.length);
    play(bar, handover.bar);
    play(shown, handover.days);
    play(split, heroGap(reduced, showingDays ? 1 : 0));
  }, [showingDays, reduced, days.length, bar, shown, split]);

  // What the bar looks like at each day's place, so the segments start as it.
  const filled = over || spentOut ? days.length : Math.round(Math.max(0, Math.min(1, level)) * days.length);
  const fill =
    theme.hero.fill === 'violet' ? theme.color.violet : theme.color[over || spentOut ? 'critical' : health];

  const barStyle = useAnimatedStyle(() => ({ opacity: bar.get() }));
  const daysStyle = useAnimatedStyle(() => ({ opacity: shown.get() }));

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={barStyle}>
        <RemainingMeter level={level} health={health} over={over} spentOut={spentOut} />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }, daysStyle]}>
        {days.map((day, i) => (
          <Segment
            key={i}
            index={i}
            gap={i === 0 ? 0 : day.startsWeek ? decided.heroDays.weekGap : DAY_GAP}
            split={split}
            showingDays={showingDays}
            from={i < filled ? fill : theme.hero.track}
            to={colours[day.state]}
          />
        ))}
      </Animated.View>
    </View>
  );
}

function Segment({
  index,
  gap,
  split,
  showingDays,
  from,
  to,
}: {
  index: number;
  gap: number;
  split: SharedValue<number>;
  showingDays: boolean;
  from: string;
  to: string;
}) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const day = useSharedValue(showingDays ? 1 : 0);
  const last = useRef(showingDays);
  const round = theme.size.bar / 2;

  useEffect(() => {
    if (last.current === showingDays) return;
    last.current = showingDays;
    play(day, heroSegment(reduced, index, showingDays ? 1 : 0));
  }, [showingDays, reduced, index, day]);

  const style = useAnimatedStyle(() => {
    const progress = Math.max(0, Math.min(1, day.get()));
    return {
      marginLeft: gap * Math.max(0, split.get()),
      borderRadius: round * progress,
      backgroundColor: interpolateColor(progress, [0, 1], [from, to]),
    };
  });

  return <Animated.View style={[{ flex: 1 }, style]} />;
}

function useDayColours(): Record<PeriodDayState, string> {
  const { hero } = useTheme();
  return { gone: hero.track, today: hero.ink, toCome: hero.dim };
}
