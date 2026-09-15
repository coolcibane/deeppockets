import { useEffect, useRef } from 'react';
import {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { component, duration, easing, reduceMotion } from '../tokens/motion';

const PULSE_LOW = 0.55;
// "0 → 900ms pulse … At 900ms the skeleton fades out" (§6.2): the handoff never comes before two pulses.
const HANDOFF_MS = component.skeletonPulseMs * 2;

/** Behaviour 4 (§6.2). Reduced: no pulse, no scale — the skeleton holds still, then crossfades. */
export function useSkeletonReveal(loaded: boolean) {
  const reduced = useReducedMotion();
  const shownAt = useRef(Date.now());
  const skeletonOpacity = useSharedValue(loaded ? 0 : 1);
  const contentOpacity = useSharedValue(loaded ? 1 : 0);
  const contentScale = useSharedValue(loaded || reduced ? 1 : 0.98);

  useEffect(() => {
    if (loaded) return;
    shownAt.current = Date.now();
    contentOpacity.value = 0;
    contentScale.value = reduced ? 1 : 0.98;
    skeletonOpacity.value = 1;
    if (reduced) return;
    skeletonOpacity.value = withRepeat(
      withTiming(PULSE_LOW, { duration: component.skeletonPulseMs, easing: easing.standard, reduceMotion }),
      -1,
      true,
      undefined,
      reduceMotion,
    );
    return () => cancelAnimation(skeletonOpacity);
  }, [loaded, reduced, skeletonOpacity, contentOpacity, contentScale]);

  useEffect(() => {
    if (!loaded) return;
    const wait = Math.max(0, HANDOFF_MS - (Date.now() - shownAt.current));
    const out = { duration: duration.quick, easing: easing.standard, reduceMotion };
    const into = { duration: duration.standard, easing: easing.standard, reduceMotion };
    skeletonOpacity.value = withDelay(wait, withTiming(0, out), reduceMotion);
    contentOpacity.value = withDelay(wait, withTiming(1, into), reduceMotion);
    contentScale.value = reduced ? 1 : withDelay(wait, withTiming(1, into), reduceMotion);
  }, [loaded, reduced, skeletonOpacity, contentOpacity, contentScale]);

  const skeletonStyle = useAnimatedStyle(() => ({ opacity: skeletonOpacity.value }));
  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ scale: contentScale.value }],
  }));

  return { skeletonStyle, contentStyle };
}
