/**
 * The phone's copy of a student's welfare requests (FR10): each request's
 * code, the service it was for, and when — nothing else, in the keychain.
 *
 * Not the database, on purpose (BR-03). SQLite syncs, restores and can be
 * copied off a phone; the keychain does none of that. The server's table has
 * no user column, so this list is the only thing anywhere that says these
 * requests are this student's. *Clear this phone* and account deletion forget
 * it, and then nothing does.
 */

import * as SecureStore from 'expo-secure-store';

export interface HeldRequest {
  readonly code: string;
  readonly serviceId: string;
  readonly serviceName: string;
  /** ISO instant. */
  readonly createdAt: string;
}

const key = (userId: string) => `deep-pockets.welfare.${userId}`;

export async function heldRequests(userId: string): Promise<HeldRequest[]> {
  try {
    const raw = await SecureStore.getItemAsync(key(userId));
    return raw === null ? [] : (JSON.parse(raw) as HeldRequest[]);
  } catch {
    return [];
  }
}

export async function holdRequest(userId: string, request: HeldRequest): Promise<void> {
  const held = await heldRequests(userId);
  await SecureStore.setItemAsync(key(userId), JSON.stringify([request, ...held]));
}

export async function forgetRequests(userId: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key(userId));
  } catch {
    // Nothing held, or nothing to delete it from.
  }
}
