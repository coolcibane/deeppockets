/**
 * Cold start, as far as JavaScript can see it.
 *
 * Metro's prelude stamps `__BUNDLE_START_TIME__` the instant the bundle starts
 * executing, on the native monotonic clock (`nativePerformanceNow`). The first
 * screen a student can act on — the PIN lock, Home, the login screen or
 * onboarding — stamps again when it has rendered with its data. The difference
 * is this launch's start time.
 *
 * What it does not include, and cannot: the native process starting and, in
 * Expo Go, the Expo Go shell loading the project before our bundle runs. Those
 * happen before any of our code exists. The figure is labelled "bundle start
 * to first screen" everywhere it is shown, so it is never mistaken for more.
 *
 * Every launch's figure is kept (the last `HISTORY` of them), because a cold
 * start is only cold once per launch: the student relaunches a few times and
 * reads the median off Settings.
 */

import Storage from 'expo-sqlite/kv-store';

declare const __BUNDLE_START_TIME__: number | undefined;
declare const nativePerformanceNow: (() => number) | undefined;

const KEY = 'deep-pockets.startup-history';
const HISTORY = 20;

export interface StartupSample {
  /** When the launch happened, epoch ms. */
  readonly at: number;
  /** Bundle start to first usable screen, ms. */
  readonly ms: number;
  /** Which screen was first: 'lock', 'home', 'login', 'onboarding'. */
  readonly screen: string;
}

/** The same clock the bundle start was stamped on. */
function now(): number {
  return typeof nativePerformanceNow === 'function' ? nativePerformanceNow() : performance.now();
}

let recorded = false;

/**
 * The first usable screen has rendered. Only the first call in a launch counts:
 * Home rendering after the lock is open is not a second cold start.
 */
export function markFirstScreen(screen: string): void {
  if (recorded) return;
  recorded = true;
  if (typeof __BUNDLE_START_TIME__ !== 'number') return;
  const sample: StartupSample = { at: Date.now(), ms: Math.round(now() - __BUNDLE_START_TIME__), screen };
  try {
    const history = startupHistory();
    Storage.setItemSync(KEY, JSON.stringify([...history, sample].slice(-HISTORY)));
  } catch {
    // A figure that cannot be kept is not worth a failure on the first screen.
  }
}

/** Every kept launch, oldest first. */
export function startupHistory(): StartupSample[] {
  try {
    const raw = Storage.getItemSync(KEY);
    const parsed = raw === null ? [] : (JSON.parse(raw) as StartupSample[]);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function clearStartupHistory(): void {
  try {
    Storage.removeItemSync(KEY);
  } catch {
    // Nothing to clear.
  }
}
