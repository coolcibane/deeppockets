/**
 * docs/DESIGN_SYSTEM.md §6.1, as numbers.
 *
 * Apart from `motion.ts` because that file builds Reanimated easings, and a
 * module that imports Reanimated cannot be loaded by the Node test run. These
 * are the values `tokens.test.ts` holds to the doc's table and the behaviours
 * in `motion/plans.ts` are written in; `motion.ts` re-exports them beside what
 * Reanimated builds from them.
 */

export const duration = {
  quick: 130,
  standard: 280,
} as const;

/**
 * §6.1's standard curve, as its four control points.
 *
 * Kept as numbers rather than only as a built easing because the curve has to
 * exist twice: Reanimated drives the components, and React Navigation drives
 * page and tab transitions through React Native's own `Animated`, which will
 * not take a Reanimated easing. Both are built from this one line, so the page
 * push and everything else cannot ease differently.
 */
export const easingCurve = [0.22, 0.61, 0.36, 1] as const;

export interface SpringConfig {
  readonly damping: number;
  readonly stiffness: number;
  readonly mass: number;
}

/**
 * "The four spring tokens above are the whole set, each with one job, and
 * nothing springs outside them." (§6.1, revised 2026-09-30.)
 */
export const spring = {
  /** A money figure that has just changed, and the hero's view-switch count (behaviour 7). */
  value: { damping: 18, stiffness: 220, mass: 1 },
  /** Things that travel sideways and may overshoot a little: the tab highlight, the hero's view dot, the day segments separating. */
  glide: { damping: 14, stiffness: 180, mass: 1 },
  /** Home → pocket only: the push lands a hair past and settles (behaviour 6). */
  push: { damping: 20, stiffness: 200, mass: 1 },
  /** The release half of the press wobble (behaviour 8), run separately on `scaleX` and `scaleY`. */
  press: { damping: 9, stiffness: 240, mass: 0.8 },
} as const satisfies Record<string, SpringConfig>;

export type SpringName = keyof typeof spring;

/**
 * `press.squash`: how far a press squashes — `scaleX 1 + 0.6a`,
 * `scaleY 1 − 1.2a`, where `a` is 0.05, or 0.025 on surfaces wider than 240.
 */
export const press = {
  squash: {
    amount: 0.05,
    wideAmount: 0.025,
    wideAbove: 240,
    scaleX: 0.6,
    scaleY: 1.2,
  },
} as const;

/** `stagger.segment`: the delay between day segments as the hero meter splits. */
export const stagger = {
  segment: 30,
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
