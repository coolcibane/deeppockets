/**
 * FR15 — deleting the account, on the server. Never throws.
 *
 * The `delete-account` Edge Function deletes the user the session names;
 * everything the student owns cascades from it. See its header for what goes
 * and what cannot be found to go (unlinked welfare requests).
 */

export type DeleteAnswer =
  | { readonly ok: true }
  | { readonly ok: false; readonly offline: boolean; readonly message: string };

export async function deleteAccountOnServer(): Promise<DeleteAnswer> {
  try {
    const { supabase } = await import('./supabase');
    const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
    if (error === null) return { ok: true };
    // supabase-js names a request that never reached the server this way.
    return { ok: false, offline: error.name === 'FunctionsFetchError', message: error.message };
  } catch (error) {
    return { ok: false, offline: true, message: error instanceof Error ? error.message : String(error) };
  }
}
