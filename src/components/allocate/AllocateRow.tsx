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
 *
 * # The figure is typed as well as pressed
 *
 * At R50 a press, moving R270 is twenty-seven taps, so the figure between the
 * buttons is editable: it opens §7.5's cents-first pad, and the buttons stay
 * for nudging. Both paths leave through the same `onChange`, so the ceiling
 * and BR-01 cannot end up applying to one and not the other.
 *
 * # Only one line ever changes
 *
 * The sub-line is drawn whatever happens, and three things compete for it: a
 * figure past the ceiling, a pocket allocated under what it has already spent,
 * and the ordinary spend-and-carry-over line. They take it in that order —
 * the ceiling first because it is the one that stops the save — and because it
 * is one line either way, the row is the same height typed, stepped or at
 * rest. There is no helper line under a row and this does not grow one.
 */

import { View } from 'react-native';

import { Money } from '@/domain/money';
import type { Pocket } from '@/domain/models/pocket';
import { calculatePocket } from '@/domain/rules/pocketCalculations';
import { overshootFailure } from './allocationDraft';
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
  ceiling,
  reportCeiling,
  onChange,
}: {
  /** The pocket as the draft has it — its `allocated` is what the stepper shows. */
  pocket: Pocket;
  amount: Money;
  /** The most this pocket can hold before BR-01 fails, from `ceilingFor`. */
  ceiling: Money;
  /**
   * Whether this is the row that reports the overshoot.
   *
   * Past the total every row's figure is over its own ceiling by the same
   * amount — any of them could come down — so lighting all of them up would
   * put one sentence on screen ten times and still not say which figure to
   * change. The screen names the row the student last moved, which is the one
   * they are looking at and the only one they have an opinion about. The
   * others stay calm; the docked bar and the alert are still reporting the
   * split as a whole, and the save is still refused.
   */
  reportCeiling: boolean;
  onChange: (next: Money) => void;
}) {
  const theme = useTheme();
  const { over, overspend } = calculatePocket(pocket);
  const breach = reportCeiling ? overshootFailure(amount, ceiling) : null;

  return (
    <RowFrame
      accessibilityLabel={
        breach
          ? `${pocket.name}, ${spokenMoney(amount.cents)} allocated. ${breach.message}`
          : `${pocket.name}, ${spokenMoney(amount.cents)} allocated`
      }
    >
      {() => (
        <>
          <PocketDisc hue={pocket.colourIndex} icon={pocketIconName(pocket.iconKey)} />
          <View style={{ flex: 1 }}>
            <Text variant="body" weight={600} numberOfLines={1}>
              {pocket.name}
            </Text>
            {breach ? (
              // BR-01's own sentence, from the same `AllocationFailure` the
              // alert and the refused save read — so the row beside the figure
              // and the bar under it cannot word the rule differently.
              <Text variant="meta" color={theme.color.critical} numeric>
                {breach.message}
              </Text>
            ) : over ? (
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
            editable
            label={pocket.name}
            // Width for the biggest figure this pocket may hold, so the minus
            // stays where the thumb left it while the cents fill from the
            // right. Past the ceiling there is nothing left to reserve for, so
            // the figure itself sets the floor.
            reserveCents={Math.max(0, ceiling.cents, amount.cents)}
            error={breach !== null}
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
