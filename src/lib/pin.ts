/**
 * NFR4. A PIN is never stored in plaintext, and this is the only place one is
 * turned into something that can be.
 *
 * SHA-256 is what this project can justify without pulling a native
 * key-derivation dependency into a student build. It is not what a bank would
 * ship: a four-digit PIN has ten thousand possibilities, and a plain hash of
 * one falls to a lookup table in milliseconds.
 *
 * What holds it up here is where the hash lives. `app_user.pin_hash` is
 * local-only on purpose (see `schema.ts`) — the database never leaves the
 * handset, and the PIN unlocks nothing on the server. Someone who can read the
 * hash is someone holding an unlocked phone, and they have the app open
 * already. If that ever changes — if the hash is ever synced, or if the PIN
 * comes to authorise anything remote — this is the function to replace, and it
 * is deliberately the only one.
 *
 * Asynchronous because `expo-crypto` offers no synchronous digest. That is why
 * hashing happens in the screen and `createStudent` takes a hash: nothing in
 * the data layer is async, and it has no way to tell a hash from a PIN, so it
 * must never be handed one.
 */

import * as Crypto from 'expo-crypto';

export async function hashPin(pin: string): Promise<string> {
  if (pin.length === 0) {
    throw new RangeError('there is no hash of no PIN');
  }
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, pin);
}

/**
 * Whether `pin` is the PIN `storedHash` was made from. The one comparison in
 * the app: the lock, the override (BR-05) and Change PIN all ask here, so a
 * change of hashing is a change to this file and nowhere else.
 */
export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  if (pin.length === 0) return false;
  return (await hashPin(pin)) === storedHash;
}
