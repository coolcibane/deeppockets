import { useEffect, useRef } from 'react';
import { cancelAnimation, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { SKELETON_HANDOFF_MS, skeletonContentScale, skeletonHandoff, skeletonPulse } from './plans';
import { play } from './play';

/** Behaviour 4 (§6.2), as `skeletonPulse` and `skeletonHandoff` plan it. Reduced: no pulse, no scale — the skeleton holds still, then crossfades. */
export function useSkeletonReveal(loaded: boolean) {
  const reduced = useReducedMotion();
  // Stamped by the effect below whenever the skeleton goes up; a hook mounted
  // already loaded never reads it, because there is no handoff to time.
  const shownAt = useRef(0);
  const skeletonOpacity = useSharedValue(loaded ? 0 : 1);
  const contentOpacity = useSharedValue(loaded ? 1 : 0);
  const contentScale = useSharedValue(loaded ? 1 : skeletonContentScale(reduced));

  useEffect(() => {
    if (loaded) return;
    shownAt.current = Date.now();
    contentOpacity.set(0);
    contentScale.set(skeletonContentScale(reduced));
    skeletonOpacity.set(1);
    const pulse = skeletonPulse(reduced);
    if (pulse.length === 0) return;
    play(skeletonOpacity, pulse);
    return () => cancelAnimation(skeletonOpacity);
  }, [loaded, reduced, skeletonOpacity, contentOpacity, contentScale]);

  useEffect(() => {
    if (!loaded) return;
    const wait = Math.max(0, SKELETON_HANDOFF_MS - (Date.now() - shownAt.current));
    const plan = skeletonHandoff(reduced, wait);
    play(skeletonOpacity, plan.skeleton);
    play(contentOpacity, plan.content);
    if (plan.scale.length === 0) contentScale.set(1);
    else play(contentScale, plan.scale);
  }, [loaded, reduced, skeletonOpacity, contentOpacity, contentScale]);

  const skeletonStyle = useAnimatedStyle(() => ({ opacity: skeletonOpacity.get() }));
  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.get(),
    transform: [{ scale: contentScale.get() }],
  }));

  return { skeletonStyle, contentStyle };
}
