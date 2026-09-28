/**
 * Changing the PIN, as a sequence of plain states.
 *
 * Current PIN, then the new one, then the new one again — the confirmation for
 * the reason onboarding's step 5 gives: a PIN typed once cannot be checked
 * against the one in the student's head. §7.17's wrong-PIN treatment applies
 * throughout: the dots shake and clear, with no red and no copy.
 *
 * Checking the current PIN means hashing it, which is asynchronous, so the
 * steps do not check anything themselves. A fourth digit hands the PIN back as
 * `complete`; the screen checks it and reports the answer with `currentChecked`.
 *
 * Nothing here imports React or the theme (see `allocationDraft.ts`), so every
 * transition is tested on its own.
 */

import { PIN_DIGITS } from './pinDigits';

export type PinChangeStep = 'current' | 'new' | 'confirm' | 'done';

export interface PinChangeState {
  readonly step: PinChangeStep;
  /** The digits typed so far on this step. */
  readonly entry: string;
  /** The new PIN, once typed, while it is being confirmed. */
  readonly chosen: string;
  /** Bumped on every refusal; the dots shake when it changes. */
  readonly shakeKey: number;
  /** Set once the confirmation matched. The screen hashes and writes it. */
  readonly result: string | null;
}

/**
 * Where a change starts. Without the current PIN when the student has just
 * proved more than it would — they signed in with their password this launch,
 * which is the way back for a forgotten PIN (`lib/appLock.ts`).
 */
export function startPinChange({ needsCurrent }: { needsCurrent: boolean }): PinChangeState {
  return {
    step: needsCurrent ? 'current' : 'new',
    entry: '',
    chosen: '',
    shakeKey: 0,
    result: null,
  };
}

/**
 * One digit. Returns the next state and, when this digit completed the current
 * PIN, that PIN for the screen to check.
 */
export function typePinDigit(
  state: PinChangeState,
  digit: string
): { state: PinChangeState; checkCurrent: string | null } {
  if (state.step === 'done' || !/^[0-9]$/.test(digit)) return { state, checkCurrent: null };

  const entry = `${state.entry}${digit}`;
  if (entry.length < PIN_DIGITS) return { state: { ...state, entry }, checkCurrent: null };

  switch (state.step) {
    case 'current':
      // Held, not cleared, while the hash is worked out: the four dots stay
      // full so the student sees the PIN was taken.
      return { state: { ...state, entry }, checkCurrent: entry };
    case 'new':
      return { state: { ...state, step: 'confirm', entry: '', chosen: entry }, checkCurrent: null };
    case 'confirm':
      if (entry === state.chosen) {
        return { state: { ...state, step: 'done', entry: '', result: entry }, checkCurrent: null };
      }
      // A mismatch starts the new PIN over rather than the confirmation: the
      // first one may be the mistyped one.
      return {
        state: { ...state, step: 'new', entry: '', chosen: '', shakeKey: state.shakeKey + 1 },
        checkCurrent: null,
      };
  }
}

/** The screen's answer to `checkCurrent`. */
export function currentChecked(state: PinChangeState, matched: boolean): PinChangeState {
  if (state.step !== 'current') return state;
  return matched
    ? { ...state, step: 'new', entry: '' }
    : { ...state, entry: '', shakeKey: state.shakeKey + 1 };
}

/**
 * Delete. On an empty confirmation it goes back to choosing, as onboarding's
 * does — otherwise the only way back is four digits the student knows are wrong.
 */
export function deletePinDigit(state: PinChangeState): PinChangeState {
  if (state.step === 'done') return state;
  if (state.entry.length === 0 && state.step === 'confirm') {
    return { ...state, step: 'new', chosen: '' };
  }
  // A full entry on the current step is being checked; it is not the
  // student's to edit until the answer comes back.
  if (state.step === 'current' && state.entry.length === PIN_DIGITS) return state;
  return { ...state, entry: state.entry.slice(0, -1) };
}
