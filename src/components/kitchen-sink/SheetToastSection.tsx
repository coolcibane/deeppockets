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
import { Bleed, DEMO_FRAME_HEIGHT, Demo, Frame, Section, SlotSwap } from './parts';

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
                <PocketRow {...KOTS} overByCents={12040} />
                <Button label="Open sheet" onPress={() => setSheetOpen(true)} />
              </View>
            </BottomSheetHost>
          </Frame>
        </Demo>
      </Section>

      <Section title="7.8 Toast · docked slot">
        <Demo
          state={homeToast === 'failure' ? 'Failure' : 'Success'}
          note="Takes the tab bar's footprint. Success drains for 6s and pauses while touched; both affected rows hold the selected treatment. Failure waits: no drain, no auto-dismiss."
        >
          <Frame height={DEMO_FRAME_HEIGHT / 2}>
            <View style={{ flex: 1, backgroundColor: theme.color.background }}>
              <View style={{ flex: 1, padding: theme.spacing.space4, rowGap: theme.spacing.space2 }}>
                <PocketRow {...SAVINGS} selected={confirmed} />
                <PocketRow {...GROCERIES} selected={confirmed} />
              </View>
              <SlotSwap
                base={<TabBar active={tab} onChange={setTab} />}
                toast={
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
                }
              />
            </View>
          </Frame>
          <Button tier="secondary" label="Show success" onPress={() => showHomeToast('success')} />
          <Button tier="secondary" label="Show failure" onPress={() => showHomeToast('failure')} />
        </Demo>

        <Demo
          state="Docked slot on Allocate — confirm wins"
          note="The live total owns the slot until a write lands; the toast takes it for 6s and the total returns underneath. They never stack."
        >
          <Frame height={DEMO_FRAME_HEIGHT / 4}>
            <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: theme.color.background }}>
              <SlotSwap
                base={<DockedTotalBar label="Left to allocate" totalCents={5000} />}
                toast={
                  <Toast
                    key={allocateToastKey}
                    visible={allocateToast}
                    kind="success"
                    message={`Moved ${formatMoney(5000)} to Data`}
                    action={{ label: 'Undo', onPress: () => setAllocateToast(false) }}
                    onExpire={() => setAllocateToast(false)}
                  />
                }
              />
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
        <Demo state="Active · each slot" note="Active: violet glyph and label at 600. Inactive: ink-dim at 500. No pill, no travel.">
          {TABS.map((key) => (
            <Bleed key={key}>
              <TabBar active={key} />
            </Bleed>
          ))}
        </Demo>

        <Demo state="Pressed" note="Ink glyph, no ground.">
          <Bleed>
            <TabBar active="home" forcePressed="shop" />
          </Bleed>
        </Demo>

        <Demo state="Tab change — behaviour 5 · try it" note="A crossfade between a dim and a violet copy over 130ms. Reduced: instant.">
          <Bleed>
            <TabBar active={tab} onChange={setTab} />
          </Bleed>
        </Demo>

        <Demo state="Replaced" note="While a toast shows, the island's footprint is the toast's.">
          <Bleed>
            <SlotSwap
              base={<TabBar active="home" />}
              toast={<Toast visible kind="failure" message="Nothing moved — you’re offline" action={{ label: 'Try again' }} />}
            />
          </Bleed>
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
