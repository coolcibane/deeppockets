/**
 * One pocket on Allocate: what it is, and the control that changes its share.
 *
 * §7.2's row with a different trailing item — the stepper where a pocket row
 * carries a meter. The meter is deliberately gone: it draws the share of the
 * pocket still unspent, and on this screen the student is moving the figure
 * that meter is a fraction *of*. A bar that jumped every time the plus was
 * held would be reporting the denominator changing, which is not a thing
 * anybody is asking about while they split an allowance.
 *
 * The stepper is `control-sm` 36, which §4.3 allows "only inside a row or bar
 * that is itself ≥ 44 tall" — the `row` 68 this sits in. The row itself has no
 * press: the stepper is the target, and a row that both stepped and navigated
 * would take a tap meant for the minus and open a screen.
 */

import { View } from 'react-native';

import { Money } from '@/domain/money';
import type { Pocket } from '@/domain/models/pocket';
import { calculatePocket } from '@/domain/rules/pocketCalculations';
import {
  PocketDisc,
  RowFrame,
  Stepper,
  Text,
  formatMoney,
  pocketIconName,
  spokenMoney,
  useTheme,
} from '@/theme';

export function AllocateRow({
  pocket,
  amount,
  onChange,
}: {
  /** The pocket as the draft has it — its `allocated` is what the stepper shows. */
  pocket: Pocket;
  amount: Money;
  onChange: (next: Money) => void;
}) {
  const theme = useTheme();
  const { over, overspend } = calculatePocket(pocket);

  return (
    <RowFrame
      accessibilityLabel={`${pocket.name}, ${spokenMoney(amount.cents)} allocated`}
    >
      {() => (
        <>
          <PocketDisc hue={pocket.colourIndex} icon={pocketIconName(pocket.iconKey)} />
          <View style={{ flex: 1 }}>
            <Text variant="body" weight={600} numberOfLines={1}>
              {pocket.name}
            </Text>
            {over ? (
              // §7.2's over line, and the one thing on this screen that is a
              // consequence rather than a figure: allocating a pocket less
              // than it has already spent puts it in the red, and the student
              // has to be told that while the stepper is still under a thumb.
              <Text variant="meta" color={theme.color.critical} numeric>
                Over by {formatMoney(overspend.cents)}
              </Text>
            ) : (
              <Text variant="meta" color={theme.color.subLine}>
                {subLineFor(pocket)}
              </Text>
            )}
          </View>
          <Stepper
            kind="money"
            placement="row"
            value={amount.cents}
            onChange={(cents) => onChange(new Money(cents))}
          />
        </>
      )}
    </RowFrame>
  );
}

/**
 * What the student needs to know about this pocket before moving its figure.
 *
 * Spend first, because it is the floor an allocation should not go under, then
 * the carry-over, because it is money already in the pocket that the figure
 * beside it does not include. A pocket with neither says so plainly rather
 * than showing a blank line — the line is always drawn, so a row that gains
 * one does not change height.
 */
function subLineFor(pocket: Pocket): string {
  const parts: string[] = [];
  if (pocket.spent.isPositive) parts.push(`${formatMoney(pocket.spent.cents)} spent`);
  if (pocket.carriedIn.isPositive) {
    parts.push(`${formatMoney(pocket.carriedIn.cents)} carried in`);
  }
  return parts.length === 0 ? 'Nothing spent yet' : parts.join(' · ');
}
