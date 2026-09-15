import { Image, type ImageProps } from 'expo-image';
import { View } from 'react-native';

import { useTheme } from '../ThemeProvider';
import { Icon } from './Icon';

export interface AvatarProps {
  source?: ImageProps['source'];
  accessibilityLabel: string;
}

/** §7.19 — `control-lg` circle. Fallback is a person glyph on sunken, "never initials on a hue". */
export function Avatar({ source, accessibilityLabel }: AvatarProps) {
  const theme = useTheme();
  const shape = { width: theme.size.controlLg, height: theme.size.controlLg, borderRadius: theme.radius.pill };

  if (source) {
    return <Image source={source} style={shape} accessibilityLabel={accessibilityLabel} />;
  }
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[shape, { backgroundColor: theme.color.recessed, alignItems: 'center', justifyContent: 'center' }]}
    >
      <Icon name="user" size="xl" color={theme.color.inkMute} />
    </View>
  );
}
