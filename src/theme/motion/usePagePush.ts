import { useEffect } from 'react';
import { Animated, Easing as RNEasing } from 'react-native';
import { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { StackCardStyleInterpolator } from 'expo-router/js-stack';

import { useReducedMotion } from '../ThemeProvider';
import { duration, easing, easingCurve, push, reduceMotion } from '../tokens/motion';

/** §6.1's duration and curve, in the shape React Navigation's stack wants. */
const TIMING_SPEC = {
  animation: 'timing',
  config: { duration: duration.standard, easing: RNEasing.bezier(...easingCurve) },
} as const;

/** Behaviour 6 (§6.2). Reduced: crossfade, no translate; the dim still applies. */
export function usePagePush(pushed: boolean, width: number) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(pushed ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(pushed ? 1 : 0, { duration: duration.standard, easing: easing.standard, reduceMotion });
  }, [pushed, progress]);

  const incomingStyle = useAnimatedStyle(() =>
    reduced
      ? { opacity: progress.value, transform: [{ translateX: 0 }] }
      : { opacity: 1, transform: [{ translateX: interpolate(progress.value, [0, 1], [width, 0]) }] },
  );

  const outgoingStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 1], [1, push.dim]),
    transform: [{ translateX: reduced ? 0 : interpolate(progress.value, [0, 1], [0, -width * push.parallax]) }],
  }));

  return { incomingStyle, outgoingStyle };
}

/**
 * The same behaviour, for React Navigation's stack.
 *
 * # Why there are two of these
 *
 * `usePagePush` above drives a push the app stages itself — the kitchen sink's
 * demo, and anything else that moves one panel over another inside a screen.
 * A real stack transition is not staged by the app: the navigator owns the
 * progress value, it is a React Native `Animated` node rather than a Reanimated
 * shared value, and it is handed to a `cardStyleInterpolator` rather than read
 * from a boolean. The two APIs cannot be the same function.
 *
 * What they can be, and are, is the same behaviour: both read `push.parallax`,
 * `push.dim`, `duration.standard` and `easingCurve`, so there is one set of
 * numbers and a change to §6.1 moves both. They live in the same file for that
 * reason — the failure mode this guards against is the app's own pushes and
 * the navigator's drifting apart, which is invisible in code review and
 * obvious on a handset.
 *
 * # The curve
 *
 * Each card carries two translations at once, and summing them is what makes a
 * push look like one movement. `current.progress` brings this card in from the
 * right edge; `next.progress` — non-null only while a card sits *under* another
 * — carries it a third of the way left and dims it to 72%. Going back runs both
 * backwards, which the navigator does by driving the same nodes down.
 *
 * Reduced: a crossfade, no translation, and the dim still applies — §6.2's
 * reduced variant for Behaviour 6, exactly as the hook implements it.
 */
export function pagePushInterpolator(reduced: boolean): StackCardStyleInterpolator {
  return ({ current, next, layouts }) => {
    // Dimmed only while covered. A card with nothing above it is at full
    // strength whether it is arriving, leaving or sitting still.
    const dim =
      next?.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [1, push.dim],
        extrapolate: 'clamp',
      }) ?? 1;

    if (reduced) {
      return {
        cardStyle: {
          // The incoming card fades up; the one underneath keeps the dim.
          opacity: next ? dim : current.progress,
        },
      };
    }

    const entering = current.progress.interpolate({
      inputRange: [0, 1],
      outputRange: [layouts.screen.width, 0],
      extrapolate: 'clamp',
    });

    const covered =
      next?.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -layouts.screen.width * push.parallax],
        extrapolate: 'clamp',
      }) ?? 0;

    return {
      cardStyle: {
        transform: [{ translateX: Animated.add(entering, covered) }],
        opacity: dim,
      },
    };
  };
}

/**
 * §6.1's standard duration and curve, as the stack's transition spec.
 *
 * Both directions get the same one: §6.2 gives Behaviour 6 a single timing, and
 * a back that is quicker than its push is a different behaviour, not a detail.
 */
export const pagePushSpec = {
  open: TIMING_SPEC,
  close: TIMING_SPEC,
} as const;
