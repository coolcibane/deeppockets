/**
 * Log spend's preview (§7.27, §7.33, added 2026-09-30): what the spend would
 * do, live, under the amount and the pocket, before anything is saved.
 *
 * It draws `previewSpend` and decides nothing: the figures, the one alert and
 * which rows there are all come from the rule, which reads what the gate
 * reads. It is read-only — nothing here writes, and a spend that needs an
 * override still goes through the gate and the PIN, because the primary
 * button still asks `authoriseSpend` (BR-05).
 *
 * The card borrows the gate's own words: titled "What this costs the rest of
 * the month" and closed with "Nothing has been spent or moved yet." Above it,
 * at most one §7.11 caution alert. It replaces the alert Log spend used to
 * draw above the pocket list: one alert, where the consequences are.
 *
 * Tone: the preview states consequences and never judges them — no colour on
 * a figure, no advice.
 */

import { View } from 'react-native';

import { calculatePocket } from '@/domain/rules/pocketCalculations';
import type { AtRiskLine, PreviewAlert, SpendPreview } from '@/domain/rules/spendPreview';
import { ChangeRow, InlineAlert, Surface, Text, formatMoney, layout, useTheme } from '@/theme';

export function SpendPreviewCard({ preview }: { preview: SpendPreview }) {
  const theme = useTheme();
  const after = calculatePocket(preview.pocket.afterPocket);
  const atRisk = preview.atRisk === null ? null : atRiskWords(preview.atRisk);

  return (
    <View style={{ rowGap: theme.spacing.space4 }}>
      {preview.alert === null ? null : <PreviewAlertView alert={preview.alert} />}

      <Surface radius={theme.radius.card} style={{ paddingVertical: layout.cardPadding, rowGap: theme.spacing.space3 }}>
        <Text variant="heading" style={{ paddingHorizontal: layout.cardPadding }}>
          What this costs the rest of the month
        </Text>
        <View>
          {atRisk === null ? null : <ChangeRow label={atRisk} first />}
          <ChangeRow
            first={atRisk === null}
            label={preview.pocket.name}
            before={preview.pocket.before.cents}
            after={preview.pocket.after.cents}
            meter={{ level: after.level, health: after.health, over: after.over, spentOut: after.spentOut }}
          />
          <ChangeRow label="Per day" before={preview.perDay.before.cents} after={preview.perDay.after.cents} />
        </View>
        <Text variant="meta" color={theme.color.subLine} style={{ paddingHorizontal: layout.cardPadding }}>
          Nothing has been spent or moved yet.
        </Text>
      </Surface>
    </View>
  );
}

/** As the gate names one ("Groceries has R30,00 left"), and as Home counts several. */
function atRiskWords(line: AtRiskLine): string {
  if (line.kind === 'several') return `${line.count} essential pockets are under a tenth`;
  return line.remaining.isNegative
    ? `${line.name} has ${formatMoney(line.remaining.negate().cents)} over`
    : `${line.name} has ${formatMoney(line.remaining.cents)} left`;
}

function PreviewAlertView({ alert }: { alert: PreviewAlert }) {
  switch (alert.kind) {
    case 'transfer':
      return (
        <InlineAlert
          flavour="caution"
          title={`${formatMoney(alert.shortfall.cents)} more than ${alert.pocketName} has`}
          message={
            alert.hasNoSources
              ? 'No other pocket has enough to spare. Adjust the split before spending this.'
              : 'Where does the rest come from?'
          }
        />
      );
    case 'consent':
      return (
        <InlineAlert flavour="caution" title={`${alert.pocketName} is locked`} message={`Spend it from ${alert.pocketName}?`} />
      );
    case 'wouldLock':
      return (
        <InlineAlert
          flavour="caution"
          title={
            alert.lockCount === 1
              ? 'Your non-essential pocket would lock'
              : `${alert.lockCount} non-essential pockets would lock`
          }
          message={`${alert.essentialName} would have ${formatMoney(alert.essentialLeft.cents)} left, under a tenth, so spending from the others takes your OK until it is topped up.`}
        />
      );
  }
}
