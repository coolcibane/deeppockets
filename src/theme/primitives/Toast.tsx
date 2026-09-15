import Animated from 'react-native-reanimated';

import { layout } from '../derived';
import { useToastMotion } from '../motion/useToastMotion';
import { useTheme } from '../ThemeProvider';
import { Button } from './Button';
import { DockedBarSurface } from './DockedBar';
import { Text } from './Text';

export interface ToastProps {
  visible: boolean;
  /** success drains for 6s and pauses on touch; failure waits — no drain, no auto-dismiss. */
  kind: 'success' | 'failure';
  /** Failure says what did not happen first: "Nothing moved — you're offline". */
  message: string;
  /** "Undo" on success, "Try again" on failure — same slot. */
  action: { label: string; onPress?: () => void };
  onExpire?: () => void;
}

/**
 * §7.8 — takes the tab island's footprint; above nothing, below nothing, no
 * shadow. While it shows, the two affected rows hold the selected treatment
 * (that pairing is the owning screen's job).
 */
export function Toast({ visible, kind, message, action, onExpire }: ToastProps) {
  const theme = useTheme();
  const drains = kind === 'success';
  const { style, drainStyle, pauseDrain, resumeDrain } = useToastMotion(visible, { drains, onExpire });

  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      onTouchStart={pauseDrain}
      onTouchEnd={resumeDrain}
      onTouchCancel={resumeDrain}
      style={[{ pointerEvents: visible ? 'auto' : 'none' }, style]}
    >
      <DockedBarSurface style={{ flexDirection: 'row', alignItems: 'center', columnGap: layout.inlineGap }}>
        <Text weight={600} numberOfLines={1} style={{ flex: 1 }}>
          {message}
        </Text>
        <Button tier="quiet" size={layout.barActionSize} label={action.label} onPress={action.onPress} />
        {drains ? (
          <Animated.View
            style={[
              {
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: theme.size.timerTrack,
                backgroundColor: theme.color.violet,
              },
              drainStyle,
            ]}
          />
        ) : null}
      </DockedBarSurface>
    </Animated.View>
  );
}
