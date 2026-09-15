import { Pressable } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { formatMoneyParts } from '../tokens/typography';
import { MIN_HIT_TARGET } from '../tokens/size';
import { Text } from './Text';

export interface CapPillProps {
  /** Unset reads "Set cap". */
  capCents?: number;
  onPress?: () => void;
}

/** §7.19 — docked inside the Shop search field's right edge. The cap sorts and explains; it never blocks or hides a result. */
export function CapPill({ capCents, onPress }: CapPillProps) {
  const theme = useTheme();
  const { color } = theme;
  const set = capCents !== undefined;
  const slop = (MIN_HIT_TARGET - theme.size.controlSm) / 2;
  // The doc writes the cap as whole rands: "Cap R35".
  const { prefix, rand } = formatMoneyParts(capCents ?? 0);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={set ? `Cap ${rand} rand` : 'Set cap'}
      onPress={onPress}
      hitSlop={{ top: slop, bottom: slop }}
      style={{
        height: theme.size.controlSm,
        paddingHorizontal: layout.pillPaddingX,
        borderRadius: theme.radius.pill,
        backgroundColor: set ? color.recessed : color.violetTint,
        justifyContent: 'center',
      }}
    >
      <Text variant="meta" weight={600} color={set ? color.ink : color.onVioletTint} numeric={set}>
        {set ? `Cap ${prefix}${rand}` : 'Set cap'}
      </Text>
    </Pressable>
  );
}
