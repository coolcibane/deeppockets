/**
 * The push's server: Supabase's REST API, as the signed-in student.
 *
 * Every request carries the student's own session, never a service key — so
 * every row the push sends passes the RLS policies in `schema_v4.sql` or is
 * refused by them. That is also what makes RLS visible from inside the app
 * (see Settings' server check): the push is the app's own proof that the
 * policies hold, because it has no way round them.
 *
 * # Three kinds of failure, told apart
 *
 * - No answer at all — no signal, res wifi down, a timeout. postgrest-js
 *   reports these as status 0. The push stops and everything stays pending.
 * - 401: the session has gone. The push stops until someone signs in.
 * - Any other answer: the server read the row and said no. That row is
 *   refused (`RejectedError`) and the push carries on with the rest.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

import type { ServerRow, SyncedTable } from '../db/syncOutbox';
import {
  OfflineError,
  RejectedError,
  SignedOutError,
  type ServerVersion,
  type SyncBackend,
} from './push';

/**
 * How long one request may take before it counts as no answer. A request that
 * hangs on a dead connection would otherwise hold the pill on "Syncing" until
 * the OS gave up, which on some handsets is minutes.
 */
export const PUSH_TIMEOUT_MS = 15_000;

interface PostgrestFailure {
  readonly message: string;
  readonly code?: string;
}

function failure(error: PostgrestFailure | null, status: number): Error | null {
  if (error === null) return null;
  if (status === 0) return new OfflineError(error.message);
  if (status === 401) return new SignedOutError(error.message);
  return new RejectedError(error.message, error.code ?? null);
}

async function withTimeout<T>(run: (signal: AbortSignal) => PromiseLike<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PUSH_TIMEOUT_MS);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export function supabaseBackend(client: SupabaseClient): SyncBackend {
  return {
    async versions(table: SyncedTable, pk: string, ids: readonly string[]) {
      const columns = table === 'budget_pocket' ? `${pk},updated_at,allocated_amount` : `${pk},updated_at`;
      const { data, error, status } = await withTimeout((signal) =>
        client.from(table).select(columns).in(pk, [...ids]).abortSignal(signal)
      );
      const failed = failure(error, status);
      if (failed !== null) throw failed;

      const out = new Map<string, ServerVersion>();
      for (const row of (data ?? []) as unknown as Record<string, unknown>[]) {
        out.set(String(row[pk]), {
          updatedAt: Date.parse(String(row.updated_at)),
          allocatedCents: row.allocated_amount === undefined ? undefined : Number(row.allocated_amount),
        });
      }
      return out;
    },

    async upsert(table: SyncedTable, pk: string, rows: readonly ServerRow[]) {
      const { error, status } = await withTimeout((signal) =>
        client.from(table).upsert([...rows], { onConflict: pk }).abortSignal(signal)
      );
      const failed = failure(error, status);
      if (failed !== null) throw failed;
    },

    async remove(table: string, pk: string, ids: readonly string[]) {
      const { error, status } = await withTimeout((signal) =>
        client.from(table).delete().in(pk, [...ids]).abortSignal(signal)
      );
      const failed = failure(error, status);
      if (failed !== null) throw failed;
    },
  };
}
