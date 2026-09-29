import { useCallback, useEffect, useRef } from 'react';
import { cancelAnimation, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import { useReducedMotion } from '../ThemeProvider';
import { layout } from '../derived';
import { component } from '../tokens/motion';
import { toastDrain, toastPresence, toastRise } from './plans';
import { play } from './play';

export interface ToastMotionOptions {
  /** false for the failure toast: "no drain, no auto-dismiss" (§7.8). */
  drains?: boolean;
  onExpire?: () => void;
}

/**
 * Behaviour 3 (§6.2) plus the §7.8 drain, as `toastPresence`, `toastRise`
 * and `toastDrain` plan them. Reduced: opacity only, no rise. The drain
 * ignores reduced motion — "it is information, not decoration."
 */
export function useToastMotion(visible: boolean, { drains = true, onExpire }: ToastMotionOptions = {}) {
  const reduced = useReducedMotion();
  // Starts hidden so a toast mounted visible still rises in.
  const presence = useSharedValue(0);
  const drain = useSharedValue(1);
  const remainingMs = useRef<number>(component.undoDwellMs);
  const startedAt = useRef(0);
  const paused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const expire = useRef(onExpire);

  useEffect(() => {
    expire.current = onExpire;
  });

  const run = useCallback(() => {
    startedAt.current = Date.now();
    timer.current = setTimeout(() => expire.current?.(), remainingMs.current);
    play(drain, toastDrain(remainingMs.current));
  }, [drain]);

  const halt = useCallback(() => {
    clearTimeout(timer.current);
    cancelAnimation(drain);
  }, [drain]);

  useEffect(() => {
    play(presence, toastPresence(visible));
  }, [visible, presence]);

  useEffect(() => {
    if (!visible || !drains) return;
    remainingMs.current = component.undoDwellMs;
    paused.current = false;
    drain.set(1);
    run();
    return halt;
  }, [visible, drains, run, halt, drain]);

  const pauseDrain = useCallback(() => {
    if (!visible || !drains || paused.current) return;
    paused.current = true;
    halt();
    remainingMs.current = Math.max(0, remainingMs.current - (Date.now() - startedAt.current));
  }, [visible, drains, halt]);

  const resumeDrain = useCallback(() => {
    if (!paused.current) return;
    paused.current = false;
    run();
  }, [run]);

  // Read here, not in the worklet below: the plan is plain JavaScript and the style runs on the UI thread.
  const rise = layout.toastRise * toastRise(reduced);
  const style = useAnimatedStyle(() => ({
    opacity: presence.get(),
    transform: [{ translateY: (1 - presence.get()) * rise }],
  }));

  const drainStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: drain.get() }], transformOrigin: 'left' }));

  return { style, drainStyle, pauseDrain, resumeDrain };
}
