import { useEffect } from 'react';
import { Animated } from 'react-native';
import { interpolate, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import type { StackCardStyleInterpolator } from 'expo-router/js-stack';

import { useReducedMotion } from '../ThemeProvider';
import { pagePush, transitionTo } from './plans';
import { navigatorSpec, play } from './play';

/**
 * Behaviour 6 (§6.2), as `pagePush` plans it. `springs` is Home → pocket,
 * which opens on `spring.push`. Reduced: crossfade, no translate; the dim
 * still applies.
 */
export function usePagePush(pushed: boolean, width: number, { springs = false }: { springs?: boolean } = {}) {
  const reduced = useReducedMotion();
  const progress = useSharedValue(pushed ? 1 : 0);
  const plan = pagePush(reduced, { springs });

  useEffect(() => {
    const { open, close } = pagePush(reduced, { springs });
    play(progress, transitionTo(pushed ? open : close, pushed ? 1 : 0));
  }, [pushed, reduced, springs, progress]);

  const { translates, dim, parallax } = plan;

  const incomingStyle = useAnimatedStyle(() =>
    translates
      ? { opacity: 1, transform: [{ translateX: interpolate(progress.get(), [0, 1], [width, 0]) }] }
      : { opacity: progress.get(), transform: [{ translateX: 0 }] },
  );

  const outgoingStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 1], [1, dim]),
    transform: [{ translateX: translates ? interpolate(progress.get(), [0, 1], [0, -width * parallax]) : 0 }],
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
 * What they can be, and are, is the same behaviour: both play `pagePush`
 * (`plans.ts`), which reads `push.parallax`, `push.dim`, `duration.standard`
 * and `easingCurve`, so there is one set of numbers and a change to §6.1
 * moves both. They live in the same file for that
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
 *
 * # The one push that springs
 *
 * Home → pocket runs this same geometry on `spring.push`, and a spring goes a
 * hair past 1 before it settles. So the two translations are not clamped:
 * the pocket lands a hair past its edge and Home's parallax goes with it, as
 * one movement. Nothing else can leave 0…1 — every other push, every pop and
 * the edge swipe are timed or held by the finger — so for them this changes
 * nothing. The dim stays clamped: it is an opacity.
 */
export function pagePushInterpolator(reduced: boolean): StackCardStyleInterpolator {
  const { translates, dim: pushDim, parallax } = pagePush(reduced);
  return ({ current, next, layouts }) => {
    // Dimmed only while covered. A card with nothing above it is at full
    // strength whether it is arriving, leaving or sitting still.
    const dim =
      next?.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [1, pushDim],
        extrapolate: 'clamp',
      }) ?? 1;

    if (!translates) {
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
      extrapolate: 'extend',
    });

    const covered =
      next?.progress.interpolate({
        inputRange: [0, 1],
        outputRange: [0, -layouts.screen.width * parallax],
        extrapolate: 'extend',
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
  open: navigatorSpec(pagePush(false).open),
  close: navigatorSpec(pagePush(false).close),
};

/**
 * Home → pocket's spec: open on `spring.push`, back on the timed curve
 * (decided 2026-09-30). Reduced, both are timed — the crossfade the
 * interpolator draws is the pocket push's reduced variant too.
 */
export function pocketPushSpec(reduced: boolean) {
  const { open, close } = pagePush(reduced, { springs: true });
  return { open: navigatorSpec(open), close: navigatorSpec(close) };
}
