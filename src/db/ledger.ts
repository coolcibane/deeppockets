/**
 * Ledger writes, and the one function that maintains `spent_amount`.
 *
 * Server-side a Postgres trigger keeps `budget_pocket.spent_amount` in step
 * with `transaction_record`. There are no triggers in SQLite here, so
 * `recomputeSpentAmount` does that job — and it is the *only* thing in the
 * codebase that writes the column. Every ledger write below calls it inside
 * the same database transaction as the write itself, so the stored figure and
 * the ledger cannot be observed disagreeing.
 *
 * The rule this protects is the one that matters: the health state a student
 * is shown is computed from `spent_amount`, so if it drifts from the ledger
 * the app lies about whether a pocket is locked.
 *
 * A voided row (`voided_at` not null) contributes zero. It stays in the table
 * so the recomputation is auditable — "why does it say R150" has an answer
 * that survives a correction.
 *
 * Everything here is synchronous, matching the driver. See `types.ts`.
 */

import { and, eq, isNull, sql } from 'drizzle-orm';
import { Money } from '../domain/money';
import { EntryMethod, SyncStatus } from '../domain/models/enums';
import { budgetPocket, transactionRecord } from './schema';
import { epochMs } from './conversions';
import type { Database, Readable, Transactor } from './types';

/**
 * Recomputes one pocket's `spent_amount` from its live ledger lines.
 *
 * Written as a single `UPDATE ... SET spent_amount = (SELECT ...)` so the read
 * and the write are one statement: nothing can land a row between summing the
 * ledger and storing the total.
 *
 * Returns the figure it stored, so a caller can check it without a second
 * round trip.
 */
export function recomputeSpentAmount(tx: Transactor, pocketId: string): Money {
  tx.update(budgetPocket)
    .set({
      spentAmount: sql`(
        SELECT COALESCE(SUM(${transactionRecord.amount}), 0)
        FROM ${transactionRecord}
        WHERE ${transactionRecord.pocketId} = ${pocketId}
          AND ${transactionRecord.voidedAt} IS NULL
      )`,
      updatedAt: Date.now(),
      syncStatus: SyncStatus.pending,
    })
    .where(eq(budgetPocket.pocketId, pocketId))
    .run();

  return storedSpendFor(tx, pocketId);
}

/** What the pocket row says has been spent. */
export function storedSpendFor(tx: Readable, pocketId: string): Money {
  const rows = tx
    .select({ spentAmount: budgetPocket.spentAmount })
    .from(budgetPocket)
    .where(eq(budgetPocket.pocketId, pocketId))
    .all();
  return new Money(rows[0]?.spentAmount ?? 0);
}

/** What the live ledger lines actually add up to. */
export function ledgerSpendFor(tx: Readable, pocketId: string): Money {
  const rows = tx
    .select({ amount: transactionRecord.amount })
    .from(transactionRecord)
    .where(
      and(
        eq(transactionRecord.pocketId, pocketId),
        isNull(transactionRecord.voidedAt)
      )
    )
    .all();
  return Money.sum(rows.map((row) => new Money(row.amount)));
}

/** One line of a receipt that spans several pockets. */
export interface ReceiptLine {
  pocketId: string;
  amount: Money;
  description?: string | null;
}

/**
 * Writes a spend and recomputes its pocket.
 *
 * The amount must be strictly positive. A refund or a correction is a void
 * plus a new row, never a negative line — the ledger is a record of things
 * that happened, and "minus R50 of bread" did not happen.
 */
export function recordSpend(
  db: Database,
  {
    transactionId,
    userId,
    pocketId,
    amount,
    description = null,
    occurredAt,
    entryMethod = EntryMethod.manual,
    ocrConfidence = null,
    wasOverride = false,
  }: {
    transactionId: string;
    userId: string;
    pocketId: string;
    amount: Money;
    description?: string | null;
    occurredAt: Date;
    entryMethod?: EntryMethod;
    ocrConfidence?: number | null;
    wasOverride?: boolean;
  }
): string {
  if (!amount.isPositive) {
    throw new RangeError('a ledger line must be a positive amount');
  }

  const now = Date.now();
  db.transaction((tx) => {
    tx.insert(transactionRecord)
      .values({
        transactionId,
        userId,
        pocketId,
        amount: amount.cents,
        description,
        occurredAt: epochMs(occurredAt),
        entryMethod,
        ocrConfidence,
        wasOverride,
        voidedAt: null,
        syncStatus: SyncStatus.pending,
        updatedAt: now,
        createdAt: now,
      })
      .run();
    recomputeSpentAmount(tx, pocketId);
  });

  return transactionId;
}

/**
 * Writes a whole receipt in one transaction, then recomputes each pocket it
 * touched exactly once.
 *
 * All or nothing: a receipt that half-lands leaves the student reconciling by
 * hand, which is the thing the OCR path exists to avoid.
 */
export function recordReceipt(
  db: Database,
  {
    transactionIds,
    userId,
    occurredAt,
    lines,
    ocrConfidence = null,
  }: {
    transactionIds: readonly string[];
    userId: string;
    occurredAt: Date;
    lines: readonly ReceiptLine[];
    ocrConfidence?: number | null;
  }
): string[] {
  if (lines.length === 0) {
    throw new RangeError('a receipt must have at least one line');
  }
  if (transactionIds.length !== lines.length) {
    throw new RangeError('every receipt line needs its own transaction id');
  }
  for (const line of lines) {
    if (!line.amount.isPositive) {
      throw new RangeError('a ledger line must be a positive amount');
    }
  }

  const now = Date.now();
  db.transaction((tx) => {
    tx.insert(transactionRecord)
      .values(
        lines.map((line, i) => ({
          transactionId: transactionIds[i],
          userId,
          pocketId: line.pocketId,
          amount: line.amount.cents,
          description: line.description ?? null,
          occurredAt: epochMs(occurredAt),
          entryMethod: EntryMethod.ocr,
          ocrConfidence,
          wasOverride: false,
          voidedAt: null,
          syncStatus: SyncStatus.pending,
          updatedAt: now,
          createdAt: now,
        }))
      )
      .run();

    // Each pocket once, however many lines landed in it.
    for (const pocketId of new Set(lines.map((line) => line.pocketId))) {
      recomputeSpentAmount(tx, pocketId);
    }
  });

  return [...transactionIds];
}

/**
 * Soft-deletes a line and recomputes its pocket.
 *
 * Voiding an already-voided row is harmless: the timestamp is left as it was,
 * so a double tap or a retried sync cannot rewrite history.
 */
export function voidTransaction(
  db: Database,
  transactionId: string,
  { voidedAt = new Date() }: { voidedAt?: Date } = {}
): void {
  db.transaction((tx) => {
    const rows = tx
      .select({
        pocketId: transactionRecord.pocketId,
        voidedAt: transactionRecord.voidedAt,
      })
      .from(transactionRecord)
      .where(eq(transactionRecord.transactionId, transactionId))
      .all();

    const row = rows[0];
    if (row === undefined || row.voidedAt !== null) return;

    tx.update(transactionRecord)
      .set({
        voidedAt: epochMs(voidedAt),
        syncStatus: SyncStatus.pending,
        updatedAt: Date.now(),
      })
      .where(eq(transactionRecord.transactionId, transactionId))
      .run();

    recomputeSpentAmount(tx, row.pocketId);
  });
}

/**
 * Edits a line's amount, description or pocket, recomputing whatever it
 * touched.
 *
 * Moving a line between pockets recomputes both: the one it left and the one
 * it joined. Recomputing only the destination is the bug this exists to
 * prevent — the old pocket would keep the spend forever.
 */
export function editTransaction(
  db: Database,
  {
    transactionId,
    amount,
    description,
    pocketId,
  }: {
    transactionId: string;
    amount?: Money;
    description?: string | null;
    pocketId?: string;
  }
): void {
  if (amount !== undefined && !amount.isPositive) {
    throw new RangeError('a ledger line must be a positive amount');
  }

  db.transaction((tx) => {
    const rows = tx
      .select({ pocketId: transactionRecord.pocketId })
      .from(transactionRecord)
      .where(eq(transactionRecord.transactionId, transactionId))
      .all();

    const row = rows[0];
    if (row === undefined) {
      throw new RangeError(`no transaction ${transactionId}`);
    }

    tx.update(transactionRecord)
      .set({
        ...(amount === undefined ? {} : { amount: amount.cents }),
        ...(description === undefined ? {} : { description }),
        ...(pocketId === undefined ? {} : { pocketId }),
        syncStatus: SyncStatus.pending,
        updatedAt: Date.now(),
      })
      .where(eq(transactionRecord.transactionId, transactionId))
      .run();

    const touched = new Set([row.pocketId]);
    if (pocketId !== undefined) touched.add(pocketId);
    for (const id of touched) recomputeSpentAmount(tx, id);
  });
}

/** The live lines for a pocket. Voided rows are not live. */
export function liveLinesFor(tx: Readable, pocketId: string) {
  return tx
    .select()
    .from(transactionRecord)
    .where(
      and(
        eq(transactionRecord.pocketId, pocketId),
        isNull(transactionRecord.voidedAt)
      )
    )
    .all();
}

/** Every line for a pocket, voided ones included. The audit trail. */
export function allLinesFor(tx: Readable, pocketId: string) {
  return tx
    .select()
    .from(transactionRecord)
    .where(eq(transactionRecord.pocketId, pocketId))
    .all();
}

/** The override spends, for the monthly review. */
export function overridesFor(tx: Readable, userId: string) {
  return tx
    .select()
    .from(transactionRecord)
    .where(
      and(
        eq(transactionRecord.userId, userId),
        eq(transactionRecord.wasOverride, true),
        isNull(transactionRecord.voidedAt)
      )
    )
    .all();
}
