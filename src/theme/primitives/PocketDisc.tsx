import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import type { PocketIconName } from '../tokens/pocketIdentity';
import { Icon } from './Icon';

export interface PocketDiscProps {
  /** Ramp index 0–9. */
  hue: number;
  icon: PocketIconName;
  /** md = disc-md 36 (rows, sheets); sm = disc-sm 28 (fields, chips, dense rows). */
  size?: 'md' | 'sm';
  /** Unfunded rows and disabled fields: the disc drops to track-pressed. */
  muted?: boolean;
}

/** A hue appears only as a filled disc with a glyph — never behind text in light mode (§2.5). */
export function PocketDisc({ hue, icon, size = 'md', muted = false }: PocketDiscProps) {
  const theme = useTheme();
  const diameter = size === 'md' ? theme.size.discMd : theme.size.discSm;
  const { fill, glyph } = muted
    ? { fill: theme.color.trackPressed, glyph: theme.color.mutedDiscGlyph }
    : theme.pocketColors(hue);

  return (
    <View
      style={{
        width: diameter,
        height: diameter,
        borderRadius: theme.radius.pill,
        backgroundColor: fill,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={size === 'md' ? 'md' : layout.discSmGlyph} color={glyph} />
    </View>
  );
}
