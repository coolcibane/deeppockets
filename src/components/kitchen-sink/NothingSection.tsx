import { View } from 'react-native';

import {
  Button,
  DockedTotalBar,
  Hero,
  InlineAlert,
  NothingState,
  ShopResultRow,
  SyncPill,
  formatMoney,
  useTheme,
} from '@/theme';

import { Bleed, DEMO_FRAME_HEIGHT, Demo, Frame, Section } from './parts';

const PRICES_ERROR = {
  icon: 'wifi-off',
  title: 'Prices didn’t refresh',
  message: 'You’re offline, so Shop is showing prices from 14:02.',
  action: { label: 'Check prices again' },
} as const;

export function NothingSection() {
  const theme = useTheme();

  return (
    <>
      <Section title="7.10 Nothing-states">
        <Demo
          state="Empty — owns the area"
          note="No border. Chrome that will return stays and greys out — the total holds at R0,00, Clear disables."
        >
          <NothingState
            variant="empty"
            icon="piggy-bank"
            title="No pockets yet"
            message="Split your allowance so every rand has a job."
            action={{ label: 'First pocket' }}
          />
          <Button tier="quiet" label="Clear" disabled />
          <Bleed>
            <DockedTotalBar label="Allocated" totalCents={0} empty />
          </Bleed>
        </Demo>

        <Demo
          state="Error — inline card"
          note="Raised + hairline + radius-card, keeping the UI around it alive. In dark, the one place a rule outline returns."
        >
          <NothingState variant="error" {...PRICES_ERROR} />
        </Demo>

        <Demo state="Stale but cached" note="Cached content stays at full ink under the card — greying it would say it is wrong.">
          <SyncPill state="offline" label="Offline · 2 h" />
          <NothingState variant="error" {...PRICES_ERROR} />
          <ShopResultRow
            unitPriceCents={1850}
            unit="/L"
            shelfPriceCents={3699}
            detail="Clover full cream · 2 L · Checkers Hatfield"
            reason="Cheapest per litre within 2 km"
          />
        </Demo>

        <Demo
          state="Hero-bearing empty"
          note="The hero stays and re-labels — the money exists. Dark's naked hero re-labels too."
        >
          <Hero
            overLabel="Unallocated"
            amountCents={300000}
            subLine="Payday landed · nothing in pockets yet"
            level={0}
            health="healthy"
          />
        </Demo>

        <Demo
          state="Full screen — earned once"
          note="Shop's cold start: there is no catalogue to lay a card over. The second action goes somewhere that works."
        >
          <Frame height={(DEMO_FRAME_HEIGHT * 2) / 3}>
            <View style={{ flex: 1, padding: theme.spacing.space4, backgroundColor: theme.color.background }}>
              <NothingState
                variant="fullScreen"
                icon="shopping-basket"
                title="Shop needs its catalogue"
                message="One download on Wi-Fi, then prices work offline."
                action={{ label: 'Download catalogue' }}
                secondaryAction={{ label: 'Go to Lists' }}
              />
            </View>
          </Frame>
        </Demo>
      </Section>

      <Section title="7.11 Inline alert">
        <Demo state="Informational · no action" note="At most one action, so none is allowed: there is nothing to fix here.">
          <InlineAlert flavour="informational" title="Payday in 9 days" message={`${formatMoney(300000)} arrives on the 25th.`} />
        </Demo>
        <Demo state="Caution" note="The figure inside the sentence is never coloured; the action is the fix.">
          <InlineAlert
            flavour="caution"
            title="Groceries is running low"
            message={`${formatMoney(8420)} left for 9 days.`}
            action={{ label: `Move ${formatMoney(31000)}` }}
          />
        </Demo>
        <Demo state="Caution · no action" note="The glyph still carries the flavour when there is no fix to offer.">
          <InlineAlert
            flavour="caution"
            title="Prices are from Friday"
            message="Shop hasn't refreshed in 3 days. Totals may be a few rand out."
          />
        </Demo>
        <Demo state="Critical">
          <InlineAlert
            flavour="critical"
            title="Kots is over"
            message={`Over by ${formatMoney(12040)} since Friday.`}
            action={{ label: `Move ${formatMoney(12040)}` }}
          />
        </Demo>
      </Section>
    </>
  );
}
