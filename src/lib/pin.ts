/**
 * NFR4. A PIN is never stored in plaintext, and this is the only place one is
 * turned into something that can be.
 *
 * Salted PBKDF2-SHA256 since 2026-09-28 (`pinHash.ts` has the format and what
 * it does and does not buy); it was an unsalted SHA-256 before, and those
 * still verify and are replaced on the next right PIN (`needsRehash`). The
 * hash is local-only (`schema.ts`): the PIN unlocks nothing on the server.
 *
 * Asynchronous because the key derivation yields to the UI as it runs. That is
 * also why hashing happens in the screen and `createStudent` takes a hash:
 * nothing in the data layer is async, and it has no way to tell a hash from a
 * PIN, so it must never be handed one.
 */

import * as Crypto from 'expo-crypto';

import { clearWrongPins, MAX_WRONG_PINS, recordWrongPin } from './pinAttempts';
import { PIN_SALT_BYTES, derivePinHash, matchesPinHash } from './pinHash';

export { needsRehash } from './pinHash';

export async function hashPin(pin: string): Promise<string> {
  if (pin.length === 0) {
    throw new RangeError('there is no hash of no PIN');
  }
  return derivePinHash(pin, Crypto.getRandomBytes(PIN_SALT_BYTES));
}

/**
 * Whether `pin` is the PIN `storedHash` was made from. The one comparison in
 * the app, so a change of hashing is a change to `pinHash.ts` and nowhere
 * else. Screens that take a PIN use `checkPin`, which also counts.
 */
export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  return matchesPinHash(pin, storedHash);
}

/**
 * A PIN typed on any screen — the lock, the override, Change PIN, Delete
 * account — checked and counted. `tooMany` is the fifth wrong PIN in a row,
 * across all of them and across restarts; the caller signs the student out,
 * and the password is the way back (NFR4, agreed 2026-09-28).
 */
export async function checkPin(pin: string, storedHash: string): Promise<'right' | 'wrong' | 'tooMany'> {
  if (await verifyPin(pin, storedHash)) {
    clearWrongPins();
    return 'right';
  }
  return recordWrongPin() >= MAX_WRONG_PINS ? 'tooMany' : 'wrong';
}
