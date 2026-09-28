/**
 * NFR6 / BR-06 — sync prioritises Wi-Fi unless the student overrides.
 *
 * The deck says it twice and not the same way: NFR6 asks for a
 * "sync-on-Wi-Fi-only toggle", BR-06 for sync that "prioritises Wi-Fi unless
 * the user overrides". Built as BR-06 reads, decided 2026-09-28: on mobile
 * data the automatic push waits for Wi-Fi, and the student can override it
 * two ways — once, by tapping Sync now (the pill or Settings), or always, with
 * Profile's "Also sync on mobile data". Prepaid data is a student's own money;
 * a background sync spending it unasked is the thing this prevents.
 *
 * Only a connection known to be mobile data holds the push. Wi-Fi and
 * Ethernet go; so do the kinds that cannot be told apart (unknown, other,
 * VPN) — refusing to sync on a guess would strand a student's changes on a
 * phone that reports its Wi-Fi oddly. No connection is not this file's
 * business: the push fails and the pill says "Offline", as before.
 *
 * Pure: the connection type arrives as `expo-network`'s string value.
 */

/** `expo-network`'s `NetworkStateType.CELLULAR`. */
export const MOBILE_DATA = 'CELLULAR';

export function holdForWifi({
  connectionType,
  manual,
  mobileDataAllowed,
}: {
  connectionType: string | null;
  /** The student asked for this sync — Sync now, keep, bring back. */
  manual: boolean;
  /** Profile's "Also sync on mobile data". */
  mobileDataAllowed: boolean;
}): boolean {
  return connectionType === MOBILE_DATA && !manual && !mobileDataAllowed;
}
