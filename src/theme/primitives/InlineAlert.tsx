import { View } from 'react-native';

import { layout } from '../derived';
import { useTheme } from '../ThemeProvider';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Surface } from './Surface';
import { Text } from './Text';

export type AlertFlavour = 'informational' | 'caution' | 'critical';

const GLYPH: Record<AlertFlavour, IconName> = {
  informational: 'info',
  caution: 'triangle-alert',
  critical: 'triangle-alert',
};

export interface InlineAlertProps {
  flavour: AlertFlavour;
  title: string;
  /** Names a number the student can check. The figure inside is never coloured. */
  message: string;
  /** At most one — ideally the fix itself, e.g. "Move R310". */
  action?: { label: string; onPress?: () => void };
}

/** §7.11 — raised + hairline + radius-chip, always. No tinted grounds: the glyph alone carries the flavour. */
export function InlineAlert({ flavour, title, message, action }: InlineAlertProps) {
  const theme = useTheme();
  const { color } = theme;

  return (
    <Surface radius={theme.radius.chip} style={{ padding: layout.cardPadding, flexDirection: 'row', columnGap: layout.leadingGap }}>
      <View style={{ height: theme.type.body.lineHeight, justifyContent: 'center' }}>
        <Icon
          name={GLYPH[flavour]}
          size="md"
          color={flavour === 'informational' ? color.inkMute : color[flavour]}
        />
      </View>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <Text weight={600}>{title}</Text>
        <Text variant="meta" color={color.inkMute}>
          {message}
        </Text>
        {action ? <Button tier="quiet" size="sm" label={action.label} onPress={action.onPress} /> : null}
      </View>
    </Surface>
  );
}
