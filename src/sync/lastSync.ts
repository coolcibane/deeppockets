/**
 * When this phone last completed a sync for an account — and so whether it
 * ever has.
 *
 * The time is what the pill shows ("Synced 14:02"). Its absence is what makes
 * a sync the first on this phone, which asks the server before pushing
 * (`pull.ts`). *Clear this phone* forgets it, because both stop being true of
 * a phone whose data has just been deleted.
 *
 * Kept in the kv-store, not the database: *Clear this phone* deletes the
 * student's rows, and this has to outlive them only until it is forgotten on
 * purpose.
 */

import Storage from 'expo-sqlite/kv-store';

const key = (userId: string) => `deep-pockets.last-sync.${userId}`;

export function readLastSync(userId: string): Date | null {
  try {
    const value = Storage.getItemSync(key(userId));
    return value === null ? null : new Date(Number(value));
  } catch {
    return null;
  }
}

export function writeLastSync(userId: string, at: Date): void {
  try {
    Storage.setItemSync(key(userId), String(at.getTime()));
  } catch {
    // The time is a courtesy for the pill. Failing to keep it means the next
    // sync asks the server first again, which is safe.
  }
}

export function forgetLastSync(userId: string): void {
  try {
    Storage.removeItemSync(key(userId));
  } catch {
    // Left behind, the next sync skips the server check — the push then meets
    // the server's one-allowance-a-month rule and marks the row not synced,
    // which the pill shows. Visible, not silent.
  }
}
