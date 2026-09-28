/**
 * Whether this launch of the app has been unlocked, and how.
 *
 * The lock asks for the PIN on every cold start and at no other time. A cold
 * start is a new JavaScript runtime, so module state is exactly the right
 * lifetime: it survives the app going to the background and coming back, and
 * it is gone when the process is.
 *
 * Three other things count as unlocking, because each has just proved more
 * than a PIN would:
 *
 * - **Signing in with the password.** The account credential outranks the
 *   device one. It is also the way back for a student who has forgotten their
 *   PIN: sign out, sign in, and Profile lets them set a new one without the old.
 * - **Finishing onboarding.** The student set the PIN seconds ago.
 * - **The fingerprint or face**, where they turned it on.
 *
 * `unlockedBy` is kept, not just a flag, because the PIN change screen needs
 * to know which of these it was — see `change-pin.tsx`.
 */

export type UnlockedBy = 'pin' | 'biometric' | 'password' | 'onboarding';

let unlockedBy: UnlockedBy | null = null;

export function markUnlocked(by: UnlockedBy): void {
  unlockedBy = by;
}

/** How this launch was unlocked, or null while it is still locked. */
export function unlockedThisLaunch(): UnlockedBy | null {
  return unlockedBy;
}

/** Signing out locks: whoever signs in next proves who they are again. */
export function lockAgain(): void {
  unlockedBy = null;
}
