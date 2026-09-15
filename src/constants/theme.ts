import { Platform } from 'react-native';

/**
 * How much of the bottom of a tab screen the native tab bar covers. It overlays
 * content rather than taking layout space, so a scrolling screen adds this to
 * its own bottom padding.
 */
export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
