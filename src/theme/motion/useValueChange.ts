import { useEffect, useRef } from 'react';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { valueChange } from './plans';
import { play } from './play';

/**
 * Behaviour 2 (§6.2), as `valueChange` plans it. One node, never per-digit,
 * anchored left so the R stays put. Opacity 0.5 → 1 in both variants — §6:
 * under reduce-motion "opacity and duration stay"; only the scale drops.
 */
export function useValueChangeAnimation(value: number | string) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const previous = useRef(value);

  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    const plan = valueChange(reduced);
    play(opacity, plan.opacity);
    play(scale, plan.scale);
  }, [value, reduced, scale, opacity]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }],
    transformOrigin: 'left',
  }));

  return { style };
}
