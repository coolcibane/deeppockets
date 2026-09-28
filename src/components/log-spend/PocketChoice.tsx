/**
 * Choosing the pocket a spend comes out of.
 *
 * §7.2's row in its selected treatment — violet-line border on violet-tint,
 * "never a filled row" — which is the same treatment onboarding's pocket rows
 * use, so "chosen" looks like one thing throughout the app.
 *
 * A list rather than a picker or a sheet. There are between three and ten
 * pockets (BR-09) and the student knows which one they mean before they open
 * this screen; a control that hides nine of them behind a tap would be slower
 * for every spend in order to save the vertical space of a scroll.
 *
 * Each row states what is left in the pocket, because that is what decides
 * which one the spend should come out of, and a locked one says so before it
 * is picked rather than after the amount has been typed.
 */

import { View } from 'react-native';

import type { Pocket } from '@/domain/models/pocket';
import { calculatePocket } from '@/domain/rules/pocketCalculations';
import {
  Icon,
  PocketDisc,
  RowFrame,
  Text,
  formatMoney,
  layout,
  pocketIconName,
  spokenMoney,
  useTheme,
} from '@/theme';

export function PocketChoice({
  pocket,
  locked,
  chosen,
  onChoose,
}: {
  pocket: Pocket;
  /** FR5: non-essential, while an essential pocket is under a tenth (`isLockedIn`). */
  locked: boolean;
  chosen: boolean;
  onChoose: () => void;
}) {
  const theme = useTheme();
  const { remaining, over, overspend, unfunded } = calculatePocket(pocket);

  return (
    <RowFrame
      accessibilityLabel={`${pocket.name}, ${statusFor(pocket, locked)}${chosen ? '. Chosen' : ''}`}
      selected={chosen}
      unfunded={unfunded}
      onPress={onChoose}
    >
      {() => (
        <>
          <PocketDisc
            hue={pocket.colourIndex}
            icon={pocketIconName(pocket.iconKey)}
            muted={unfunded}
          />
          <View style={{ flex: 1, rowGap: theme.spacing.space1 }}>
            <Text variant="body" weight={600} numberOfLines={1}>
              {pocket.name}
            </Text>
            {over ? (
              <Text variant="meta" color={theme.color.critical} numeric>
                Over by {formatMoney(overspend.cents)}
              </Text>
            ) : unfunded ? null : (
              <Text variant="meta" color={theme.color.subLine} numeric>
                {formatMoney(remaining.cents)} left
              </Text>
            )}
          </View>
          {locked ? (
            // §8: the lock must be visible, not only in the screen-reader
            // label. It is the caution glyph in the caution colour, which is
            // the same tell the row carries on Home.
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                columnGap: layout.rowHealthGlyphGap,
              }}
            >
              <Icon name="triangle-alert" size="sm" color={theme.color.caution} />
              <Text variant="meta" color={theme.color.caution}>
                Locked
              </Text>
            </View>
          ) : null}
        </>
      )}
    </RowFrame>
  );
}

/** What the row says out loud, in the order §8 asks: name, amount, state. */
function statusFor(pocket: Pocket, locked: boolean): string {
  const { remaining, over, overspend, unfunded } = calculatePocket(pocket);
  if (unfunded) return 'nothing budgeted yet';
  if (over) return `over by ${spokenMoney(overspend.cents)}`;
  const left = `${spokenMoney(remaining.cents)} left`;
  return locked ? `${left}, locked` : left;
}
