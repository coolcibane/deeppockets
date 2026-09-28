/**
 * The two rows Lists is made of, both on §7.2's `RowFrame`.
 *
 * A list row is the pocket it runs against (its §7.14 disc), the list's name
 * and total, and a sub-line — plus §7.2's own "Over by" line when the total
 * outruns what the pocket has left. No meter: the meter is the pocket's, and
 * it is on the list's detail screen, on the pocket's own row.
 *
 * An item row is §7.16's checkbox row: checked takes the selected treatment
 * and keeps full ink, with no strike-through, because a checked item is in the
 * trolley and still counts.
 */

import { View } from 'react-native';

import type { ListItem, ListSummary } from '@/db/lists';
import { lineTotal } from '@/domain/rules/shoppingList';
import {
  Checkbox,
  Money,
  PocketDisc,
  RowFrame,
  Text,
  formatMoney,
  layout,
  pocketIconName,
  spokenMoney,
  useTheme,
} from '@/theme';
import { doneSubLine, itemDetail, listSubLine, standingOf } from './listWords';

export function ListSummaryRow({ list, onPress }: { list: ListSummary; onPress: () => void }) {
  const theme = useTheme();
  const standing = standingOf(list);
  const over = list.loggedAt === null && standing.kind === 'pocket' && standing.against.isOver;

  return (
    <RowFrame
      accessibilityLabel={`${list.name}, ${spokenMoney(list.totals.total.cents)}, ${listSubLine(list)}${
        over && standing.kind === 'pocket' ? `, over by ${spokenMoney(standing.against.overBy.cents)}` : ''
      }`}
      onPress={onPress}
    >
      {() => (
        <>
          <PocketDisc
            hue={list.pocket.colourIndex}
            icon={pocketIconName(list.pocket.iconKey)}
            muted={standing.kind !== 'pocket'}
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: layout.inlineGap }}>
              <Text weight={600} numberOfLines={1} style={{ flex: 1 }}>
                {list.name}
              </Text>
              <Money amountCents={list.totals.total.cents} />
            </View>
            {over && standing.kind === 'pocket' ? (
              <Text variant="meta" color={theme.color.critical} numeric>
                Over by {formatMoney(standing.against.overBy.cents)}
              </Text>
            ) : null}
            <Text variant="meta" color={theme.color.subLine} numberOfLines={2}>
              {list.loggedAt === null ? listSubLine(list) : doneSubLine(list.pocket.name, list.loggedAt)}
            </Text>
          </View>
        </>
      )}
    </RowFrame>
  );
}

export function ListItemRow({
  item,
  onToggle,
  onPress,
}: {
  item: ListItem;
  /** Absent on a logged list: a record is read, not ticked. */
  onToggle?: (checked: boolean) => void;
  onPress?: () => void;
}) {
  const theme = useTheme();
  const total = lineTotal(item);

  return (
    <RowFrame
      accessibilityLabel={`${item.name}, ${itemDetail(item)}${item.checked ? ', in the trolley' : ''}`}
      onPress={onPress}
      selected={item.checked}
    >
      {() => (
        <>
          <Checkbox
            checked={item.checked}
            onChange={onToggle}
            accessibilityLabel={item.checked ? `Take ${item.name} out of the trolley` : `Put ${item.name} in the trolley`}
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', columnGap: layout.inlineGap }}>
              <Text weight={600} numberOfLines={2} style={{ flex: 1 }}>
                {item.name}
              </Text>
              {total === null ? null : <Money amountCents={total.cents} />}
            </View>
            <Text variant="meta" color={theme.color.subLine} numberOfLines={1}>
              {itemDetail(item)}
            </Text>
          </View>
        </>
      )}
    </RowFrame>
  );
}
