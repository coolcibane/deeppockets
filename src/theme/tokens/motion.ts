// docs/DESIGN_SYSTEM.md §6.1. The numbers are in `motionValues.ts`; this adds what Reanimated builds from them.
import { Easing, ReduceMotion } from 'react-native-reanimated';

import { easingCurve } from './motionValues';

export * from './motionValues';

export const easing = {
  standard: Easing.bezier(...easingCurve),
  linear: Easing.linear,
} as const;

// Reanimated skips to the end under OS reduce-motion by default; every behaviour here ships its own reduced variant (§6).
export const reduceMotion = ReduceMotion.Never;
