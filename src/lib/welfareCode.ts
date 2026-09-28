/**
 * The code a welfare request is known by (FR10) — the only link between a
 * student and their request, and it lives on their phone.
 *
 * `DP-7K3M-Q9X4`: eight characters from an alphabet with no 0, O, 1 or I, so
 * it can be read aloud across a counter and typed by staff without a
 * mistake. 32 letters to the power of eight is about 10^12 codes, which is
 * too many to guess another student's by trying.
 *
 * Pure: no React, no expo. The randomness comes in as bytes and the hashing is
 * `welfare.ts`'s, so the format is tested here.
 */

/** 32 symbols, so a random byte maps to one without bias (256 = 8 × 32). */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 8;

/** A code from eight random bytes: `DP-` and two groups of four. */
export function codeFromBytes(bytes: Uint8Array): string {
  if (bytes.length < CODE_LENGTH) throw new RangeError('a code needs eight random bytes');
  const chars = Array.from(bytes.slice(0, CODE_LENGTH), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]);
  return `DP-${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

/** What is hashed: upper case, no spaces — the way staff are told to type it. */
export function normaliseCode(input: string): string {
  return input.toUpperCase().replace(/\s+/g, '');
}
