/**
 * The first sync on a phone: whether the server already has this account's
 * months, and bringing them back if it does.
 *
 * # Why the first sync is different
 *
 * *Clear this phone* deletes the phone's copy and leaves the server's alone —
 * a client action that deleted server data is how a tester loses their account
 * by accident. So a student who clears the phone and sets up again has two
 * copies of their account: the server's, with its months, and the phone's
 * fresh one, whose allowance is a new row for a month the server already has.
 * The server allows one allowance per student per month. Pushed as usual, the
 * fresh allowance would be refused and sit there "not synced" for good, and
 * the new pockets would land beside the old ones.
 *
 * So until this phone has completed one sync for the account — after *Clear
 * this phone*, which forgets that it had, and equally on a new phone or a
 * reinstall — every sync first asks the server for the account's allowances.
 * If the server has one this phone does not, nothing is pushed: the sync is
 * *held*, the pill says so, and Settings offers to bring the server's copy
 * down in place of the phone's (`replaceWithServerCopy`). Nothing is ever
 * deleted on the server. If the server has nothing the phone lacks — a first
 * sync ever, or a phone that was never cleared — the push goes ahead, and
 * once it completes the check is not asked again.
 *
 * Relative imports, no React: tested under Node with the push's fake server.
 */

import type { Database } from '../db/types';
import {
  localAllowanceIds,
  replaceWithServerCopy,
  type ServerCopy,
  type ServerRow,
  type SyncedTable,
} from '../db/syncOutbox';
import { pushOutbox, type PushResult, type SyncBackend } from './push';

/** A month the server has for this account and this phone does not. */
export interface ServerOnlyPeriod {
  readonly allowanceId: string;
  /** ISO date. */
  readonly periodStart: string;
}

/** The server's allowances for this account that are not on this phone, oldest first. */
export async function serverOnlyPeriods(
  db: Database,
  backend: SyncBackend,
  userId: string
): Promise<ServerOnlyPeriod[]> {
  const server = await backend.rowsWhere('allowance', 'user_id', [userId]);
  const onPhone = localAllowanceIds(db, userId);
  return server
    .filter((row) => !onPhone.has(String(row.allowance_id)))
    .map((row) => ({ allowanceId: String(row.allowance_id), periodStart: String(row.period_start) }))
    .sort((a, b) => a.periodStart.localeCompare(b.periodStart));
}

export type SyncOutcome =
  | { readonly kind: 'held'; readonly serverOnly: readonly ServerOnlyPeriod[] }
  | { readonly kind: 'pushed'; readonly result: PushResult };

/**
 * One sync. `firstOnThisPhone` is true until a sync for this account has
 * completed on this phone; while it is, the server is asked first.
 */
export async function syncAccount(
  db: Database,
  backend: SyncBackend,
  userId: string,
  { firstOnThisPhone }: { firstOnThisPhone: boolean }
): Promise<SyncOutcome> {
  if (firstOnThisPhone) {
    const serverOnly = await serverOnlyPeriods(db, backend, userId);
    if (serverOnly.length > 0) return { kind: 'held', serverOnly };
  }
  return { kind: 'pushed', result: await pushOutbox(db, backend, userId) };
}

/**
 * Everything the server holds for this account, read through the same
 * ownership chain the RLS policies walk: the account's own rows by `user_id`,
 * then each child table by its parents' ids.
 */
export async function fetchServerCopy(backend: SyncBackend, userId: string): Promise<ServerCopy> {
  const ids = (rows: readonly ServerRow[], column: string) => rows.map((row) => String(row[column]));
  const own = (table: SyncedTable) => backend.rowsWhere(table, 'user_id', [userId]);

  const appUser = await own('app_user');
  const templates = await own('user_pocket_template');
  const allowances = await own('allowance');
  const goals = await own('savings_goal');
  const lists = await own('shopping_list');
  const pockets = await backend.rowsWhere('budget_pocket', 'allowance_id', ids(allowances, 'allowance_id'));
  const pocketIds = ids(pockets, 'pocket_id');
  const spends = await backend.rowsWhere('transaction_record', 'pocket_id', pocketIds);
  const rollovers = await backend.rowsWhere('pocket_rollover', 'from_pocket_id', pocketIds);
  const items = await backend.rowsWhere('shopping_list_item', 'list_id', ids(lists, 'list_id'));

  return new Map<SyncedTable, readonly ServerRow[]>([
    ['app_user', appUser],
    ['user_pocket_template', templates],
    ['allowance', allowances],
    ['savings_goal', goals],
    ['budget_pocket', pockets],
    ['transaction_record', spends],
    ['pocket_rollover', rollovers],
    ['shopping_list', lists],
    ['shopping_list_item', items],
  ]);
}

/**
 * *Bring back the server's copy*: reads the whole account first, then
 * replaces the phone's rows in one transaction. A read that fails part-way —
 * signal lost on the fifth table — throws before anything on the phone has
 * changed.
 */
export async function bringBackServerCopy(
  db: Database,
  backend: SyncBackend,
  userId: string
): Promise<{ readonly periods: number }> {
  const copy = await fetchServerCopy(backend, userId);
  db.transaction((tx) => replaceWithServerCopy(tx, userId, copy));
  return { periods: copy.get('allowance')?.length ?? 0 };
}
