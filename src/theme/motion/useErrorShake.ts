import { useCallback } from 'react';
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { duration, easing, reduceMotion } from '../tokens/motion';

const KEYFRAMES = [0, -6, 5, -3, 2, 0];

/** Behaviour 1 (§6.2). Reduced: no translate — fade the error line in with `messageStyle` instead. */
export function useErrorShake() {
  const reduced = useReducedMotion();
  const translateX = useSharedValue(0);
  const messageOpacity = useSharedValue(1);

  const trigger = useCallback(() => {
    if (reduced) {
      messageOpacity.set(
        withSequence(
          reduceMotion,
          withTiming(0, { duration: 0, reduceMotion }),
          withTiming(1, { duration: duration.quick, easing: easing.standard, reduceMotion }),
        ),
      );
      return;
    }
    const segment = duration.quick / (KEYFRAMES.length - 1);
    translateX.set(
      withSequence(
        reduceMotion,
        ...KEYFRAMES.slice(1).map((x) => withTiming(x, { duration: segment, easing: easing.linear, reduceMotion })),
      ),
    );
  }, [reduced, translateX, messageOpacity]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  const messageStyle = useAnimatedStyle(() => ({ opacity: messageOpacity.get() }));

  return { trigger, shakeStyle, messageStyle };
}
