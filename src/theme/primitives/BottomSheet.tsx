import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { layout } from '../derived';
import { useReducedMotion, useTheme } from '../ThemeProvider';
import { EdgeLight } from './Surface';
import { Text } from './Text';

// §7.7: "releasing past 40% dismisses".
const DISMISS_FRACTION = 0.4;

export interface BottomSheetHostProps {
  open: boolean;
  onDismiss: () => void;
  title: string;
  subLine?: string;
  content?: ReactNode;
  /** Stacked, never side by side: the primary states the exact amount; cancel is quiet. */
  actions?: ReactNode;
  /** The screen the sheet rises over. It sits at `push.dim` while the sheet is open. */
  children: ReactNode;
}

/**
 * §7.7. Enters on `duration.standard`, leaves on `duration.quick`, the scrim
 * on the same tick. Drag follows the finger 1:1 anywhere on the header area.
 * Reduced: scrim and sheet crossfade at `duration.standard`, no travel.
 *
 * # The keyboard
 *
 * A sheet is anchored to the bottom of the screen, which is the one place the
 * keyboard always is. Under Android's edge-to-edge — the default since SDK 54
 * and not optional on Android 16 — `adjustResize` no longer shrinks the
 * layout, so `bottom: 0` stays `bottom: 0` and the keyboard covers the sheet
 * whole: field, actions, grabber and all. iOS never resized for the keyboard
 * in the first place.
 *
 * So the sheet is lifted by the keyboard's own height, read from React
 * Native's `Keyboard` events — the same mechanism `OnboardingShell` uses to
 * scroll a field clear of it. Deliberately not Reanimated's
 * `useAnimatedKeyboard`: it is deprecated in Reanimated 4, and it turns off
 * Android's default keyboard resizing *app-wide*, which would break every
 * screen that is currently relying on it.
 *
 * `keyboardWillShow` on iOS, which fires before the keyboard animates, so the
 * sheet travels with it rather than after it. Android has no `will` event and
 * uses `keyboardDidShow`.
 */
export function BottomSheetHost({ open, onDismiss, title, subLine, content, actions, children }: BottomSheetHostProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { duration, easing, push, reduceMotion } = theme.motion;
  const progress = useSharedValue(open ? 1 : 0);
  const drag = useSharedValue(0);
  const height = useSharedValue(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const shown = Keyboard.addListener(showEvent, (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hidden = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  useEffect(() => {
    if (open) drag.set(0);
    progress.set(
      withTiming(open ? 1 : 0, {
        duration: open || reduced ? duration.standard : duration.quick,
        easing: easing.standard,
        reduceMotion,
      }),
    );
  }, [open, reduced, progress, drag, duration, easing, reduceMotion]);

  const dismiss = () => onDismiss();

  const pan = Gesture.Pan()
    .enabled(open)
    .onUpdate((event) => {
      drag.set(Math.max(0, event.translationY));
    })
    .onEnd(() => {
      if (drag.get() > height.get() * DISMISS_FRACTION) {
        scheduleOnRN(dismiss);
        return;
      }
      // "below it springs back on ease-standard" — timed: §7.7 names the curve, and none of §6.1's four springs has this job.
      drag.set(withTiming(0, { duration: duration.standard, easing: easing.standard, reduceMotion }));
    });

  const screenStyle = useAnimatedStyle(() => ({ opacity: interpolate(progress.get(), [0, 1], [1, push.dim]) }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() =>
    reduced
      ? { opacity: progress.get(), transform: [{ translateY: drag.get() }] }
      : {
          // Hidden until measured, so a closed sheet never flashes at rest height.
          opacity: height.get() > 0 ? 1 : 0,
          transform: [{ translateY: (1 - progress.get()) * height.get() + drag.get() }],
        },
  );

  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.View style={[{ flex: 1 }, screenStyle]}>{children}</Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.color.scrim, pointerEvents: open ? 'auto' : 'none' },
          scrimStyle,
        ]}
      />
      <Animated.View
        accessibilityViewIsModal
        onLayout={(event) => {
          height.set(event.nativeEvent.layout.height);
        }}
        style={[
          {
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: keyboardHeight,
            pointerEvents: open ? 'auto' : 'none',
            backgroundColor: theme.color.surfaceElevated,
            borderTopLeftRadius: theme.radius.sheet,
            borderTopRightRadius: theme.radius.sheet,
            paddingHorizontal: layout.sheetPadding,
            // The bottom inset clears the handset's gesture bar. With the
            // keyboard up the sheet is nowhere near it, so reserving for it
            // would only be a strip of dead sheet above the keys.
            paddingBottom: layout.sheetPadding + (keyboardHeight > 0 ? 0 : insets.bottom),
            rowGap: theme.spacing.space6,
          },
          // Light casts its one shadow here; dark gets the brightest edge-light instead.
          theme.shadowSheet,
          theme.edgeLight && { overflow: 'hidden' },
          sheetStyle,
        ]}
      >
        <GestureDetector gesture={pan}>
          <View style={{ paddingTop: layout.sheetGrabberInset }}>
            <View
              style={{
                alignSelf: 'center',
                width: theme.size.grabber.width,
                height: theme.size.grabber.height,
                marginBottom: layout.sheetGrabberInset,
                borderRadius: theme.radius.pill,
                backgroundColor: theme.color.track,
              }}
            />
            <Text variant="heading">{title}</Text>
            {subLine ? (
              <Text variant="meta" color={theme.color.inkMute}>
                {subLine}
              </Text>
            ) : null}
          </View>
        </GestureDetector>
        {content}
        {actions ? <View style={{ rowGap: layout.stackGap }}>{actions}</View> : null}
        {theme.edgeLight ? <EdgeLight color={theme.edgeLight.onSheet} /> : null}
      </Animated.View>
    </View>
  );
}
