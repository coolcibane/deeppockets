import {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { size } from '../tokens/size';

const REDUCED_CUT_IN = 0.54;

/**
 * §6.2 header collapse — not a timed animation. One 0→1 progress over
 * `collapse-distance` drives compact-balance opacity, its translateY (0 → 3px)
 * and the hairline alpha, so a fling cannot desync them.
 * Reduced: the compact balance cuts in at 54% instead of fading.
 */
export function useHeaderCollapse() {
  const reduced = useReducedMotion();
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });

  const compactBalanceStyle = useAnimatedStyle(() => {
    const progress = interpolate(scrollY.value, [0, size.collapseDistance], [0, 1], Extrapolation.CLAMP);
    const shown = reduced ? (progress >= REDUCED_CUT_IN ? 1 : 0) : progress;
    return { opacity: shown, transform: [{ translateY: shown * 3 }] };
  });

  const hairlineStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, size.collapseDistance], [0, 1], Extrapolation.CLAMP),
  }));

  return { scrollHandler, compactBalanceStyle, hairlineStyle };
}
