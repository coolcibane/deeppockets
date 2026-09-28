/**
 * Row-level security, shown from inside the app rather than the SQL console.
 *
 * Two questions, asked with the student's own session — exactly what the push
 * uses, and no more:
 *
 * 1. **Reading.** Ask the server how many student accounts it has. RLS answers
 *    for this account alone, so the honest answer is one.
 * 2. **Writing.** Try to put an allowance into an account that is not this
 *    one. RLS refuses it (`42501`). The id is the nil uuid, which is no one's:
 *    were the policy ever missing, the foreign key would still refuse the row,
 *    so the check can never write anything anywhere.
 */

import { supabase } from '@/lib/supabase';

export interface ServerCheck {
  /** How many `app_user` rows the server let this session see. */
  readonly visibleAccounts: number | null;
  /** What happened to the write into another account. */
  readonly foreignWrite: 'refused-by-rls' | 'refused-otherwise' | 'accepted' | 'unreachable';
  readonly detail: string;
}

const NOBODY = '00000000-0000-0000-0000-000000000000';

export async function runServerCheck(): Promise<ServerCheck> {
  const read = await supabase.from('app_user').select('user_id', { count: 'exact', head: true });
  if (read.status === 0) {
    return { visibleAccounts: null, foreignWrite: 'unreachable', detail: read.error?.message ?? 'No connection' };
  }

  const write = await supabase.from('allowance').insert({
    user_id: NOBODY,
    amount_cents: 100,
    period_start: '2000-01-07',
    period_end: '2000-02-03',
  });

  const foreignWrite =
    write.status === 0
      ? 'unreachable'
      : write.error === null
        ? 'accepted'
        : write.error.code === '42501'
          ? 'refused-by-rls'
          : 'refused-otherwise';

  return {
    visibleAccounts: read.count ?? null,
    foreignWrite,
    detail: write.error?.message ?? '',
  };
}
