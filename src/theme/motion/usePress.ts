import { useRef, useState } from 'react';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';
import { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { releaseHaptic } from './haptic';
import { pressIn, pressOut, pressRelease } from './plans';
import { play } from './play';

export interface PressHandlers {
  onPressIn?: ((event: GestureResponderEvent) => void) | null;
  onPressOut?: ((event: GestureResponderEvent) => void) | null;
  onPress?: ((event: GestureResponderEvent) => void) | null;
  onLayout?: ((event: LayoutChangeEvent) => void) | null;
}

/**
 * Behaviour 8 (§6.2), as `pressIn`, `pressOut` and `pressRelease` plan it:
 * squash wide and flat while held, and on a release that lands, stretch tall
 * and settle on `spring.press`, one spring per axis. A release a scroll or a
 * swipe took goes back on `duration.quick` instead. Reduced: no scale.
 *
 * # Transform only
 *
 * `style` is a `scaleX` / `scaleY` pair and nothing else, so nothing beside
 * the pressable ever moves, and a row inside `ReanimatedSwipeable` or a
 * `ScrollView` is still the same box to them: the gestures are theirs, and a
 * press they take arrives here as an `onPressOut` with no `onPress`.
 *
 * # The haptic
 *
 * `pressOut` plans one light haptic for a press that lands, under reduced
 * motion too. It goes from `onPress`, which is the release itself: a quick
 * tap's `onPressOut` waits out React Native's minimum press duration, and the
 * haptic should not. A pressable that does not wobble — a disabled button,
 * which shakes instead — does not buzz either.
 *
 * # What it costs per press
 *
 * Two shared values and one animated style per pressable, made once. A press
 * sets two animations from JavaScript on press-in and two on release;
 * everything after that runs on the UI thread and writes a transform, which
 * never lays anything out and never re-renders a component.
 */
export function usePress(handlers: PressHandlers, { enabled = true }: { enabled?: boolean } = {}) {
  const reduced = useReducedMotion();
  const scaleX = useSharedValue(1);
  const scaleY = useSharedValue(1);
  const width = useRef(0);

  const [release] = useState(pressRelease);

  const settle = (landed: boolean) => {
    const plan = pressOut(reduced, landed);
    // Reduce motion came on mid-press: nothing to settle, only a squash to undo.
    if (plan.scaleX.length === 0) {
      scaleX.set(1);
      scaleY.set(1);
      return;
    }
    play(scaleX, plan.scaleX);
    play(scaleY, plan.scaleY);
  };

  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: scaleX.get() }, { scaleY: scaleY.get() }] }));

  return {
    style,
    onLayout: (event: LayoutChangeEvent) => {
      width.current = event.nativeEvent.layout.width;
      handlers.onLayout?.(event);
    },
    onPressIn: (event: GestureResponderEvent) => {
      const plan = pressIn(reduced, width.current);
      const squashes = enabled && plan.scaleX.length > 0;
      release.in(squashes);
      if (squashes) {
        play(scaleX, plan.scaleX);
        play(scaleY, plan.scaleY);
      }
      handlers.onPressIn?.(event);
    },
    onPressOut: (event: GestureResponderEvent) => {
      handlers.onPressOut?.(event);
      release.out(settle);
    },
    onPress: (event: GestureResponderEvent) => {
      release.landed();
      if (enabled && pressOut(reduced, true).haptic) releaseHaptic();
      handlers.onPress?.(event);
    },
  };
}
