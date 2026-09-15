import { useEffect } from 'react';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { duration, easing, reduceMotion } from '../tokens/motion';

/** Behaviour 5 (§6.2): cross the opacity of a dim and a violet copy of the same tab. Reduced: instant swap. */
export function useTabCrossfade(active: boolean) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(active ? 1 : 0);

  useEffect(() => {
    const target = active ? 1 : 0;
    progress.value = reduced
      ? target
      : withTiming(target, { duration: duration.quick, easing: easing.standard, reduceMotion });
  }, [active, reduced, progress]);

  const activeStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const inactiveStyle = useAnimatedStyle(() => ({ opacity: 1 - progress.value }));

  return { activeStyle, inactiveStyle };
}
