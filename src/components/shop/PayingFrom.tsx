/**
 * "Paying from Groceries" — the pocket Shop ranks against (FR8).
 *
 * `rankOffers` has always had a budget-fit term (a quarter of the score) that
 * scores a buy against what is left in a pocket, and Shop never gave it a
 * pocket, so it never ran. This is where the pocket comes from.
 *
 * One §7.12 chip under the search field, selected, naming the pocket. Tapping
 * it reveals the month's pockets as chips in place, the way the cap reveals
 * its field; choosing one closes the row and re-ranks. Not a sheet, for the
 * cap's reason: Shop is a tab, and a sheet there dims the screen and leaves
 * the tab bar lit.
 */

import { useState } from 'react';
import { View } from 'react-native';

import type { Pocket } from '@/domain/models/pocket';
import { FilterChip, Text, useTheme } from '@/theme';

export function PayingFrom({
  pockets,
  paying,
  onChoose,
}: {
  pockets: readonly Pocket[];
  paying: Pocket | null;
  onChoose: (pocket: Pocket) => void;
}) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  if (paying === null) return null;

  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space2 }}>
        <FilterChip label={`Paying from ${paying.name}`} selected onPress={() => setOpen((was) => !was)} />
      </View>
      {open ? (
        <>
          <Text variant="meta" color={theme.color.inkMute}>
            Results are ranked by what each costs against what this pocket has left.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.space2 }}>
            {pockets.map((pocket) => (
              <FilterChip
                key={pocket.templateId}
                label={pocket.name}
                selected={pocket.templateId === paying.templateId}
                onPress={() => {
                  setOpen(false);
                  onChoose(pocket);
                }}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}
