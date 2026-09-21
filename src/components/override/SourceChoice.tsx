/**
 * One pocket offered as the source of an override.
 *
 * §7.2's row in the selected treatment, the same one Log spend's pocket list
 * uses — choosing where money comes from and choosing where it goes should not
 * look like two different kinds of choice.
 *
 * What it shows is the surplus rather than the balance, because that is what
 * `surplusPocketsFrom` offers and what the transfer is limited by: only
 * healthy pockets appear at all, "taking money out of one that is itself close
 * to the line just moves the problem".
 *
 * A pocket without enough is drawn and disabled rather than left out. It is
 * money the student has, and a list that silently omits their second-richest
 * pocket invites the question the row answers — greyed in place with the
 * shortfall said out loud (§1: nothing that will come back is allowed to
 * disappear).
 */

import { View } from 'react-native';

import type { Money } from '@/domain/money';
import type { SurplusPocket } from '@/domain/rules/spendAuthorisation';
import {
  PocketDisc,
  RowFrame,
  Text,
  formatMoney,
  pocketIconName,
  spokenMoney,
  useTheme,
} from '@/theme';

export function SourceChoice({
  source,
  iconKey,
  chosen,
  enough,
  onChoose,
}: {
  source: SurplusPocket;
  /**
   * The pocket's own glyph, from §7.14's contract.
   *
   * Passed in because a `SurplusPocket` carries a name, a hue and an amount
   * but no glyph — it is a funding candidate, not a pocket being listed. The
   * screen has the pockets, so it supplies it: falling back to the contract's
   * first glyph here would draw a shopping basket on every source, which is a
   * real identity and would be the wrong one.
   */
  iconKey: string;
  chosen: boolean;
  /** Whether its surplus covers the spend. */
  enough: boolean;
  onChoose: () => void;
}) {
  const theme = useTheme();

  return (
    <RowFrame
      accessibilityLabel={`${source.name}, ${spokenMoney(source.surplus.cents)} spare${
        enough ? '' : ', not enough'
      }${chosen ? '. Chosen' : ''}`}
      selected={chosen}
      onPress={enough ? onChoose : undefined}
    >
      {() => (
        <>
          <PocketDisc
            hue={source.colourIndex}
            icon={pocketIconName(iconKey)}
            muted={!enough}
          />
          <View style={{ flex: 1, rowGap: theme.spacing.space1 }}>
            <Text
              variant="body"
              weight={600}
              numberOfLines={1}
              color={enough ? undefined : theme.color.inkDim}
            >
              {source.name}
            </Text>
            <Text
              variant="meta"
              color={enough ? theme.color.subLine : theme.color.inkDim}
              numeric
            >
              {formatMoney(source.surplus.cents)} spare
            </Text>
          </View>
          {enough ? null : (
            <Text variant="meta" color={theme.color.inkDim}>
              Not enough
            </Text>
          )}
        </>
      )}
    </RowFrame>
  );
}

/** Whether a candidate can cover the spend — the one rule the row draws from. */
export function covers(source: SurplusPocket, amount: Money): boolean {
  return source.surplus.gte(amount);
}
