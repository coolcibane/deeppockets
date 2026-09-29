import { useState } from 'react';
import { View } from 'react-native';

import {
  Button,
  MAX_SKELETON_ROWS,
  PocketRow,
  SettingRow,
  ShopResultRow,
  SkeletonRow,
  StatementList,
  TransactionRow,
  pocketIdentity,
  useTheme,
} from '@/theme';

import { AIRTIME, COFFEE, DATA, GROCERIES, KOTS, STATEMENT, TRANSPORT } from './data';
import { Demo, Section } from './parts';

export function RowsSection() {
  const theme = useTheme();
  const [loaded, setLoaded] = useState(false);
  const list = { rowGap: theme.spacing.space2 };

  return (
    <Section title="7.2 List row · 7.9 Skeleton">
      <Demo state="Default">
        <PocketRow {...GROCERIES} />
      </Demo>

      <Demo state="Pressed" note="Surface → sunken, meter track → track-pressed. No shadow. Pressed for real, it also wobbles (behaviour 8) — see 6 Motion.">
        <PocketRow {...GROCERIES} forcePressed />
      </Demo>

      <Demo state="Selected" note="violet-line border + violet-tint ground, track → track-selected. Never a filled row.">
        <PocketRow {...GROCERIES} selected />
      </Demo>

      <Demo state="Unfunded" note="Dashed hairline (the single rule in dark), disc to track-pressed, no bar. Still tappable.">
        <PocketRow {...COFFEE} />
      </Demo>

      <Demo
        state="Over"
        note="Decided: the amount reads R0,00 in ink. The critical line carries the overspend; the meter is a full-width hatch."
      >
        <PocketRow {...KOTS} />
      </Demo>

      <Demo
        state="Spent to zero"
        note="Critical, but neither over nor unfunded: the meter fills solid (an empty track would read as never funded), the x glyph stays, and there is no Over by line."
      >
        <PocketRow {...AIRTIME} />
      </Demo>

      <Demo state="Swipe" note="72 panel on critical, glyph plus the word — a destructive action is never icon-only.">
        <PocketRow {...TRANSPORT} swipeAction={{ label: 'Remove', icon: 'x' }} forceSwipeOpen />
      </Demo>

      <Demo
        state="Skeleton → content"
        note="Pulses 1 ⇄ 0.55 every 450ms; hands off no sooner than 900ms, fading out as the row scales in. Never more than three rows."
      >
        <View style={list}>
          {[GROCERIES, TRANSPORT, DATA].slice(0, MAX_SKELETON_ROWS).map((pocket) => (
            <SkeletonRow key={pocket.id} loaded={loaded}>
              <PocketRow {...pocket} />
            </SkeletonRow>
          ))}
        </View>
        <Button tier="secondary" label={loaded ? 'Back to skeleton' : 'Load rows'} onPress={() => setLoaded((was) => !was)} />
      </Demo>

      <Demo
        state="One row per health state"
        note="Healthy, caution, warning, critical spent to zero, critical over — each derived from the pocket's figures. Hue, pattern and glyph: the state reads without colour."
      >
        <View style={list}>
          <PocketRow {...GROCERIES} />
          <PocketRow {...TRANSPORT} />
          <PocketRow {...DATA} />
          <PocketRow {...AIRTIME} />
          <PocketRow {...KOTS} />
        </View>
      </Demo>

      <Demo state="Transaction row" note="No meter; cents demote by colour only.">
        <View style={list}>
          <TransactionRow merchant="Checkers Hatfield" detail="13:42 · Groceries" amountCents={18460} {...pocketIdentity(0)} />
          <TransactionRow merchant="Gautrain" detail="07:15 · Transport" amountCents={4600} {...pocketIdentity(3)} />
        </View>
      </Demo>

      <Demo state="Transaction row · pressed / selected" note="The same frame as a pocket row: sunken when pressed, violet-tint when selected.">
        <View style={list}>
          <TransactionRow
            merchant="Checkers Hatfield"
            detail="13:42 · Groceries"
            amountCents={18460}
            {...pocketIdentity(0)}
            forcePressed
          />
          <TransactionRow merchant="Gautrain" detail="07:15 · Transport" amountCents={4600} {...pocketIdentity(3)} selected />
        </View>
      </Demo>

      <Demo
        state="Shop result row · within cap / over cap"
        note="Unit price leads; the reason line explains in ink-mute, never in colour. Over cap keeps full ink and drops Add to secondary."
      >
        <View style={list}>
          <ShopResultRow
            unitPriceCents={1850}
            unit="/L"
            shelfPriceCents={3699}
            detail="Clover full cream · 2 L · Checkers Hatfield"
            reason="Cheapest per litre within 2 km"
            onAdd={() => {}}
          />
          <ShopResultRow
            unitPriceCents={2400}
            unit="/L"
            shelfPriceCents={4799}
            detail="Fair Cape organic · 2 L · Woolworths Brooklyn"
            reason="Above your cap — sorted lower, not hidden"
            overCap
            onAdd={() => {}}
          />
        </View>
      </Demo>

      <Demo
        state="Shop result — nothing to add to"
        note="What the read-only Shop draws. No onAdd, so no button: a control that does nothing on every row is the dead end §7.10 forbids."
      >
        <View style={list}>
          <ShopResultRow
            unitPriceCents={1250}
            unit="/kg"
            shelfPriceCents={12499}
            detail="Ace Maize Meal 10kg · Shoprite Berea"
            reason="Cheapest per kg within 1,2 km"
          />
          <ShopResultRow
            unitPriceCents={1520}
            unit="/kg"
            shelfPriceCents={3799}
            detail="Iwisa Maize Meal 2.5kg · Shoprite Berea"
            reason="R2,70 per kg more than the cheapest · 1,2 km"
          />
        </View>
      </Demo>

      <Demo state="Shop result row · pressed / selected" note="Pressed and selected change the ground only; the reason line and prices keep their ink.">
        <View style={list}>
          <ShopResultRow
            unitPriceCents={1850}
            unit="/L"
            shelfPriceCents={3699}
            detail="Clover full cream · 2 L · Checkers Hatfield"
            reason="Cheapest per litre within 2 km"
            forcePressed
          />
          <ShopResultRow
            unitPriceCents={1850}
            unit="/L"
            shelfPriceCents={3699}
            detail="Clover full cream · 2 L · Checkers Hatfield"
            reason="Cheapest per litre within 2 km"
            selected
          />
        </View>
      </Demo>

      <Demo state="Statement rows · second pressed" note="radius-none, a hairline between (the rule in dark), read down a column.">
        <StatementList entries={STATEMENT} forcePressedKey="checkers" />
      </Demo>

      <Demo state="Setting row · default / pressed">
        <View style={list}>
          <SettingRow label="Payday" value="25th of the month" />
          <SettingRow label="Payday" value="25th of the month" forcePressed />
        </View>
      </Demo>
    </Section>
  );
}
