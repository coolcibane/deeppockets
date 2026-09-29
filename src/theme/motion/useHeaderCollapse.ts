import {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { size } from '../tokens/size';
import { compactBalance } from './plans';

/**
 * §6.2 header collapse — not a timed animation. One 0→1 progress over
 * `collapse-distance` drives compact-balance opacity, its translateY (0 → 3px)
 * and the hairline alpha, so a fling cannot desync them.
 * Reduced: the compact balance cuts in at 54% instead of fading (`compactBalance`).
 */
export function useHeaderCollapse() {
  const reduced = useReducedMotion();
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const compactBalanceStyle = useAnimatedStyle(() => {
    const progress = interpolate(scrollY.get(), [0, size.collapseDistance], [0, 1], Extrapolation.CLAMP);
    const { opacity, translateY } = compactBalance(progress, reduced);
    return { opacity, transform: [{ translateY }] };
  });

  const hairlineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.get(), [0, size.collapseDistance], [0, 1], Extrapolation.CLAMP),
  }));

  return { scrollHandler, compactBalanceStyle, hairlineStyle };
}
