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
import { scheduleOnRN } from 'react-native-worklets';

import { easing, easingCurve, reduceMotion, spring } from '../tokens/motion';
import type { Step, Track, Transition } from './plans';

function delayed(delay: number | undefined, animation: number): number {
  return delay ? withDelay(delay, animation, reduceMotion) : animation;
}

/** Called on the UI thread when an animation ends; `finished` is false when it was interrupted. */
type Ended = (finished?: boolean) => void;

function animationOf(step: Step, ended?: Ended): number {
  switch (step.kind) {
    case 'jump':
      return withTiming(step.to, { duration: 0, reduceMotion }, ended);
    case 'timing':
      return delayed(
        step.delay,
        withTiming(step.to, { duration: step.duration, easing: easing[step.curve], reduceMotion }, ended),
      );
    case 'spring':
      return delayed(step.delay, withSpring(step.to, { ...spring[step.spring], reduceMotion }, ended));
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

/**
 * A track as one animation: a single step as itself, several in sequence.
 * `ended` rides on the last step, so it is called once, when the track ends.
 */
export function animationFor(track: Track, ended?: Ended): number {
  const steps = track.map((step, index) => animationOf(step, index === track.length - 1 ? ended : undefined));
  return steps.length === 1 ? steps[0] : withSequence(reduceMotion, ...steps);
}

/**
 * Plays a track on a shared value. An empty track leaves the value where it
 * is; a lone jump sets it outright rather than on the next frame.
 *
 * `onDone`, when given, is called on the JS thread once the track has run to
 * its end — at once for an empty track or a lone jump — and not at all when
 * another `play` interrupts it: the one that interrupted calls its own.
 */
export function play(value: SharedValue<number>, track: Track, onDone?: () => void): void {
  const [first] = track;
  if (track.length === 0 || (track.length === 1 && first.kind === 'jump')) {
    if (track.length === 1) value.set(first.to);
    onDone?.();
    return;
  }
  value.set(
    animationFor(
      track,
      onDone === undefined
        ? undefined
        : (finished) => {
            'worklet';
            if (finished) scheduleOnRN(onDone);
          }
    )
  );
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
