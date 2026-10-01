import { useRef, type ComponentRef, type ReactNode } from 'react';
import { View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import type { Pocket } from '../../domain/models/pocket';
import { calculatePocket } from '../../domain/rules/pocketCalculations';
import { decided, layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { pocketIconName, type PocketIconName } from '../tokens/pocketIdentity';
import { formatMoney, spokenMoney } from '../tokens/typography';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { HEALTH_GLYPH, HEALTH_WORD, Meter, type Health } from './Meter';
import { Money } from './Money';
import { PocketDisc } from './PocketDisc';
import { Press } from './Press';
import { Surface } from './Surface';
import { Text } from './Text';

export interface SwipeAction {
  /** Destructive actions are never icon-only: the word always shows (§7.2). */
  label: string;
  icon: IconName;
  onPress?: () => void;
}

export interface RowFrameProps {
  accessibilityLabel: string;
  onPress?: () => void;
  /** violet-line border + violet-tint ground. Never a filled row. */
  selected?: boolean;
  /** Dashed hairline border (the single `rule` in dark); still tappable. */
  unfunded?: boolean;
  swipeAction?: SwipeAction;
  forcePressed?: boolean;
  forceSwipeOpen?: boolean;
  /** Receives the meter track colour for the row's current state. */
  children: (state: { trackColor: string }) => ReactNode;
}

/** §7.2 — the primitive every row variant shares: `row` 68 min-height, `radius-card`, raised + hairline. */
export function RowFrame({
  accessibilityLabel,
  onPress,
  selected = false,
  unfunded = false,
  swipeAction,
  forcePressed = false,
  forceSwipeOpen = false,
  children,
}: RowFrameProps) {
  const theme = useTheme();
  const { color } = theme;
  const hairline = theme.elevation.hairlineWidth;
  const unfundedBorder =
    theme.rule !== undefined
      ? { color: theme.rule, width: hairline }
      : color.border !== undefined
        ? { color: color.border, width: hairline, style: 'dashed' as const }
        : undefined;

  const row = (
    // Swipe and scroll are the gestures around this row: a press either of
    // them takes arrives as a press that did not land, and goes back without
    // the wobble (behaviour 8). A row with nothing to open does not wobble.
    <Press
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
    >
      {({ pressed }) => {
        // Pressed: surface → sunken, meter track → track-pressed, plus the press wobble (behaviour 8). No shadow.
        const down = pressed || forcePressed;
        const border = unfunded
          ? unfundedBorder
          : selected && color.selectedBorder !== undefined
            ? { color: color.selectedBorder, width: hairline }
            : undefined;
        return (
          <Surface
            radius={theme.radius.card}
            background={down ? color.recessed : selected ? color.violetTint : undefined}
            border={border}
            style={{
              minHeight: theme.size.row,
              padding: theme.spacing.space3,
              flexDirection: 'row',
              alignItems: 'center',
              columnGap: theme.spacing.space3,
            }}
          >
            {children({ trackColor: down ? color.trackPressed : selected ? color.trackSelected : color.track })}
          </Surface>
        );
      }}
    </Press>
  );

  if (!swipeAction) return row;
  return (
    <SwipeReveal action={swipeAction} forceOpen={forceSwipeOpen}>
      {row}
    </SwipeReveal>
  );
}

function SwipeReveal({ action, forceOpen, children }: { action: SwipeAction; forceOpen: boolean; children: ReactNode }) {
  const theme = useTheme();
  const swipeable = useRef<ComponentRef<typeof ReanimatedSwipeable>>(null);
  const opened = useRef(false);

  return (
    <ReanimatedSwipeable
      ref={swipeable}
      overshootRight={false}
      rightThreshold={theme.size.swipeReveal / 2}
      renderRightActions={() => (
        <Press
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          style={{
            width: theme.size.swipeReveal,
            borderRadius: layout.swipePanelRadius,
            backgroundColor: theme.color.critical,
            alignItems: 'center',
            justifyContent: 'center',
            rowGap: theme.spacing.space1,
          }}
        >
          <Icon name={action.icon} size="lg" color={theme.color.onCritical} />
          <Text variant={layout.swipeWord} weight={600} color={theme.color.onCritical}>
            {action.label}
          </Text>
        </Press>
      )}
    >
      <View
        onLayout={() => {
          if (!forceOpen || opened.current) return;
          opened.current = true;
          swipeable.current?.openRight();
        }}
      >
        {children}
      </View>
    </ReanimatedSwipeable>
  );
}

function NameAmount({ name, amountCents }: { name: string; amountCents: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: layout.inlineGap }}>
      <Text weight={600} numberOfLines={1} style={{ flex: 1 }}>
        {name}
      </Text>
      <Money amountCents={amountCents} />
    </View>
  );
}

// §7.2's copy for the unfunded state.
const UNFUNDED_SUB_LINE = 'Nothing budgeted yet · tap to fund';

export interface PocketRowProps {
  /**
   * The pocket as the rules see it. Its name, hue, figure, meter, health and
   * the over and unfunded states all come from `calculatePocket` — a row
   * cannot show a health the domain did not derive.
   */
  pocket: Pocket;
  /**
   * Its §7.14 glyph. Defaults to the pocket's own `iconKey`, narrowed from the
   * domain's plain string to the contract (§4.3: identity glyphs are Lucide
   * outline on a hue disc, and only ever that). Passed explicitly only to draw
   * a pocket as something other than itself — the kitchen sink does.
   */
  icon?: PocketIconName;
  subLine?: string;
  selected?: boolean;
  onPress?: () => void;
  swipeAction?: SwipeAction;
  forceSwipeOpen?: boolean;
  forcePressed?: boolean;
}

/** §7.14, the signature component: a hue disc plus a meter, never a hue behind text. */
export function PocketRow({
  pocket,
  icon = pocketIconName(pocket.iconKey),
  subLine,
  selected,
  onPress,
  swipeAction,
  forceSwipeOpen,
  forcePressed,
}: PocketRowProps) {
  const theme = useTheme();
  const { health, level, over, unfunded, spentOut, remaining, overspend } = calculatePocket(pocket);
  const shownCents = over && decided.overspentAmount === 'zero' ? 0 : remaining.cents;
  // An over or spent-out pocket is always critical; the meter and the glyph
  // read the same state.
  const state: Health = over || spentOut ? 'critical' : health;
  const status = unfunded
    ? UNFUNDED_SUB_LINE
    : over
      ? `${HEALTH_WORD.critical}, over by ${spokenMoney(overspend.cents)}`
      : HEALTH_WORD[health];
  const line = unfunded ? UNFUNDED_SUB_LINE : subLine;

  return (
    <RowFrame
      accessibilityLabel={`${pocket.name}, ${spokenMoney(shownCents)}, ${status}`}
      onPress={onPress}
      selected={selected}
      unfunded={unfunded}
      swipeAction={swipeAction}
      forceSwipeOpen={forceSwipeOpen}
      forcePressed={forcePressed}
    >
      {({ trackColor }) => (
        <>
          <PocketDisc hue={pocket.colourIndex} icon={icon} muted={unfunded} />
          <View style={{ flex: 1 }}>
            <NameAmount name={pocket.name} amountCents={shownCents} />
            {over ? (
              <Text variant="meta" color={theme.color.critical} numeric>
                Over by {formatMoney(overspend.cents)}
              </Text>
            ) : null}
            {line ? (
              <Text variant="meta" color={theme.color.subLine}>
                {line}
              </Text>
            ) : null}
            {unfunded ? null : (
              // §8: the state must be visible without colour, so the glyph sits beside the pattern.
              <View
                style={{
                  marginTop: layout.rowTextToMeterGap,
                  flexDirection: 'row',
                  alignItems: 'center',
                  columnGap: layout.rowHealthGlyphGap,
                }}
              >
                <Icon name={HEALTH_GLYPH[state]} size={layout.rowHealthGlyph} color={theme.color[state]} />
                <View style={{ flex: 1 }}>
                  <Meter
                    level={level}
                    health={health}
                    over={over}
                    spentOut={spentOut}
                    trackColor={trackColor}
                  />
                </View>
              </View>
            )}
          </View>
        </>
      )}
    </RowFrame>
  );
}

export interface TransactionRowProps {
  merchant: string;
  /** Time + detail, e.g. "13:42 · Card". */
  detail: string;
  amountCents: number;
  hue: number;
  icon: PocketIconName;
  selected?: boolean;
  onPress?: () => void;
  /** §7.2's reveal panel — on Pocket detail, Void. */
  swipeAction?: SwipeAction;
  forcePressed?: boolean;
}

export function TransactionRow({
  merchant,
  detail,
  amountCents,
  hue,
  icon,
  selected,
  onPress,
  swipeAction,
  forcePressed,
}: TransactionRowProps) {
  const theme = useTheme();
  return (
    <RowFrame
      accessibilityLabel={`${merchant}, ${spokenMoney(amountCents)}, ${detail}`}
      onPress={onPress}
      selected={selected}
      swipeAction={swipeAction}
      forcePressed={forcePressed}
    >
      {() => (
        <>
          <PocketDisc hue={hue} icon={icon} />
          <View style={{ flex: 1 }}>
            <NameAmount name={merchant} amountCents={amountCents} />
            <Text variant="meta" color={theme.color.subLine}>
              {detail}
            </Text>
          </View>
        </>
      )}
    </RowFrame>
  );
}

export interface ShopResultRowProps {
  unitPriceCents: number;
  /** The unit qualifier, e.g. "/L". */
  unit: string;
  shelfPriceCents: number;
  /** Name, size and shop on one line. */
  detail: string;
  /** Explains, never colours: e.g. "Cheapest per litre within 2 km". */
  reason: string;
  /** Over the cap: keeps full ink; the add button drops to secondary. */
  overCap?: boolean;
  selected?: boolean;
  /**
   * §7.2's add button, drawn only where there is somewhere to add to.
   *
   * A read-only Shop passes none, and the row renders without it rather than
   * with a control that does nothing: §7.10's rule that no state is a dead end
   * applies to a row as much as to a screen, and a button greyed out on every
   * result with nothing explaining why reads as broken rather than as pending.
   */
  onAdd?: () => void;
  onPress?: () => void;
  forcePressed?: boolean;
}

export function ShopResultRow({
  unitPriceCents,
  unit,
  shelfPriceCents,
  detail,
  reason,
  overCap = false,
  selected,
  onAdd,
  onPress,
  forcePressed,
}: ShopResultRowProps) {
  const theme = useTheme();
  return (
    <RowFrame
      accessibilityLabel={`${spokenMoney(unitPriceCents)} ${unit}, ${detail}, ${spokenMoney(shelfPriceCents)}. ${reason}`}
      onPress={onPress}
      selected={selected}
      forcePressed={forcePressed}
    >
      {() => (
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: layout.inlineGap }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline' }}>
              <Money amountCents={unitPriceCents} />
              <Text variant="meta" color={theme.color.inkDim}>
                {unit}
              </Text>
            </View>
            <Money amountCents={shelfPriceCents} />
          </View>
          <Text variant="meta" color={theme.color.subLine} numberOfLines={1}>
            {detail}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: theme.spacing.space1 }}>
            <Icon name={layout.shopReasonGlyph} size="sm" color={theme.color.inkMute} />
            <Text variant="meta" color={theme.color.inkMute} style={{ flex: 1 }}>
              {reason}
            </Text>
            {onAdd ? (
              <Button label="Add" size="sm" tier={overCap ? 'secondary' : 'primary'} onPress={onAdd} />
            ) : null}
          </View>
        </View>
      )}
    </RowFrame>
  );
}

export interface StatementEntry {
  key: string;
  title: string;
  detail: string;
  amountCents: number;
}

export interface StatementListProps {
  entries: readonly StatementEntry[];
  onPressEntry?: (key: string) => void;
  forcePressedKey?: string;
}

/**
 * §7.2 statement rows: `radius-none`, a hairline between (the one `rule` in dark), read down a column.
 *
 * Pressable only when there is something to press for. A row that sinks to
 * `sunken` under the thumb and then does nothing reads as broken, and most
 * statements — a closed month's leftovers, a product's prices — are read, not
 * opened.
 */
export function StatementList({ entries, onPressEntry, forcePressedKey }: StatementListProps) {
  const theme = useTheme();
  const separator = theme.rule ?? theme.color.border;

  const frame = (entry: StatementEntry, i: number, pressed: boolean) => ({
    minHeight: theme.size.row,
    padding: theme.spacing.space3,
    justifyContent: 'center' as const,
    borderRadius: theme.radius.none,
    backgroundColor: pressed || forcePressedKey === entry.key ? theme.color.recessed : theme.color.surface,
    borderTopWidth: i === 0 ? 0 : theme.elevation.hairlineWidth,
    borderTopColor: separator,
  });

  return (
    <View>
      {entries.map((entry, i) => {
        const label = `${entry.title}, ${spokenMoney(entry.amountCents)}, ${entry.detail}`;
        const content = (
          <>
            <NameAmount name={entry.title} amountCents={entry.amountCents} />
            <Text variant="meta" color={theme.color.subLine}>
              {entry.detail}
            </Text>
          </>
        );
        if (onPressEntry === undefined) {
          return (
            <View key={entry.key} accessible accessibilityLabel={label} style={frame(entry, i, false)}>
              {content}
            </View>
          );
        }
        return (
          <Press
            key={entry.key}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => onPressEntry(entry.key)}
          >
            {({ pressed }) => <View style={frame(entry, i, pressed)}>{content}</View>}
          </Press>
        );
      })}
    </View>
  );
}

export interface SettingRowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  forcePressed?: boolean;
}

/**
 * §7.2 setting row. The label wins: it keeps its own width and is never cut
 * off, wrapping only if it alone is wider than the row. The value takes what
 * is left, right-aligned over at most two lines, so on a narrow screen or at a
 * large font size it is the value that gives way.
 */
export function SettingRow({ label, value, onPress, forcePressed }: SettingRowProps) {
  const theme = useTheme();
  return (
    <RowFrame accessibilityLabel={value ? `${label}, ${value}` : label} onPress={onPress} forcePressed={forcePressed}>
      {() => (
        <>
          {/* With no value, the label fills the row so the chevron stays at its edge. */}
          <Text weight={600} style={value ? { flexShrink: 1 } : { flex: 1 }}>
            {label}
          </Text>
          {value ? (
            <Text
              variant="meta"
              color={theme.color.inkDim}
              numberOfLines={2}
              style={{ flex: 1, textAlign: 'right' }}
            >
              {value}
            </Text>
          ) : null}
          <Icon name="chevron-right" size="lg" color={theme.color.settingChevron} />
        </>
      )}
    </RowFrame>
  );
}
