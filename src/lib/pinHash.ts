/**
 * NFR4 — how a PIN is stored: salted PBKDF2-SHA256, in pure JavaScript
 * (`@noble/hashes`), because Expo Go carries no native key-derivation and a
 * student build cannot add one.
 *
 * Stored as `pbkdf2-sha256$<iterations>$<salt hex>$<key hex>`, so the cost can
 * be raised later without breaking a single stored PIN: a hash made with
 * fewer iterations, or the old unsalted SHA-256 (64 hex characters, which the
 * app wrote until 2026-09-28), still verifies, and `needsRehash` says it
 * should be replaced on the next right PIN.
 *
 * What this does and does not buy, said plainly in docs/SECURITY.md: a salt
 * stops one table of pre-computed hashes serving every phone, and iterations
 * make each guess cost something. A four-digit PIN is still ten thousand
 * guesses for anyone holding the database file, so the PIN controls access
 * to the app; it does not encrypt anything. The five-wrong-PINs sign-out
 * (`pinAttempts.ts`) is what limits guessing on the phone itself.
 *
 * Pure: the salt comes in as bytes (`pin.ts` gets them from the platform).
 */

import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

export const PIN_KDF = 'pbkdf2-sha256';
/**
 * The cost of one PIN check. Chosen for a phone with no JIT to answer a
 * keypad in well under a second; Measure performance times it on the handset,
 * and the stored format lets it rise later.
 */
export const PIN_ITERATIONS = 10_000;
export const PIN_SALT_BYTES = 16;
const KEY_BYTES = 32;

/** The format the app wrote before salting: SHA-256 of the PIN, in hex. */
export function isUnsaltedHash(stored: string): boolean {
  return /^[0-9a-f]{64}$/.test(stored);
}

export async function derivePinHash(
  pin: string,
  salt: Uint8Array,
  iterations: number = PIN_ITERATIONS
): Promise<string> {
  const key = await pbkdf2Async(sha256, utf8ToBytes(pin), salt, { c: iterations, dkLen: KEY_BYTES });
  return `${PIN_KDF}$${iterations}$${bytesToHex(salt)}$${bytesToHex(key)}`;
}

/** Equal strings, compared without stopping at the first difference. */
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

/** Whether `pin` is the PIN `stored` was made from, in either format. */
export async function matchesPinHash(pin: string, stored: string): Promise<boolean> {
  if (pin.length === 0) return false;
  if (isUnsaltedHash(stored)) return sameText(bytesToHex(sha256(utf8ToBytes(pin))), stored);

  const [kdf, iterations, salt, key] = stored.split('$');
  if (kdf !== PIN_KDF || key === undefined || !/^\d+$/.test(iterations ?? '')) return false;
  try {
    const derived = await derivePinHash(pin, hexToBytes(salt), Number(iterations));
    return sameText(derived.split('$')[3], key);
  } catch {
    return false;
  }
}

/** Unsalted, or cheaper than today's cost: replace it on the next right PIN. */
export function needsRehash(stored: string): boolean {
  if (isUnsaltedHash(stored)) return true;
  const iterations = Number(stored.split('$')[1]);
  return !Number.isFinite(iterations) || iterations < PIN_ITERATIONS;
}
