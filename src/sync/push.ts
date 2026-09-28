/**
 * The push: this phone's outbox, drained to the server.
 *
 * Offline-first (NFR3) means the local database is the truth the app runs on
 * and the server is told afterwards. Every write already marks its row
 * pending; this sends them, in foreign-key order, and marks each one synced
 * once the server has it. Nothing on any screen waits for it, and nothing
 * stops working without it: a push that cannot reach the server leaves every
 * row pending and tries again next time.
 *
 * # Conflicts: last writer wins, by the phone's own clock
 *
 * Every row carries `updated_at`, stamped by the write that changed it and sent
 * with it. Before a batch is sent, the server's copies are asked for their
 * `updated_at`; a row whose server copy is later — the same student, changing
 * it on another phone since — is not sent. It is marked CONFLICT, the pill says
 * so, and the student decides (`keepPhoneVersions`). The server's newer row is
 * never overwritten behind their back.
 *
 * A row the server refuses — RLS, a constraint, a foreign key to a row it
 * refused a moment earlier — is marked CONFLICT too, with the server's reason
 * kept for Settings. A refused batch is retried a row at a time, so one bad
 * row cannot hold up the rest.
 *
 * # Allocation order
 *
 * The server checks BR-01 on every `budget_pocket` row as it lands, against
 * the other rows as they stand. Moving R100 from one pocket to another is two
 * rows, and sending the increase first would briefly put the period R100 over
 * — the server would refuse a split that is perfectly valid once both land. So
 * pockets go one at a time, the ones losing money first.
 *
 * # Deletes
 *
 * `sync_deletion` rows, children before parents, before anything is upserted.
 * A row deleted before it was ever sent is a DELETE of nothing, which is fine.
 *
 * Relative imports, no React and no theme: tested under Node with a fake
 * backend (`push.test.ts`).
 */

import type { Database } from '../db/types';
import {
  DELETABLE_TABLES,
  PRIMARY_KEY,
  SYNCED_TABLES,
  clearDeletions,
  markConflict,
  markSynced,
  pendingDeletions,
  pendingRows,
  type OutboxRow,
  type ServerRow,
  type SyncedTable,
} from '../db/syncOutbox';

/** The server cannot be reached. Nothing was lost; everything stays pending. */
export class OfflineError extends Error {
  constructor(message = 'The server could not be reached') {
    super(message);
    this.name = 'OfflineError';
  }
}

/** The session is gone. The push stops until someone signs in. */
export class SignedOutError extends Error {
  constructor(message = 'Signed out') {
    super(message);
    this.name = 'SignedOutError';
  }
}

/** The server answered, and the answer was no. */
export class RejectedError extends Error {
  readonly code: string | null;
  constructor(message: string, code: string | null = null) {
    super(message);
    this.name = 'RejectedError';
    this.code = code;
  }
}

/** What the server says about one of its rows. */
export interface ServerVersion {
  readonly updatedAt: number;
  /** `budget_pocket` only: what it is allocated, for the allocation order. */
  readonly allocatedCents?: number;
}

/**
 * What sync asks of a server: three things for the push, one for bringing the
 * server's copy back (`pull.ts`). The app's is `supabaseBackend`; the tests'
 * is an in-memory fake.
 */
export interface SyncBackend {
  versions(table: SyncedTable, pk: string, ids: readonly string[]): Promise<Map<string, ServerVersion>>;
  upsert(table: SyncedTable, pk: string, rows: readonly ServerRow[]): Promise<void>;
  remove(table: string, pk: string, ids: readonly string[]): Promise<void>;
  /** Every row of `table` whose `column` is one of `values` — all of them, however many. */
  rowsWhere(table: SyncedTable, column: string, values: readonly string[]): Promise<ServerRow[]>;
}

export interface RejectedRow {
  readonly table: SyncedTable;
  readonly id: string;
  readonly message: string;
}

export interface PushResult {
  readonly sent: number;
  /** Rows whose server copy was newer. */
  readonly conflicts: number;
  /** Rows the server refused, with its reason. */
  readonly rejected: readonly RejectedRow[];
  readonly deleted: number;
}

/**
 * How many rows go in one request. Bounded because the version check puts
 * every id in the URL, and a first push after a long offline month can be
 * hundreds of spends.
 */
export const PUSH_BATCH = 50;

/**
 * Drains the outbox. Throws `OfflineError` or `SignedOutError` when it cannot
 * go on — having already marked whatever it did land — and otherwise returns
 * what happened.
 */
export async function pushOutbox(
  db: Database,
  backend: SyncBackend,
  userId: string
): Promise<PushResult> {
  let deleted = 0;
  for (const table of DELETABLE_TABLES) {
    const ids = pendingDeletions(db, userId)
      .filter((d) => d.table === table)
      .map((d) => d.rowId);
    for (const chunk of chunks(ids, PUSH_BATCH)) {
      await backend.remove(table, PRIMARY_KEY[table], chunk);
      db.transaction((tx) => clearDeletions(tx, table, chunk));
      deleted += chunk.length;
    }
  }

  let sent = 0;
  let conflicts = 0;
  const rejected: RejectedRow[] = [];

  for (const table of SYNCED_TABLES) {
    // Read per table, not once at the start: a parent refused a moment ago is
    // CONFLICT now, and its children should be read against that.
    const rows = pendingRows(db, userId).get(table) ?? [];
    const pk = PRIMARY_KEY[table];

    for (const chunk of chunks(rows, PUSH_BATCH)) {
      const versions = await backend.versions(table, pk, chunk.map((row) => row.id));

      const newerThere = chunk.filter((row) => {
        const server = versions.get(row.id);
        return server !== undefined && server.updatedAt > row.updatedAt;
      });
      if (newerThere.length > 0) {
        db.transaction((tx) => markConflict(tx, table, newerThere));
        conflicts += newerThere.length;
      }

      const toSend = chunk.filter((row) => !newerThere.includes(row));
      if (toSend.length === 0) continue;

      const outcome =
        table === 'budget_pocket'
          ? await sendOneAtATime(backend, table, pk, byAllocationChange(toSend, versions))
          : await sendBatch(backend, table, pk, toSend);

      db.transaction((tx) => {
        markSynced(tx, table, outcome.landed);
        markConflict(tx, table, outcome.refused.map((r) => r.row));
      });
      sent += outcome.landed.length;
      for (const { row, message } of outcome.refused) rejected.push({ table, id: row.id, message });
    }
  }

  return { sent, conflicts, rejected, deleted };
}

interface SendOutcome {
  readonly landed: OutboxRow[];
  readonly refused: { row: OutboxRow; message: string }[];
}

/** A batch, and if the server refuses it, each row alone to find the one it minds. */
async function sendBatch(
  backend: SyncBackend,
  table: SyncedTable,
  pk: string,
  rows: readonly OutboxRow[]
): Promise<SendOutcome> {
  try {
    await backend.upsert(table, pk, rows.map((row) => row.row));
    return { landed: [...rows], refused: [] };
  } catch (error) {
    if (!(error instanceof RejectedError)) throw error;
    if (rows.length === 1) return { landed: [], refused: [{ row: rows[0], message: error.message }] };
    return sendOneAtATime(backend, table, pk, rows);
  }
}

async function sendOneAtATime(
  backend: SyncBackend,
  table: SyncedTable,
  pk: string,
  rows: readonly OutboxRow[]
): Promise<SendOutcome> {
  const landed: OutboxRow[] = [];
  const refused: { row: OutboxRow; message: string }[] = [];
  for (const row of rows) {
    try {
      await backend.upsert(table, pk, [row.row]);
      landed.push(row);
    } catch (error) {
      if (!(error instanceof RejectedError)) throw error;
      refused.push({ row, message: error.message });
    }
  }
  return { landed, refused };
}

/** Pockets losing money first, so BR-01 holds on the server at every step. */
function byAllocationChange(
  rows: readonly OutboxRow[],
  versions: Map<string, ServerVersion>
): OutboxRow[] {
  const change = (row: OutboxRow) =>
    Number(row.row.allocated_amount ?? 0) - (versions.get(row.id)?.allocatedCents ?? 0);
  return [...rows].sort((a, b) => change(a) - change(b));
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
