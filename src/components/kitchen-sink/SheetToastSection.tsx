import { useState } from 'react';
import { View } from 'react-native';

import {
  AmountField,
  BottomSheetHost,
  Button,
  DockedTotalBar,
  PocketRow,
  TabBar,
  Toast,
  formatMoney,
  useTheme,
  type TabKey,
} from '@/theme';

import { GROCERIES, KOTS, SAVINGS } from './data';
import { Bleed, DEMO_FRAME_HEIGHT, Demo, ForcedReduced, Frame, IslandStage, Section } from './parts';

const TABS: TabKey[] = ['home', 'shop', 'lists', 'profile'];

type ToastKind = 'success' | 'failure';

export function SheetToastSection() {
  const theme = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [homeToast, setHomeToast] = useState<ToastKind | null>('success');
  const [homeToastKey, setHomeToastKey] = useState(0);
  const [allocateToast, setAllocateToast] = useState(false);
  const [allocateToastKey, setAllocateToastKey] = useState(0);
  const [tab, setTab] = useState<TabKey>('home');
  const closeSheet = () => setSheetOpen(false);
  const confirmed = homeToast === 'success';

  const showHomeToast = (kind: ToastKind) => {
    setHomeToastKey((key) => key + 1);
    setHomeToast(kind);
  };

  return (
    <>
      <Section title="7.7 Bottom sheet">
        <Demo
          state="Entering · open · dragging · leaving"
          note="Drag anywhere on the header: past 40% dismisses; short of it, the sheet returns on ease-standard."
        >
          <Frame>
            <BottomSheetHost
              open={sheetOpen}
              onDismiss={closeSheet}
              title="Move money"
              subLine="From Savings to Kots"
              content={<AmountField label="Amount" valueCents={12040} helper={`Savings has ${formatMoney(200000)} available`} />}
              actions={
                <>
                  <Button size="lg" label={`Move ${formatMoney(12040)}`} onPress={closeSheet} />
                  <Button size="lg" tier="quiet" label="Cancel" onPress={closeSheet} />
                </>
              }
            >
              <View
                style={{ flex: 1, padding: theme.spacing.space4, rowGap: theme.spacing.space2, backgroundColor: theme.color.background }}
              >
                <PocketRow {...SAVINGS} />
                <PocketRow {...KOTS} />
                <Button label="Open sheet" onPress={() => setSheetOpen(true)} />
              </View>
            </BottomSheetHost>
          </Frame>
        </Demo>
      </Section>

      <Section title="7.8 Toast · docked slot">
        <Demo
          state={homeToast === 'failure' ? 'Failure' : 'Success'}
          note="Takes the tab island's footprint, radius and hairline, and the island steps out while it shows. Success drains for 6s and pauses while touched; both affected rows hold the selected treatment. Failure waits: no drain, no auto-dismiss."
        >
          <Frame height={DEMO_FRAME_HEIGHT / 2}>
            <IslandStage tabBar={<TabBar active={tab} onChange={setTab} />}>
              <View style={{ flex: 1, padding: theme.spacing.space4, rowGap: theme.spacing.space2 }}>
                <PocketRow {...SAVINGS} selected={confirmed} />
                <PocketRow {...GROCERIES} selected={confirmed} />
              </View>
              <Toast
                key={homeToastKey}
                visible={homeToast !== null}
                kind={homeToast ?? 'success'}
                message={homeToast === 'failure' ? 'Nothing moved — you’re offline' : `Moved ${formatMoney(12040)} to Groceries`}
                action={
                  homeToast === 'failure'
                    ? { label: 'Try again', onPress: () => showHomeToast('success') }
                    : { label: 'Undo', onPress: () => setHomeToast(null) }
                }
                onExpire={() => setHomeToast(null)}
              />
            </IslandStage>
          </Frame>
          <Button tier="secondary" label="Show success" onPress={() => showHomeToast('success')} />
          <Button tier="secondary" label="Show failure" onPress={() => showHomeToast('failure')} />
        </Demo>

        <Demo
          state="Docked slot on Allocate — confirm wins"
          note="The live total owns the slot until a write lands; the toast takes it for 6s, in the island's shape, and the total returns when it expires. They never stack."
        >
          <Frame height={DEMO_FRAME_HEIGHT / 4}>
            <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: theme.color.background }}>
              {allocateToast ? (
                <Toast
                  key={allocateToastKey}
                  visible
                  kind="success"
                  message={`Moved ${formatMoney(5000)} to Data`}
                  action={{ label: 'Undo', onPress: () => setAllocateToast(false) }}
                  onExpire={() => setAllocateToast(false)}
                />
              ) : (
                <DockedTotalBar label="Left to allocate" totalCents={5000} />
              )}
            </View>
          </Frame>
          <Button
            tier="secondary"
            label="Land a write"
            onPress={() => {
              setAllocateToastKey((key) => key + 1);
              setAllocateToast(true);
            }}
          />
        </Demo>
      </Section>

      <Section title="7.13 Tab bar">
        <Demo
          state="Active · each slot"
          note="A floating island, 64 tall, corners at half its height (continuous on iOS, round on Android). Active sits on the violet-tint highlight, glyph and label ink at 600; inactive is ink-dim at 500. The highlight, not colour, says which tab is open."
        >
          {TABS.map((key) => (
            <TabBar key={key} active={key} />
          ))}
        </Demo>

        <Demo state="Pressed" note="Ink glyph, no ground — and a real press wobbles (behaviour 8).">
          <TabBar active="home" forcePressed="shop" />
        </Demo>

        <Demo
          state="Tab change — behaviour 5 · try it"
          note="The highlight glides on spring.glide, with a small overshoot. Past the Spend pill it is hidden where it overlaps it — it never lands on it or passes behind it. Glyph and label step 500 → 600 on duration.quick."
        >
          <TabBar active={tab} onChange={setTab} />
        </Demo>

        <Demo state="Tab change · reduced (forced)" note="No travel: the highlight crossfades in place on duration.quick.">
          <ForcedReduced>
            <TabBar active={tab} onChange={setTab} />
          </ForcedReduced>
        </Demo>

        <Demo state="Replaced" note="While a toast shows, the island's footprint is the toast's; the island is back when it expires.">
          <Frame height={DEMO_FRAME_HEIGHT / 5}>
            <IslandStage tabBar={<TabBar active="home" />}>
              <Toast visible kind="failure" message="Nothing moved — you’re offline" action={{ label: 'Try again' }} />
            </IslandStage>
          </Frame>
        </Demo>
      </Section>

      <Section title="Docked total bar (7.19)">
        <Demo state="Live" note="Figure body 600 ink, updating on spring.value.">
          <Bleed>
            <DockedTotalBar label="Left to allocate" totalCents={5000} />
          </Bleed>
        </Demo>
        <Demo state="Over" note="The figure stays ink; a critical line and a full-width hatch carry the overshoot.">
          <Bleed>
            <DockedTotalBar label="Left to allocate" totalCents={-5000} overByCents={5000} />
          </Bleed>
        </Demo>
        <Demo state="Empty" note="Holds at R0,00 in ink-dim instead of disappearing.">
          <Bleed>
            <DockedTotalBar label="Left to allocate" totalCents={0} empty />
          </Bleed>
        </Demo>
      </Section>
    </>
  );
}
