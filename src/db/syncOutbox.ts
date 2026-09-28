/**
 * The outbox: what this phone owes the server, read out of the tables that
 * already record it.
 *
 * Every local write marks its row `sync_status = 'PENDING'` and stamps
 * `updated_at` (see `schema.ts`, `syncColumns`), and every delete the server
 * should hear about leaves a `sync_deletion` row. Nothing drained either until
 * the push existed. This file is its database half: which rows are pending,
 * what each one looks like to the server, and how a row is marked once the
 * server has it. `sync/push.ts` is the half that talks to the network.
 *
 * # Only the signed-in student's rows
 *
 * A phone can hold a second student's rows (one signed out, another signed
 * in). Each table is read through its ownership chain — the same chain the
 * server's RLS policies walk — so a push never offers the server a row it
 * would, rightly, refuse.
 *
 * # What the server does not get
 *
 * The local-only columns listed in `schema.ts`: `pin_hash` and
 * `biometric_enabled` (never), `sync_status` and the local `updated_at`
 * semantics (the machinery itself), `allowance.disbursed_on` and
 * `pocket_rollover.was_user_override` (real data with no server column).
 * `budget_pocket.spent_amount` is left out too: the server keeps it with its
 * own trigger from the transactions, and a pushed figure would fight it.
 *
 * `transaction_record.product_id` and `retailer_id` go as null. On the server
 * they are foreign keys onto its own catalogue's uuids, and the handset's
 * catalogue ids (`prd-…`, `ret-…`) are neither uuids nor rows there. What was
 * bought stays on the phone; the server gets the spend. List lines keep theirs,
 * because `shopping_list_item`'s are text on both sides.
 *
 * Synchronous, matching the driver. See `types.ts`.
 */

import { and, eq, inArray, sql, type SQL } from 'drizzle-orm';

import { SyncStatus } from '../domain/models/enums';
import {
  allowance,
  appUser,
  budgetPocket,
  pocketRollover,
  savingsGoal,
  shoppingList,
  shoppingListItem,
  syncDeletion,
  transactionRecord,
  userPocketTemplate,
} from './schema';
import type { Readable, Transactor } from './types';

/** A row as the server's PostgREST takes it: snake_case, ISO instants. */
export type ServerRow = Record<string, string | number | boolean | null>;

/** One row waiting to go: the server's shape, and what to check on the way. */
export interface OutboxRow {
  readonly id: string;
  /** The local `updated_at`, ms. Sent, compared against the server's, and re-checked before marking synced. */
  readonly updatedAt: number;
  readonly row: ServerRow;
}

const iso = (ms: number | null): string | null => (ms === null ? null : new Date(ms).toISOString());

/**
 * The tables the push drains, in foreign-key order: a parent is always sent
 * before anything that points at it, so a batch never names a row the server
 * does not have yet.
 */
export const SYNCED_TABLES = [
  'app_user',
  'user_pocket_template',
  'allowance',
  'savings_goal',
  'budget_pocket',
  'transaction_record',
  'pocket_rollover',
  'shopping_list',
  'shopping_list_item',
] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];

/** Each table's primary key column on the server. */
export const PRIMARY_KEY: Record<SyncedTable, string> = {
  app_user: 'user_id',
  user_pocket_template: 'template_id',
  allowance: 'allowance_id',
  savings_goal: 'goal_id',
  budget_pocket: 'pocket_id',
  transaction_record: 'transaction_id',
  pocket_rollover: 'rollover_id',
  shopping_list: 'list_id',
  shopping_list_item: 'item_id',
};

/** Tables a local delete can reach the server for, children before parents. */
export const DELETABLE_TABLES = ['shopping_list_item', 'shopping_list', 'savings_goal'] as const;
export type DeletableTable = (typeof DELETABLE_TABLES)[number];

// Ownership chains, as SQL conditions — the RLS policies' own joins.
const ownsAllowance = (userId: string, column: SQL) =>
  sql`${column} IN (SELECT ${allowance.allowanceId} FROM ${allowance} WHERE ${allowance.userId} = ${userId})`;
const ownsPocket = (userId: string, column: SQL) =>
  sql`${column} IN (SELECT ${budgetPocket.pocketId} FROM ${budgetPocket} JOIN ${allowance} ON ${allowance.allowanceId} = ${budgetPocket.allowanceId} WHERE ${allowance.userId} = ${userId})`;

/** Every row this student owes the server, table by table, in `SYNCED_TABLES` order. */
export function pendingRows(tx: Readable, userId: string): Map<SyncedTable, OutboxRow[]> {
  const pending = SyncStatus.pending;
  const out = new Map<SyncedTable, OutboxRow[]>();

  out.set(
    'app_user',
    tx.select().from(appUser)
      .where(and(eq(appUser.userId, userId), eq(appUser.syncStatus, pending)))
      .all()
      .map((r) => ({
        id: r.userId,
        updatedAt: r.updatedAt,
        row: {
          user_id: r.userId,
          display_name: r.displayName,
          onboarded_at: iso(r.onboardedAt),
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'user_pocket_template',
    tx.select().from(userPocketTemplate)
      .where(and(eq(userPocketTemplate.userId, userId), eq(userPocketTemplate.syncStatus, pending)))
      .all()
      .map((r) => ({
        id: r.templateId,
        updatedAt: r.updatedAt,
        row: {
          template_id: r.templateId,
          user_id: r.userId,
          name: r.name,
          is_essential: r.isEssential,
          colour_index: r.colourIndex,
          icon_key: r.iconKey,
          display_order: r.displayOrder,
          rollover_policy: r.rolloverPolicy,
          is_active: r.isActive,
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'allowance',
    tx.select().from(allowance)
      .where(and(eq(allowance.userId, userId), eq(allowance.syncStatus, pending)))
      .all()
      .map((r) => ({
        id: r.allowanceId,
        updatedAt: r.updatedAt,
        row: {
          allowance_id: r.allowanceId,
          user_id: r.userId,
          amount_cents: r.amountCents,
          period_start: r.periodStart,
          period_end: r.periodEnd,
          payout_status: r.payoutStatus,
          source: r.source,
          is_closed: r.isClosed,
          closed_at: iso(r.closedAt),
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'savings_goal',
    tx.select().from(savingsGoal)
      .where(and(eq(savingsGoal.userId, userId), eq(savingsGoal.syncStatus, pending)))
      .all()
      .map((r) => ({
        id: r.goalId,
        updatedAt: r.updatedAt,
        row: {
          goal_id: r.goalId,
          user_id: r.userId,
          name: r.name,
          target_amount: r.targetAmount,
          saved_amount: r.savedAmount,
          is_default_sweep: r.isDefaultSweep,
          is_system: r.isSystem,
          target_date: r.targetDate,
          achieved_at: iso(r.achievedAt),
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'budget_pocket',
    tx.select().from(budgetPocket)
      .where(and(eq(budgetPocket.syncStatus, pending), ownsAllowance(userId, sql`${budgetPocket.allowanceId}`)))
      .all()
      .map((r) => ({
        id: r.pocketId,
        updatedAt: r.updatedAt,
        row: {
          pocket_id: r.pocketId,
          allowance_id: r.allowanceId,
          template_id: r.templateId,
          allocated_amount: r.allocatedAmount,
          carried_in_amount: r.carriedInAmount,
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'transaction_record',
    tx.select().from(transactionRecord)
      .where(and(eq(transactionRecord.syncStatus, pending), ownsPocket(userId, sql`${transactionRecord.pocketId}`)))
      .all()
      .map((r) => ({
        id: r.transactionId,
        updatedAt: r.updatedAt,
        row: {
          transaction_id: r.transactionId,
          pocket_id: r.pocketId,
          product_id: null,
          retailer_id: null,
          amount_cents: r.amountCents,
          description: r.description,
          occurred_at: iso(r.occurredAt),
          entry_method: r.entryMethod,
          ocr_confidence: r.ocrConfidence,
          was_override: r.wasOverride,
          override_reason: r.overrideReason,
          voided_at: iso(r.voidedAt),
          sync_status: SyncStatus.synced,
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'pocket_rollover',
    tx.select().from(pocketRollover)
      .where(and(eq(pocketRollover.syncStatus, pending), ownsPocket(userId, sql`${pocketRollover.fromPocketId}`)))
      .all()
      .map((r) => ({
        id: r.rolloverId,
        updatedAt: r.updatedAt,
        row: {
          rollover_id: r.rolloverId,
          from_pocket_id: r.fromPocketId,
          to_pocket_id: r.toPocketId,
          to_goal_id: r.toGoalId,
          amount_cents: r.amountCents,
          action_taken: r.actionTaken,
          closed_at: iso(r.closedAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'shopping_list',
    tx.select().from(shoppingList)
      .where(and(eq(shoppingList.userId, userId), eq(shoppingList.syncStatus, pending)))
      .all()
      .map((r) => ({
        id: r.listId,
        updatedAt: r.updatedAt,
        row: {
          list_id: r.listId,
          user_id: r.userId,
          template_id: r.templateId,
          name: r.name,
          logged_transaction_id: r.loggedTransactionId,
          logged_at: iso(r.loggedAt),
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  out.set(
    'shopping_list_item',
    tx.select().from(shoppingListItem)
      .where(
        and(
          eq(shoppingListItem.syncStatus, pending),
          sql`${shoppingListItem.listId} IN (SELECT ${shoppingList.listId} FROM ${shoppingList} WHERE ${shoppingList.userId} = ${userId})`
        )
      )
      .all()
      .map((r) => ({
        id: r.itemId,
        updatedAt: r.updatedAt,
        row: {
          item_id: r.itemId,
          list_id: r.listId,
          product_id: r.productId,
          retailer_id: r.retailerId,
          name: r.name,
          quantity: r.quantity,
          price_cents: r.priceCents,
          checked_at: iso(r.checkedAt),
          position: r.position,
          created_at: iso(r.createdAt),
          updated_at: iso(r.updatedAt),
        },
      }))
  );

  return out;
}

/** How many rows are waiting and how many are stuck, for the pill and Settings. */
export interface OutboxCounts {
  readonly pending: number;
  readonly conflicts: number;
  readonly deletions: number;
}

export function outboxCounts(tx: Readable, userId: string): OutboxCounts {
  let pending = 0;
  for (const rows of pendingRows(tx, userId).values()) pending += rows.length;
  return {
    pending,
    conflicts: conflictsFor(tx, userId).length,
    deletions: pendingDeletions(tx, userId).length,
  };
}

/** A row the push could not land, and the table it is in. */
export interface ConflictRow {
  readonly table: SyncedTable;
  readonly id: string;
}

/** Every row this student has marked CONFLICT. */
export function conflictsFor(tx: Readable, userId: string): ConflictRow[] {
  // The pending reader's ownership rules, asked of the other status.
  const out: ConflictRow[] = [];
  const conflict = SyncStatus.conflict;
  const push = (table: SyncedTable, ids: string[]) => ids.forEach((id) => out.push({ table, id }));

  push('app_user', tx.select({ id: appUser.userId }).from(appUser).where(and(eq(appUser.userId, userId), eq(appUser.syncStatus, conflict))).all().map((r) => r.id));
  push('user_pocket_template', tx.select({ id: userPocketTemplate.templateId }).from(userPocketTemplate).where(and(eq(userPocketTemplate.userId, userId), eq(userPocketTemplate.syncStatus, conflict))).all().map((r) => r.id));
  push('allowance', tx.select({ id: allowance.allowanceId }).from(allowance).where(and(eq(allowance.userId, userId), eq(allowance.syncStatus, conflict))).all().map((r) => r.id));
  push('savings_goal', tx.select({ id: savingsGoal.goalId }).from(savingsGoal).where(and(eq(savingsGoal.userId, userId), eq(savingsGoal.syncStatus, conflict))).all().map((r) => r.id));
  push('budget_pocket', tx.select({ id: budgetPocket.pocketId }).from(budgetPocket).where(and(eq(budgetPocket.syncStatus, conflict), ownsAllowance(userId, sql`${budgetPocket.allowanceId}`))).all().map((r) => r.id));
  push('transaction_record', tx.select({ id: transactionRecord.transactionId }).from(transactionRecord).where(and(eq(transactionRecord.syncStatus, conflict), ownsPocket(userId, sql`${transactionRecord.pocketId}`))).all().map((r) => r.id));
  push('pocket_rollover', tx.select({ id: pocketRollover.rolloverId }).from(pocketRollover).where(and(eq(pocketRollover.syncStatus, conflict), ownsPocket(userId, sql`${pocketRollover.fromPocketId}`))).all().map((r) => r.id));
  push('shopping_list', tx.select({ id: shoppingList.listId }).from(shoppingList).where(and(eq(shoppingList.userId, userId), eq(shoppingList.syncStatus, conflict))).all().map((r) => r.id));
  push('shopping_list_item', tx.select({ id: shoppingListItem.itemId }).from(shoppingListItem).where(and(eq(shoppingListItem.syncStatus, conflict), sql`${shoppingListItem.listId} IN (SELECT ${shoppingList.listId} FROM ${shoppingList} WHERE ${shoppingList.userId} = ${userId})`)).all().map((r) => r.id));
  return out;
}

/**
 * The drizzle table and key column behind each synced table.
 *
 * The writes below go through a union of nine tables, which drizzle cannot
 * type an update over, so their `set` objects are cast. Each one names only
 * `sync_status` and `updated_at`, which every one of the nine carries (they are
 * `syncColumns`, or declared by hand on `transaction_record`).
 */
function tableFor(table: SyncedTable) {
  switch (table) {
    case 'app_user': return { t: appUser, pk: appUser.userId, status: appUser.syncStatus, at: appUser.updatedAt };
    case 'user_pocket_template': return { t: userPocketTemplate, pk: userPocketTemplate.templateId, status: userPocketTemplate.syncStatus, at: userPocketTemplate.updatedAt };
    case 'allowance': return { t: allowance, pk: allowance.allowanceId, status: allowance.syncStatus, at: allowance.updatedAt };
    case 'savings_goal': return { t: savingsGoal, pk: savingsGoal.goalId, status: savingsGoal.syncStatus, at: savingsGoal.updatedAt };
    case 'budget_pocket': return { t: budgetPocket, pk: budgetPocket.pocketId, status: budgetPocket.syncStatus, at: budgetPocket.updatedAt };
    case 'transaction_record': return { t: transactionRecord, pk: transactionRecord.transactionId, status: transactionRecord.syncStatus, at: transactionRecord.updatedAt };
    case 'pocket_rollover': return { t: pocketRollover, pk: pocketRollover.rolloverId, status: pocketRollover.syncStatus, at: pocketRollover.updatedAt };
    case 'shopping_list': return { t: shoppingList, pk: shoppingList.listId, status: shoppingList.syncStatus, at: shoppingList.updatedAt };
    case 'shopping_list_item': return { t: shoppingListItem, pk: shoppingListItem.itemId, status: shoppingListItem.syncStatus, at: shoppingListItem.updatedAt };
  }
}

/**
 * Marks rows as the server has them — but only rows that have not changed
 * since they were read. A spend logged while the push was in flight bumps its
 * pocket's `updated_at`; that pocket must stay pending, or its newer figure
 * would never be sent.
 */
export function markSynced(tx: Transactor, table: SyncedTable, rows: readonly OutboxRow[]): void {
  const { t, pk, status, at } = tableFor(table);
  for (const row of rows) {
    tx.update(t)
      .set({ syncStatus: SyncStatus.synced } as never)
      .where(and(eq(pk, row.id), eq(at, row.updatedAt), eq(status, SyncStatus.pending)))
      .run();
  }
}

/**
 * Marks rows the push could not land: the server's copy was newer, or the
 * server refused the row. They stop being sent until the student says what to
 * do (`keepPhoneVersions`). Same guard as `markSynced`: a row changed since it
 * was read is a new version, and gets its own attempt.
 */
export function markConflict(tx: Transactor, table: SyncedTable, rows: readonly OutboxRow[]): void {
  const { t, pk, status, at } = tableFor(table);
  for (const row of rows) {
    tx.update(t)
      .set({ syncStatus: SyncStatus.conflict } as never)
      .where(and(eq(pk, row.id), eq(at, row.updatedAt), eq(status, SyncStatus.pending)))
      .run();
  }
}

/**
 * The student's answer to a conflict: this phone's version wins. Every
 * conflicted row goes back to pending with a fresh `updated_at`, which is now
 * later than the server's copy, so the next push overwrites it.
 */
export function keepPhoneVersions(tx: Transactor, userId: string, now: Date = new Date()): number {
  const conflicts = conflictsFor(tx, userId);
  for (const { table, id } of conflicts) {
    const { t, pk } = tableFor(table);
    tx.update(t)
      .set({ syncStatus: SyncStatus.pending, updatedAt: now.getTime() } as never)
      .where(eq(pk, id))
      .run();
  }
  return conflicts.length;
}

// ─── Deletions ──────────────────────────────────────────────────────────────

/** Records a delete the server should hear about. Inside the delete's own transaction. */
export function recordDeletionIn(
  tx: Transactor,
  { table, rowId, userId, now = new Date() }: { table: DeletableTable; rowId: string; userId: string; now?: Date }
): void {
  tx.insert(syncDeletion)
    .values({ tableName: table, rowId, userId, deletedAt: now.getTime() })
    .onConflictDoNothing()
    .run();
}

export interface PendingDeletion {
  readonly table: DeletableTable;
  readonly rowId: string;
}

export function pendingDeletions(tx: Readable, userId: string): PendingDeletion[] {
  return tx
    .select({ table: syncDeletion.tableName, rowId: syncDeletion.rowId })
    .from(syncDeletion)
    .where(eq(syncDeletion.userId, userId))
    .all()
    .filter((row): row is { table: DeletableTable; rowId: string } =>
      (DELETABLE_TABLES as readonly string[]).includes(row.table)
    );
}

/** The server has the delete; forget it. */
export function clearDeletions(tx: Transactor, table: DeletableTable, rowIds: readonly string[]): void {
  if (rowIds.length === 0) return;
  tx.delete(syncDeletion)
    .where(and(eq(syncDeletion.tableName, table), inArray(syncDeletion.rowId, [...rowIds])))
    .run();
}
