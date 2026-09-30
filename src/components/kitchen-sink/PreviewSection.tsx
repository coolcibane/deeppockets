import type { ReactNode } from 'react';
import { View } from 'react-native';

import { SpendPreviewCard } from '@/components/log-spend';
import { AllowancePeriod } from '@/domain/dates';
import { Money } from '@/domain/money';
import { Pocket } from '@/domain/models/pocket';
import { previewSpend } from '@/domain/rules/spendPreview';
import { ChangeRow, Surface, Text, formatMoney, useTheme } from '@/theme';

import { Demo, Section } from './parts';

// Illustrative figures: October 2026 seen on the 28th, nine days to payday counting today.
const PERIOD = new AllowancePeriod(new Date(2026, 9, 2), new Date(2026, 10, 5));
const AS_OF = new Date(2026, 9, 28);

function pocket(name: string, colourIndex: number, allocatedRands: number, spentRands: number, isEssential = false) {
  return new Pocket({
    pocketId: `ks-${name}`,
    templateId: `ks-tpl-${name}`,
    name,
    isEssential,
    colourIndex,
    displayOrder: colourIndex,
    allocated: Money.rands(allocatedRands),
    spent: Money.rands(spentRands),
  });
}

function month(groceriesSpent = 400, transportSpent = 0, othersSpent = 0): Pocket[] {
  return [
    pocket('Groceries', 0, 1000, groceriesSpent, true),
    pocket('Transport', 3, 500, transportSpent, true),
    pocket('Social', 1, 200, 80),
    pocket('Takeaways', 2, 300, othersSpent),
  ];
}

/** The rule's own answer for a spend, exactly as Log spend draws it. */
function Preview({ pockets, from, rands }: { pockets: Pocket[]; from: string; rands: number }) {
  const chosen = pockets.find((entry) => entry.name === from) ?? null;
  const preview = previewSpend({ pocket: chosen, amount: Money.rands(rands), allPockets: pockets, period: PERIOD, asOf: AS_OF });
  return preview === null ? null : <SpendPreviewCard preview={preview} />;
}

export function PreviewSection() {
  const theme = useTheme();
  const column = (children: ReactNode) => (
    <Surface radius={theme.radius.card} style={{ overflow: 'hidden' }}>
      {children}
    </Surface>
  );

  return (
    <Section title="7.27 · 7.33 Spend preview and change row">
      <Demo
        state="Change row · before → after, with the pocket's meter"
        note="Label meta ink-mute; before body 400 ink-dim, then arrow-right, then after body 600 ink. The after figure stays ink though it is lower — the row states the change and does not judge it. The meter is the pocket's, at the after level."
      >
        {column(
          <>
            <ChangeRow first label="Social" before={12000} after={4000} meter={{ level: 0.2, health: 'caution' }} />
            <ChangeRow label="Per day" before={16888} after={16000} />
          </>,
        )}
      </Demo>

      <Demo state="Change row · one fact" note="A row with a label only states it in words, as the gate's card does.">
        {column(<ChangeRow first label={`Groceries has ${formatMoney(3000)} left`} />)}
      </Demo>

      <Demo state="Preview · a spend that fits" note="R80,00 from Social: no alert, the pocket and the per-day figure before → after (floored, the hero's rule).">
        <Preview pockets={month()} from="Social" rands={80} />
      </Demo>

      <Demo
        state="Preview · more than the pocket has"
        note="The alert names the shortfall; the after figure stops at R0,00, and the meter shows the pocket spent out — the transfer leaves it at exactly nothing."
      >
        <Preview pockets={month()} from="Social" rands={200} />
      </Demo>

      <Demo state="Preview · nothing can fund it" note="No other pocket has a surplus, so the alert says so.">
        <Preview pockets={month(800, 400, 240)} from="Social" rands={200} />
      </Demo>

      <Demo state="Preview · a locked pocket" note="Groceries is under a tenth, so Social is locked: consent, and the essential pocket at risk named first.">
        <Preview pockets={month(950)} from="Social" rands={50} />
      </Demo>

      <Demo state="Preview · several at risk" note="Counted, as Home's alert counts them.">
        <Preview pockets={month(950, 480)} from="Social" rands={20} />
      </Demo>

      <Demo
        state="Preview · a spend that would lock the others"
        note="R80,00 from Groceries takes it under a tenth: the Home lock alert, in the conditional. Where a transfer is needed too, the transfer's alert shows instead."
      >
        <Preview pockets={month(850)} from="Groceries" rands={80} />
      </Demo>

      <Demo state="Preview · no amount" note="Empty or zero: nothing is drawn.">
        <View>
          <Preview pockets={month()} from="Social" rands={0} />
          <Text variant="meta" color={theme.color.inkMute}>
            (Nothing above this line.)
          </Text>
        </View>
      </Demo>
    </Section>
  );
}
