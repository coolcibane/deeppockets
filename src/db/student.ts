/**
 * The student's own row: their name, and the two local-only columns that
 * unlock the app on this phone.
 *
 * `pin_hash` and `biometric_enabled` never leave the handset (see `schema.ts`),
 * so changing either is not a change the server owes anything for — they do
 * not mark the row pending. The display name does: the server keeps one.
 *
 * Synchronous, matching the driver. See `types.ts`.
 */

import { eq } from 'drizzle-orm';

import { SyncStatus } from '../domain/models/enums';
import { appUser } from './schema';
import type { Database, Readable } from './types';

/** The column's own limit (`app_user_display_name_length`). */
export const MAX_DISPLAY_NAME = 60;

export interface Student {
  readonly userId: string;
  readonly displayName: string;
  /** A SHA-256 hash (NFR4). Never a PIN. */
  readonly pinHash: string;
  readonly biometricEnabled: boolean;
}

/** The student's row, or null before onboarding has written one. */
export function studentFor(tx: Readable, userId: string): Student | null {
  const row = tx.select().from(appUser).where(eq(appUser.userId, userId)).get();
  if (row === undefined) return null;
  return {
    userId: row.userId,
    displayName: row.displayName,
    pinHash: row.pinHash,
    biometricEnabled: row.biometricEnabled,
  };
}

/** The name on the student's own screens. 1–60 characters, trimmed. */
export function updateDisplayName(
  db: Database,
  { userId, displayName, now = new Date() }: { userId: string; displayName: string; now?: Date }
): void {
  const name = displayName.trim();
  if (name.length === 0) {
    throw new RangeError('a student needs a name to show on their own screen');
  }
  if (name.length > MAX_DISPLAY_NAME) {
    throw new RangeError(`keep a name to ${MAX_DISPLAY_NAME} characters`);
  }
  db.update(appUser)
    .set({ displayName: name, syncStatus: SyncStatus.pending, updatedAt: now.getTime() })
    .where(eq(appUser.userId, userId))
    .run();
}

/**
 * Replaces the PIN. Takes a hash, never a PIN (NFR4) — hashing is async and
 * the data layer is not, so `lib/pin.ts` does it in the screen.
 */
export function updatePinHash(
  db: Database,
  { userId, pinHash }: { userId: string; pinHash: string }
): void {
  if (pinHash.trim().length === 0) {
    throw new RangeError('a student row must carry a PIN hash (NFR4)');
  }
  db.update(appUser).set({ pinHash }).where(eq(appUser.userId, userId)).run();
}

/** Whether this phone may open the app with a fingerprint or face. */
export function setBiometricEnabled(
  db: Database,
  { userId, enabled }: { userId: string; enabled: boolean }
): void {
  db.update(appUser).set({ biometricEnabled: enabled }).where(eq(appUser.userId, userId)).run();
}
