import { describe, expect, it } from 'vitest';

import { CODE_ALPHABET, codeFromBytes, normaliseCode } from './welfareCode';

describe('welfare codes (FR10)', () => {
  it('reads DP- and two groups of four, from an alphabet with no look-alikes', () => {
    const code = codeFromBytes(new Uint8Array([0, 1, 2, 3, 31, 32, 255, 100]));

    expect(code).toMatch(/^DP-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(code).toBe('DP-ABCD-9A9E');
    expect(CODE_ALPHABET).not.toMatch(/[01OI]/);
    expect(CODE_ALPHABET).toHaveLength(32);
  });

  it('refuses too few bytes', () => {
    expect(() => codeFromBytes(new Uint8Array(4))).toThrow(RangeError);
  });

  it('normalises what staff type to what was hashed', () => {
    expect(normaliseCode('dp-7k3m - q9x4')).toBe('DP-7K3M-Q9X4');
  });
});
