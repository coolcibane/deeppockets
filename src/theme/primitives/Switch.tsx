import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { layout } from '../derived';
import { useReducedMotion, useTheme } from '../ThemeProvider';
import { MIN_HIT_TARGET } from '../tokens/size';
import { Press } from './Press';
import { Text } from './Text';

export interface SwitchProps {
  value: boolean;
  onValueChange?: (next: boolean) => void;
  label: string;
  /** "Every off state carries its consequence in the sub-line" — e.g. "Off — you will not be told" (§7.15). */
  subLine?: string;
  disabled?: boolean;
}

export function Switch({ value, onValueChange, label, subLine, disabled = false }: SwitchProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const { color, size, motion } = theme;
  const inset = (size.switch.height - size.knob) / 2;
  const progress = useSharedValue(value ? 1 : 0);

  // Knob travel and track colour cross on the same tick. Reduced: both change instantly.
  useEffect(() => {
    const target = value ? 1 : 0;
    progress.value = reduced
      ? target
      : withTiming(target, {
          duration: motion.duration.quick,
          easing: motion.easing.standard,
          reduceMotion: motion.reduceMotion,
        });
  }, [value, reduced, progress, motion]);

  const offTrack = disabled ? color.track : color.switchOffTrack;
  const onTrack = disabled ? color.track : color.violet;
  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [offTrack, onTrack]),
  }));
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: progress.value * size.switchTravel }] }));
  // Off, the knob keeps a hairline so it cannot vanish into a pale track.
  const knobBorder =
    !value && !disabled && color.border ? { borderWidth: theme.elevation.hairlineWidth, borderColor: color.border } : null;

  return (
    <Press
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange?.(!value)}
      style={{ minHeight: MIN_HIT_TARGET, flexDirection: 'row', alignItems: 'center', columnGap: layout.controlLabelGap }}
    >
      <View style={{ flex: 1 }}>
        <Text weight={600} color={disabled ? color.inkDim : color.ink}>
          {label}
        </Text>
        {subLine ? (
          <Text variant="meta" color={disabled ? color.inkDim : color.subLine}>
            {subLine}
          </Text>
        ) : null}
      </View>
      <Animated.View
        style={[
          { width: size.switch.width, height: size.switch.height, borderRadius: theme.radius.pill, padding: inset },
          trackStyle,
        ]}
      >
        <Animated.View
          style={[
            {
              width: size.knob,
              height: size.knob,
              borderRadius: theme.radius.pill,
              backgroundColor: disabled ? color.recessed : color.switchKnob,
            },
            knobBorder,
            knobStyle,
          ]}
        />
      </Animated.View>
    </Press>
  );
}
