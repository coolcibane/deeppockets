/**
 * The Supabase client.
 *
 * One instance for the whole app. The anon key is public by design — it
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

const SUPABASE_ANON_KEY = requiredEnv(
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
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
});
