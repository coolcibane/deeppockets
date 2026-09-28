import { describe, expect, it } from 'vitest';

import { PIN_ITERATIONS, derivePinHash, isUnsaltedHash, matchesPinHash, needsRehash } from './pinHash';

const SALT = new Uint8Array(16).map((_, i) => i);

describe('PIN hashing (NFR4)', () => {
  it('is salted PBKDF2-SHA256, in a format that carries its own cost', async () => {
    const stored = await derivePinHash('4821', SALT);

    expect(stored).toMatch(new RegExp(`^pbkdf2-sha256\\$${PIN_ITERATIONS}\\$[0-9a-f]{32}\\$[0-9a-f]{64}$`));
    expect(await matchesPinHash('4821', stored)).toBe(true);
    expect(await matchesPinHash('4822', stored)).toBe(false);
  });

  it('gives the same PIN a different hash under a different salt', async () => {
    const other = new Uint8Array(16).fill(7);
    expect(await derivePinHash('4821', SALT)).not.toBe(await derivePinHash('4821', other));
  });

  it('still opens with a PIN stored the old way, and asks for it to be replaced', async () => {
    // SHA-256 of "1234", as expo-crypto wrote it before 2026-09-28.
    const legacy = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';

    expect(isUnsaltedHash(legacy)).toBe(true);
    expect(await matchesPinHash('1234', legacy)).toBe(true);
    expect(await matchesPinHash('4321', legacy)).toBe(false);
    expect(needsRehash(legacy)).toBe(true);
  });

  it('asks for a cheaper hash to be replaced, and leaves today’s alone', async () => {
    expect(needsRehash(await derivePinHash('4821', SALT, 1000))).toBe(true);
    expect(needsRehash(await derivePinHash('4821', SALT))).toBe(false);
  });

  it('refuses anything it cannot read, and an empty PIN', async () => {
    expect(await matchesPinHash('4821', 'pbkdf2-sha256$x$00$00')).toBe(false);
    expect(await matchesPinHash('4821', 'something else')).toBe(false);
    expect(await matchesPinHash('', await derivePinHash('', SALT))).toBe(false);
  });
});
