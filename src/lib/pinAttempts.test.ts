import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-sqlite/kv-store', () => ({ default: {} }));

const { MAX_WRONG_PINS, pinWarning } = await import('./pinAttempts');

describe('the five-wrong-PINs warning (NFR4)', () => {
  it('says nothing for the first slips, then counts down', () => {
    expect(MAX_WRONG_PINS).toBe(5);
    expect(pinWarning(0)).toBeNull();
    expect(pinWarning(2)).toBeNull();
    expect(pinWarning(3)).toBe('2 more wrong PINs sign you out. Your password gets you back in.');
    expect(pinWarning(4)).toBe('1 more wrong PIN signs you out. Your password gets you back in.');
    expect(pinWarning(5)).toBeNull();
  });
});
