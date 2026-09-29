/**
 * Plays `plans.ts` on Reanimated. The plans decide; this only translates a
 * step into the animation Reanimated knows by the same name, so the hooks
 * cannot drift from what the tests hold them to.
 */
import { Easing as RNEasing } from 'react-native';
import {
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { easing, easingCurve, reduceMotion, spring } from '../tokens/motion';
import type { Step, Track, Transition } from './plans';

function delayed(delay: number | undefined, animation: number): number {
  return delay ? withDelay(delay, animation, reduceMotion) : animation;
}

function animationOf(step: Step): number {
  switch (step.kind) {
    case 'jump':
      return withTiming(step.to, { duration: 0, reduceMotion });
    case 'timing':
      return delayed(
        step.delay,
        withTiming(step.to, { duration: step.duration, easing: easing[step.curve], reduceMotion }),
      );
    case 'spring':
      return delayed(step.delay, withSpring(step.to, { ...spring[step.spring], reduceMotion }));
    case 'pulse':
      return withRepeat(
        withTiming(step.to, { duration: step.duration, easing: easing[step.curve], reduceMotion }),
        -1,
        true,
        undefined,
        reduceMotion,
      );
  }
}

/** A track as one animation: a single step as itself, several in sequence. */
export function animationFor(track: Track): number {
  const steps = track.map(animationOf);
  return steps.length === 1 ? steps[0] : withSequence(reduceMotion, ...steps);
}

/**
 * Plays a track on a shared value. An empty track leaves the value where it
 * is; a lone jump sets it outright rather than on the next frame.
 */
export function play(value: SharedValue<number>, track: Track): void {
  if (track.length === 0) return;
  const [first] = track;
  if (track.length === 1 && first.kind === 'jump') {
    value.set(first.to);
    return;
  }
  value.set(animationFor(track));
}

const RN_CURVE = {
  standard: RNEasing.bezier(...easingCurve),
  linear: RNEasing.linear,
} as const;

/**
 * A plan's transition in the shape React Navigation's JS navigators take.
 * They animate through React Native's own `Animated`, so the curve is built
 * again from the same four numbers and the spring from the same token.
 */
export function navigatorSpec(transition: Transition) {
  if (transition.kind === 'spring') {
    return {
      animation: 'spring',
      config: { ...spring[transition.spring], overshootClamping: false },
    } as const;
  }
  return {
    animation: 'timing',
    config: { duration: transition.duration, easing: RN_CURVE[transition.curve] },
  } as const;
}
