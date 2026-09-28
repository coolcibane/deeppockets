/**
 * Wrong PINs in a row (NFR4): after the fifth, the student is signed out and
 * needs their password. Counted across every screen that takes a PIN and kept
 * in the kv-store, so restarting the app does not reset it — a counter that
 * restarts with the app limits nothing. Cleared by a right PIN and by signing
 * in with the password.
 */

import Storage from 'expo-sqlite/kv-store';

export const MAX_WRONG_PINS = 5;
const KEY = 'deep-pockets.wrong-pins';

export function wrongPinsSoFar(): number {
  try {
    const value = Number(Storage.getItemSync(KEY) ?? '0');
    return Number.isFinite(value) ? value : 0;
  } catch {
    return 0;
  }
}

/** Counts one more wrong PIN and returns the count. */
export function recordWrongPin(): number {
  const next = wrongPinsSoFar() + 1;
  try {
    Storage.setItemSync(KEY, String(next));
  } catch {
    // Not kept: the count restarts, which is the weaker failure, not a lockout.
  }
  return next;
}

export function clearWrongPins(): void {
  try {
    Storage.removeItemSync(KEY);
  } catch {
    // Nothing kept to clear.
  }
}

/**
 * The warning a PIN screen shows once a lockout is near, or null. Two tries
 * left is when it starts: early enough to stop and reach for the password,
 * late enough that a single slip says nothing.
 */
export function pinWarning(wrongSoFar: number): string | null {
  const left = MAX_WRONG_PINS - wrongSoFar;
  if (left > 2 || left <= 0) return null;
  return `${left} more wrong ${left === 1 ? 'PIN signs' : 'PINs sign'} you out. Your password gets you back in.`;
}
