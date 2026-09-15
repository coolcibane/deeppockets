/**
 * The Supabase client.
 *
 * One instance for the whole app. The publishable key is public by design — it
 * identifies the project and carries no privileges of its own; row-level
 * security on the server is what decides what a request may see. The Groq key
 * is a different matter entirely and appears nowhere in this codebase: it
 * lives in Supabase secrets and is read only by the `search-enrich` Edge
 * Function, so a decompiled APK yields nothing that can spend money.
 */

import { createClient } from '@supabase/supabase-js';
import { secureSessionStorage } from './secureSessionStorage';

/**
 * Read at build time by Expo, which inlines any `EXPO_PUBLIC_`-prefixed
 * variable into the bundle. The check is eager on purpose: a missing URL
 * surfaces here, at startup, rather than as an opaque network failure on the
 * first sign-in.
 */
function requiredEnv(name: string, value: string | undefined): string {
  if (value === undefined || value === '') {
    throw new Error(
      `${name} is not set. Copy .env.example to .env and fill it in.`
    );
  }
  return value;
}

export const SUPABASE_URL = requiredEnv(
  'EXPO_PUBLIC_SUPABASE_URL',
  process.env.EXPO_PUBLIC_SUPABASE_URL
);

/**
 * The project's publishable key, in either of the two formats Supabase now
 * issues.
 *
 * New projects get `sb_publishable_…`; the older ones get a JWT that the
 * dashboard still labels "anon". They are interchangeable at this call site,
 * so both variable names are accepted and the newer one wins. Keeping the old
 * name working means an existing `.env` on a teammate's machine does not break
 * the moment they pull this commit.
 */
const SUPABASE_PUBLISHABLE_KEY = requiredEnv(
  'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    /** NFR4. The keychain, not AsyncStorage. See `secureSessionStorage`. */
    storage: secureSessionStorage,

    /** Refresh in the background so a student is not signed out mid-shop. */
    autoRefreshToken: true,

    /** Survive an app restart, which on a handset happens constantly. */
    persistSession: true,

    /**
     * Off on native, and this one matters: the default parses
     * `window.location` looking for an OAuth fragment. There is no
     * `window.location` in React Native, and leaving it on makes the client
     * throw during initialisation on a device.
     */
    detectSessionInUrl: false,
  },

  global: {
    /**
     * The edge gateway wants `apikey` as well as the bearer token.
     *
     * supabase-js sets `apikey` itself on PostgREST and GoTrue calls, but once
     * a student is signed in, `functions.invoke` sends `Authorization: Bearer
     * <their access token>` and the gateway in front of Edge Functions rejects
     * the request as unauthenticated unless `apikey` is there too. Setting it
     * globally covers every transport at once and costs nothing on the calls
     * that were already sending it.
     */
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
  },
});

/** What a Settings screen needs to say about the backend, and nothing more. */
export type SupabaseReachability =
  | { status: 'reachable'; latencyMs: number }
  | { status: 'unreachable'; detail: string };

/**
 * Asks the backend whether it is there.
 *
 * Deliberately hits GoTrue's health endpoint rather than a table: it needs no
 * session, touches no row-level security policy, and so answers the question a
 * tester actually has — "is the server reachable from this phone, on this
 * network" — without confusing it with "am I allowed to read anything".
 *
 * Never throws. A connectivity check that can crash the screen reporting
 * connectivity is not much use.
 */
export async function checkSupabaseReachable(
  timeoutMs = 5000
): Promise<SupabaseReachability> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      signal: controller.signal,
    });

    if (!response.ok) {
      return { status: 'unreachable', detail: `HTTP ${response.status}` };
    }
    return { status: 'reachable', latencyMs: Date.now() - startedAt };
  } catch (error) {
    // An abort here is our own timeout, which from a tester's point of view is
    // the same story as a refused connection: the server did not answer.
    const detail =
      error instanceof Error && error.name === 'AbortError'
        ? `no response in ${timeoutMs} ms`
        : error instanceof Error
          ? error.message
          : 'unknown error';
    return { status: 'unreachable', detail };
  } finally {
    clearTimeout(timer);
  }
}
