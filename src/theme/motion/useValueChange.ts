import { useEffect, useRef } from 'react';
import { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { duration, easing, reduceMotion, spring } from '../tokens/motion';

/**
 * Behaviour 2 (§6.2). One node, never per-digit, anchored left so the R stays put.
 * Opacity 0.5 → 1 in both variants — §6: under reduce-motion "opacity and duration stay"; only the scale drops.
 */
export function useValueChangeAnimation(value: number | string) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const previous = useRef(value);

  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    opacity.value = withSequence(
      reduceMotion,
      withTiming(0.5, { duration: 0, reduceMotion }),
      withTiming(1, { duration: duration.quick, easing: easing.standard, reduceMotion }),
    );
    if (reduced) return;
    scale.value = withSequence(
      reduceMotion,
      withTiming(0.94, { duration: 0, reduceMotion }),
      withSpring(1, { ...spring.value, reduceMotion }),
    );
  }, [value, reduced, scale, opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
    transformOrigin: 'left',
  }));

  return { style };
}
