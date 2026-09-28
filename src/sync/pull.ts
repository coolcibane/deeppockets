/**
 * A phone meeting an account that already has months on the server: finding
 * them, and bringing them back.
 *
 * # Before onboarding
 *
 * The first place it is asked is the gate that decides whether onboarding
 * runs (`ServerCopyGate`). A phone with no month of its own asks the server
 * for the account's months (`monthsToRestore`); if there are any, the student
 * is offered them back and skips onboarding — choosing a PIN for this phone is
 * all that is left, because the PIN is never on the server. Only if they
 * decline, or the server has nothing, does onboarding run. A student who set
 * up seven pockets and then had them replaced would think the app lost their
 * work, so the offer comes before any is set up.
 *
 * # After onboarding: the backstop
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
 * The gate cannot always ask — no signal when onboarding starts — and a
 * student may decline. So, as well, until this phone has completed one sync
 * for the account — after *Clear this phone*, which forgets that it had, and
 * equally on a new phone or a reinstall — every sync first asks the server for
 * the account's allowances.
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
  type PhoneCredentials,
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

/**
 * The gate's question: the months to offer back before onboarding. Empty when
 * the phone has any month of its own for this account — replacing it at the
 * gate would delete work nobody was asked about, and Settings' offer covers
 * that phone once it syncs.
 */
export async function monthsToRestore(
  db: Database,
  backend: SyncBackend,
  userId: string
): Promise<ServerOnlyPeriod[]> {
  if (localAllowanceIds(db, userId).size > 0) return [];
  return serverOnlyPeriods(db, backend, userId);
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
  const preferences = await own('user_preference');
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
    ['user_preference', preferences],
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
 * The gate's restore, once the student has chosen a PIN for this phone: the
 * copy fetched when they said yes, written in one transaction.
 */
export function restoreServerCopy(
  db: Database,
  userId: string,
  copy: ServerCopy,
  credentials: PhoneCredentials
): void {
  db.transaction((tx) => replaceWithServerCopy(tx, userId, copy, credentials));
}

/**
 * *Bring back the server's copy* in Settings: reads the whole account first,
 * then replaces the phone's rows in one transaction, keeping this phone's PIN. A read that fails part-way —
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
