import { useCallback } from 'react';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { errorShake } from './plans';
import { play } from './play';

/** Behaviour 1 (§6.2), as `errorShake` plans it. Reduced: no translate — fade the error line in with `messageStyle` instead. */
export function useErrorShake() {
  const reduced = useReducedMotion();
  const translateX = useSharedValue(0);
  const messageOpacity = useSharedValue(1);

  const trigger = useCallback(() => {
    const plan = errorShake(reduced);
    play(translateX, plan.translateX);
    play(messageOpacity, plan.message);
  }, [reduced, translateX, messageOpacity]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: translateX.get() }] }));
  const messageStyle = useAnimatedStyle(() => ({ opacity: messageOpacity.get() }));

  return { trigger, shakeStyle, messageStyle };
}
