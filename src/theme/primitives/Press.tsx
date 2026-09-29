import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePress } from '../motion/usePress';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressProps extends Omit<PressableProps, 'style'> {
  /**
   * Static only. The wobble is a transform merged onto this style, and a
   * style function has nowhere to put it — anything that changes with
   * `pressed` goes on the children, which still get `{ pressed }`.
   */
  style?: StyleProp<ViewStyle>;
  /**
   * False where the control has no pressed state: a disabled button, which
   * shakes instead (behaviour 1), or a row with nothing to open. A pressable
   * with no handler at all never wobbles either.
   */
  wobble?: boolean;
}

/**
 * Behaviour 8 (§6.2): "Every pressable — buttons, rows, tiles, keypad keys,
 * chips, tabs, the Spend pill, the hero." This is that pressable: React
 * Native's `Pressable` with `usePress` on it, so the behaviour is written once
 * and every control that takes a press gets the same squash and settle.
 *
 * The pressed colour stays the owner's (§7.2, §7.3) — it arrives through
 * `pressed`, as it always has — and it is all a press shows under reduced
 * motion. A field's focus area is not a pressable in this sense: it is not
 * pressed, it is focused, so fields keep a plain `Pressable`.
 */
export function Press({ style, wobble = true, onPressIn, onPressOut, onPress, onLayout, ...rest }: PressProps) {
  const acts = onPress != null || onPressIn != null;
  const press = usePress({ onPressIn, onPressOut, onPress, onLayout }, { enabled: wobble && acts });

  return (
    <AnimatedPressable
      {...rest}
      onLayout={press.onLayout}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onPress={press.onPress}
      style={[style, press.style]}
    />
  );
}
