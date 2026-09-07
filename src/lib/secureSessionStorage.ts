/**
 * Session storage backed by the device keychain.
 *
 * NFR4. A Supabase session is a bearer credential: anything holding it can act
 * as the student until it expires. AsyncStorage writes to an unencrypted file
 * in the app's sandbox, readable on a rooted or jailbroken handset and by
 * anything that can read a backup. `expo-secure-store` writes to the iOS
 * keychain and to Android's EncryptedSharedPreferences, which is where a
 * credential belongs.
 *
 * # Why the chunking
 *
 * SecureStore's own documentation warns that large values can be rejected by
 * the platform, and historically iOS refused anything much past 2048 bytes. A
 * Supabase session is an access token, a refresh token and a serialised user
 * object, which routinely runs past that. Storing it whole works in
 * development against a small user record and then fails on a real account —
 * the worst kind of bug, because it looks like an auth problem.
 *
 * So a value is split across numbered keys, with an index key recording how
 * many there are. Reading reassembles them; writing rewrites the index first
 * and cleans up any chunks the previous, longer value left behind.
 */

import * as SecureStore from 'expo-secure-store';

/**
 * Comfortably under the platform limit, in characters. SecureStore counts
 * bytes and a UTF-8 character can be up to four of them, so the margin is
 * deliberate rather than tuned.
 */
const CHUNK_SIZE = 1536;

/** How many chunks a key currently occupies. */
function indexKeyFor(key: string): string {
  return `${key}.chunks`;
}

function chunkKeyFor(key: string, index: number): string {
  return `${key}.${index}`;
}

async function readChunkCount(key: string): Promise<number> {
  const raw = await SecureStore.getItemAsync(indexKeyFor(key));
  if (raw === null) return 0;
  const count = Number.parseInt(raw, 10);
  return Number.isInteger(count) && count > 0 ? count : 0;
}

/**
 * Removes chunks from `from` upwards until one is missing.
 *
 * Used both to clear a value and to tidy up after a write that needed fewer
 * chunks than the value it replaced. Without that second case a shorter
 * session would be read back with the tail of the previous one attached.
 */
async function deleteChunksFrom(key: string, from: number): Promise<void> {
  for (let index = from; ; index++) {
    const chunkKey = chunkKeyFor(key, index);
    const existing = await SecureStore.getItemAsync(chunkKey);
    if (existing === null) return;
    await SecureStore.deleteItemAsync(chunkKey);
  }
}

/**
 * The `SupportedStorage` shape supabase-js expects: `getItem`, `setItem` and
 * `removeItem`, each allowed to be async.
 */
export const secureSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    const count = await readChunkCount(key);
    if (count === 0) return null;

    const parts: string[] = [];
    for (let index = 0; index < count; index++) {
      const part = await SecureStore.getItemAsync(chunkKeyFor(key, index));
      // A missing chunk means a half-written value — a crash mid-write, or a
      // restore that dropped a key. A partial session is worse than none: it
      // would fail to parse somewhere deep inside the auth client. Report it
      // as absent and let the student sign in again.
      if (part === null) return null;
      parts.push(part);
    }
    return parts.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    const chunks: string[] = [];
    for (let offset = 0; offset < value.length; offset += CHUNK_SIZE) {
      chunks.push(value.slice(offset, offset + CHUNK_SIZE));
    }
    // An empty string is still a value, and still needs one chunk to hold it.
    if (chunks.length === 0) chunks.push('');

    for (let index = 0; index < chunks.length; index++) {
      await SecureStore.setItemAsync(chunkKeyFor(key, index), chunks[index]);
    }
    await SecureStore.setItemAsync(indexKeyFor(key), String(chunks.length));
    // Anything the previous, longer value left behind.
    await deleteChunksFrom(key, chunks.length);
  },

  async removeItem(key: string): Promise<void> {
    await SecureStore.deleteItemAsync(indexKeyFor(key));
    await deleteChunksFrom(key, 0);
  },
};
