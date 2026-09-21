// docs/DESIGN_SYSTEM.md §6.1.
import { Easing, ReduceMotion } from 'react-native-reanimated';

export const duration = {
  quick: 130,
  standard: 280,
} as const;

/**
 * §6.1's standard curve, as its four control points.
 *
 * Kept as numbers rather than only as a built easing because the curve has to
 * exist twice: Reanimated drives the components, and React Navigation's stack
 * drives page transitions through React Native's own `Animated`, which will not
 * take a Reanimated easing. Both are built from this one line, so the page
 * push and everything else cannot ease differently.
 */
export const easingCurve = [0.22, 0.61, 0.36, 1] as const;

export const easing = {
  standard: Easing.bezier(...easingCurve),
  linear: Easing.linear,
} as const;

export const spring = {
  // "a money figure that has just changed — nothing else springs"
  value: { damping: 18, stiffness: 220, mass: 1 },
} as const;

export const push = {
  parallax: 0.3,
  dim: 0.72,
} as const;

// "Four component constants — durations, not transitions."
export const component = {
  skeletonPulseMs: 450,
  undoDwellMs: 6000,
  stepperHoldDelayMs: 400,
  stepperRepeatMs: 90,
} as const;

// Reanimated skips to the end under OS reduce-motion by default; every behaviour here ships its own reduced variant (§6).
export const reduceMotion = ReduceMotion.Never;
