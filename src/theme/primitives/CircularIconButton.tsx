import { View } from 'react-native';

import { useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';

export interface CircularIconButtonProps {
  icon: IconName;
  accessibilityLabel: string;
  onPress?: () => void;
  /** `action`: violet-tint ground, violet glyph. `neutral`: sunken ground, ink-mute glyph (§7.19). */
  tone?: 'action' | 'neutral';
  /** `sm` = 36, `lg` = 52. */
  size?: 'sm' | 'lg';
  /** Renders the pressed state without a touch — for the kitchen sink. */
  forcePressed?: boolean;
}

export function CircularIconButton({
  icon,
  accessibilityLabel,
  onPress,
  tone = 'action',
  size = 'sm',
  forcePressed = false,
}: CircularIconButtonProps) {
  const theme = useTheme();
  const { color } = theme;
  const px = size === 'lg' ? theme.size.controlLg : theme.size.controlSm;

  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={Math.max(0, (MIN_HIT_TARGET - px) / 2)}
    >
      {({ pressed }) => {
        const down = pressed || forcePressed;
        const ground =
          tone === 'action'
            ? down
              ? color.violetTintPressed
              : color.violetTint
            : down
              ? color.recessedPressed
              : color.recessed;
        return (
          <View
            style={{
              width: px,
              height: px,
              borderRadius: theme.radius.pill,
              backgroundColor: ground,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={icon} size="lg" color={tone === 'action' ? color.violet : color.inkMute} />
          </View>
        );
      }}
    </Press>
  );
}
