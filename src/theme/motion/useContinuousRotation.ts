import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { decided } from '../derived';
import { reduceMotion } from '../tokens/motion';

// Loading ring (§7.3) and syncing glyph (§7.19). Rotation is neither translate nor scale, so §6 keeps it under reduce-motion.
export function useContinuousRotation(spinning: boolean) {
  const rotation = useSharedValue(0);

  useEffect(() => {
    if (!spinning) {
      cancelAnimation(rotation);
      rotation.value = 0;
      return;
    }
    rotation.value = withRepeat(
      withTiming(360, { duration: decided.spinPeriodMs, easing: Easing.linear, reduceMotion }),
      -1,
      false,
      undefined,
      reduceMotion,
    );
    return () => cancelAnimation(rotation);
  }, [spinning, rotation]);

  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));

  return { style };
}
