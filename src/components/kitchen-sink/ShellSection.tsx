import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import {
  AmountField,
  BottomSheetHost,
  Button,
  Hero,
  PocketRow,
  ScreenHeader,
  ScreenShell,
  SyncPill,
  TabBar,
  formatMoney,
  usePagePush,
  useTheme,
  type TabKey,
} from '@/theme';

import { GROCERIES, HOME_POCKETS, SAMPLE_DAYS, SAVINGS } from './data';
import { DEMO_FRAME_HEIGHT, Demo, Frame, Section } from './parts';

function HomeShell({ initialScrollY, offline, onLogSpend }: { initialScrollY?: number; offline?: boolean; onLogSpend?: () => void }) {
  const theme = useTheme();
  const [tab, setTab] = useState<TabKey>('home');

  return (
    <ScreenShell
      title="Home"
      hero={{
        overLabel: 'Remaining',
        amountCents: 218460,
        subLine: `of ${formatMoney(300000)} · 9 days to payday`,
        level: 0.73,
        health: 'healthy',
        // §7.1's second view: tap the hero. R2 184,60 over 9 days, cents floored.
        perDay: {
          overLabel: 'Per day',
          amountCents: 24273,
          subLine: `${formatMoney(218460)} left · 9 days to payday`,
          days: SAMPLE_DAYS,
        },
      }}
      headerAccessory={offline ? <SyncPill state="offline" label="Offline · 2 h" /> : undefined}
      initialScrollY={initialScrollY}
      tabBar={<TabBar active={tab} onChange={setTab} onLogSpend={onLogSpend} />}
    >
      <View style={{ rowGap: theme.spacing.space2 }}>
        {HOME_POCKETS.map((pocket) => (
          <PocketRow key={pocket.id} {...pocket} />
        ))}
      </View>
    </ScreenShell>
  );
}

function MiniScreen({ title, onBack }: { title: string; onBack?: () => void }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.color.background }}>
      <ScreenHeader title={title} onBack={onBack} />
      <View style={{ paddingHorizontal: theme.spacing.space4 }}>
        <PocketRow {...(onBack ? GROCERIES : SAVINGS)} />
      </View>
    </View>
  );
}

function PagePushDemo() {
  const [pushed, setPushed] = useState(false);
  const [width, setWidth] = useState(0);
  const { incomingStyle, outgoingStyle } = usePagePush(pushed, width);

  return (
    <>
      <Frame height={DEMO_FRAME_HEIGHT / 2}>
        <View style={{ flex: 1 }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 ? (
            <>
              <Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: pushed ? 'none' : 'auto' }, outgoingStyle]}>
                <MiniScreen title="Home" />
              </Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: pushed ? 'auto' : 'none' }, incomingStyle]}>
                <MiniScreen title="Groceries" onBack={() => setPushed(false)} />
              </Animated.View>
            </>
          ) : null}
        </View>
      </Frame>
      <Button tier="secondary" label={pushed ? 'Go back' : 'Open Groceries'} onPress={() => setPushed((was) => !was)} />
    </>
  );
}

export function ShellSection() {
  const theme = useTheme();
  const [sheetOpen, setSheetOpen] = useState(true);
  const close = () => setSheetOpen(false);

  return (
    <Section title="7.1 Screen shell">
      <Demo
        state="At rest"
        note="No hairline, hero expanded. Tap the hero: Remaining ⇄ Per day (behaviour 7). Scroll it: the hero collapses over 178 (ease-scroll), and the compact header keeps the balance in either view."
      >
        <Frame>
          <HomeShell />
        </Frame>
      </Demo>

      <Demo state="Scrolled" note="Hairline at full alpha; the compact header keeps the balance at body 600 with meta cents.">
        <Frame>
          <HomeShell initialScrollY={theme.size.collapseDistance} />
        </Frame>
      </Demo>

      <Demo state="Offline" note="Sync pill in the header: sunken, control-sm, meta, glyph-sm.">
        <Frame>
          <HomeShell offline />
        </Frame>
      </Demo>

      <Demo
        state="Hero · critical"
        note="Nothing left of the allowance: R0,00 over an empty track. In dark the hero's meter is violet (rule 1), so the empty track is what says it."
      >
        <Hero
          overLabel="Remaining"
          amountCents={0}
          subLine={`of ${formatMoney(300000)} · 9 days to payday`}
          level={0}
          health="critical"
        />
      </Demo>

      <Demo
        state="Hero · over"
        note="Past the allowance: R0,00 over a full-width critical hatch in light, a full violet meter in dark. The Over by line carries the magnitude the hatch cannot, in critical-on-hero — light's critical is 2.4:1 on surface-hero (§7.1)."
      >
        <Hero
          overLabel="Remaining"
          amountCents={0}
          overspendCents={12040}
          subLine={`of ${formatMoney(300000)} · 9 days to payday`}
          level={1}
          health="critical"
          over
        />
      </Demo>

      <Demo state="Sheet open" note="Scrim plus the one cast shadow (light) or the brightest edge-light (dark). Tap + to reopen.">
        <Frame>
          <BottomSheetHost
            open={sheetOpen}
            onDismiss={close}
            title="Move money"
            subLine="From Savings to Groceries"
            content={<AmountField label="Amount" valueCents={12040} helper={`Savings has ${formatMoney(200000)} available`} />}
            actions={
              <>
                <Button size="lg" label={`Move ${formatMoney(12040)}`} onPress={close} />
                <Button size="lg" tier="quiet" label="Cancel" onPress={close} />
              </>
            }
          >
            <HomeShell onLogSpend={() => setSheetOpen(true)} />
          </BottomSheetHost>
        </Frame>
      </Demo>

      <Demo
        state="Page push — behaviour 6"
        note="Incoming from the right edge; the outgoing screen travels 30% and dims to 0.72. Reduced: crossfade, dim kept."
      >
        <PagePushDemo />
      </Demo>
    </Section>
  );
}
