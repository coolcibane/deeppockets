/**
 * The rows Profile is made of — each a §7.2 setting row or a variant of one,
 * all on `RowFrame`, so they share its 68 height, card radius and pressed
 * treatment. Nothing here adds a value (§1 rule 7).
 */

import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { Pocket } from '@/domain/models/pocket';
import {
  Icon,
  PocketDisc,
  RowFrame,
  Surface,
  Text,
  layout,
  pocketIconName,
  useTheme,
} from '@/theme';

/**
 * A setting row that states a fact and goes nowhere: label and value, and no
 * chevron, because a chevron promises somewhere to go. Payday is one — it is
 * the first Friday, and there is nothing to set (§7.18).
 */
export function InfoRow({ label, value }: { label: string; value: string }) {
  const theme = useTheme();
  return (
    <RowFrame accessibilityLabel={`${label}, ${value}`}>
      {() => (
        <>
          <Text weight={600} numberOfLines={1}>
            {label}
          </Text>
          <Text
            variant="meta"
            color={theme.color.inkDim}
            numberOfLines={2}
            style={{ flex: 1, textAlign: 'right' }}
          >
            {value}
          </Text>
        </>
      )}
    </RowFrame>
  );
}

/**
 * A pocket as configuration: its §7.14 disc and name, what it is set to do,
 * and a chevron to change it. No figure and no meter — this is the pocket's
 * settings, not its month, and a meter here would be a second place its health
 * is drawn. A retired pocket's disc drops to `track-pressed` like an unfunded
 * one (§7.2), because it too has nothing this month to be.
 */
export function TemplateRow({
  pocket,
  value,
  retired = false,
  onPress,
}: {
  pocket: Pocket;
  value: string;
  retired?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <RowFrame accessibilityLabel={`${pocket.name}, ${value}`} onPress={onPress}>
      {() => (
        <>
          <PocketDisc hue={pocket.colourIndex} icon={pocketIconName(pocket.iconKey)} muted={retired} />
          <View style={{ flex: 1 }}>
            <Text weight={600} numberOfLines={1} color={retired ? theme.color.inkDim : theme.color.ink}>
              {pocket.name}
            </Text>
            <Text variant="meta" color={theme.color.subLine} numberOfLines={1}>
              {value}
            </Text>
          </View>
          <Icon name="chevron-right" size="lg" color={theme.color.settingChevron} />
        </>
      )}
    </RowFrame>
  );
}

/**
 * A control that is its own row — a switch, a segmented control — on the same
 * card as the rows around it. `Switch` and `SegmentedControl` are drawn bare
 * by their primitives; this gives them the row's ground and padding so a
 * section reads as one list rather than a list with loose controls in it.
 */
export function ControlRow({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return (
    <Surface
      radius={theme.radius.card}
      style={{
        minHeight: theme.size.row,
        padding: theme.spacing.space3,
        justifyContent: 'center',
        rowGap: layout.fieldStackGap,
      }}
    >
      {children}
    </Surface>
  );
}

/** A §3.1 `label` over the rows it heads, with the list's own gap. */
export function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View style={{ rowGap: theme.spacing.space2 }}>
      <Text variant="label">{title}</Text>
      {children}
    </View>
  );
}
