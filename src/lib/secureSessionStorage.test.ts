import { describe, it, expect, beforeEach, vi } from 'vitest';

/**
 * The keychain is a native module, so it is faked here — but the fake enforces
 * the thing that matters: a hard per-value size limit, which is what the
 * chunking exists for. A version of this adapter that stored the value whole
 * would fail these tests exactly as it fails on a real handset.
 */
const PLATFORM_LIMIT = 2048;
const store = new Map<string, string>();

vi.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => store.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => {
    if (value.length > PLATFORM_LIMIT) {
      throw new Error(`value too large for the keychain: ${value.length}`);
    }
    store.set(key, value);
  },
  deleteItemAsync: async (key: string) => {
    store.delete(key);
  },
}));

const { secureSessionStorage } = await import('./secureSessionStorage');

/** A session the size Supabase actually produces: two JWTs and a user object. */
function realisticSession(): string {
  return JSON.stringify({
    access_token: 'a'.repeat(900),
    refresh_token: 'r'.repeat(64),
    expires_at: 1_767_225_600,
    user: { id: 'x'.repeat(36), email: 'naledi@dut4life.ac.za', meta: 'm'.repeat(1500) },
  });
}

beforeEach(() => store.clear());

describe('secureSessionStorage', () => {
  it('reads back nothing when nothing was written', async () => {
    expect(await secureSessionStorage.getItem('session')).toBeNull();
  });

  it('round-trips a short value', async () => {
    await secureSessionStorage.setItem('session', 'small');
    expect(await secureSessionStorage.getItem('session')).toBe('small');
  });

  it('round-trips a session past the platform limit', async () => {
    const session = realisticSession();
    expect(session.length).toBeGreaterThan(PLATFORM_LIMIT);

    await secureSessionStorage.setItem('session', session);

    expect(await secureSessionStorage.getItem('session')).toBe(session);
    // Stored in pieces, none of which the platform would reject.
    for (const value of store.values()) {
      expect(value.length).toBeLessThanOrEqual(PLATFORM_LIMIT);
    }
  });

  it('leaves no tail behind when a long value is replaced by a short one', async () => {
    await secureSessionStorage.setItem('session', realisticSession());
    await secureSessionStorage.setItem('session', 'signed out and back in');

    // Without the cleanup this reads back with the old session's tail attached.
    expect(await secureSessionStorage.getItem('session')).toBe(
      'signed out and back in'
    );
  });

  it('removes every chunk', async () => {
    await secureSessionStorage.setItem('session', realisticSession());
    await secureSessionStorage.removeItem('session');

    expect(await secureSessionStorage.getItem('session')).toBeNull();
    expect(store.size).toBe(0);
  });

  it('reports a half-written value as absent rather than returning a fragment', async () => {
    const session = realisticSession();
    await secureSessionStorage.setItem('session', session);
    // A crash mid-write, or a restore that dropped a key.
    store.delete('session.1');

    // A partial session would fail to parse deep inside the auth client; the
    // student signs in again instead.
    expect(await secureSessionStorage.getItem('session')).toBeNull();
  });

  it('round-trips an empty string as an empty string, not as absent', async () => {
    await secureSessionStorage.setItem('session', '');
    expect(await secureSessionStorage.getItem('session')).toBe('');
  });

  it('keeps two keys apart', async () => {
    await secureSessionStorage.setItem('a', realisticSession());
    await secureSessionStorage.setItem('b', 'other');

    expect(await secureSessionStorage.getItem('b')).toBe('other');
    await secureSessionStorage.removeItem('b');
    expect(await secureSessionStorage.getItem('a')).not.toBeNull();
  });
});
