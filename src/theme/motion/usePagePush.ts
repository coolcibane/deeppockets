import { useEffect } from 'react';
import { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { duration, easing, push, reduceMotion } from '../tokens/motion';

/** Behaviour 6 (§6.2). Reduced: crossfade, no translate; the dim still applies. */
export function usePagePush(pushed: boolean, width: number) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(pushed ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(pushed ? 1 : 0, { duration: duration.standard, easing: easing.standard, reduceMotion });
  }, [pushed, progress]);

  const incomingStyle = useAnimatedStyle(() =>
    reduced
      ? { opacity: progress.value, transform: [{ translateX: 0 }] }
      : { opacity: 1, transform: [{ translateX: interpolate(progress.value, [0, 1], [width, 0]) }] },
  );

  const outgoingStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [1, push.dim]),
    transform: [{ translateX: reduced ? 0 : interpolate(progress.value, [0, 1], [0, -width * push.parallax]) }],
  }));

  return { incomingStyle, outgoingStyle };
}
