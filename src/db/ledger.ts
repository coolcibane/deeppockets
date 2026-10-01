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

import { and, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';
import { Money } from '../domain/money';
import { EntryMethod, SyncStatus } from '../domain/models/enums';
import { allowance, budgetPocket, transactionRecord } from './schema';
import { epochMs } from './conversions';
import { recordDeletionIn } from './syncOutbox';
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
        SELECT COALESCE(SUM(${transactionRecord.amountCents}), 0)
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
    .select({ amountCents: transactionRecord.amountCents })
    .from(transactionRecord)
    .where(
      and(
        eq(transactionRecord.pocketId, pocketId),
        isNull(transactionRecord.voidedAt)
      )
    )
    .all();
  return Money.sum(rows.map((row) => new Money(row.amountCents)));
}

/** One line of a receipt that spans several pockets. */
export interface ReceiptLine {
  pocketId: string;
  amount: Money;
  description?: string | null;
  productId?: string | null;
  retailerId?: string | null;
  /**
   * Set only on the lines of the one pocket a receipt took through the
   * override gate, and what marks them `was_override`. Every other line of the
   * receipt is an ordinary spend.
   */
  overrideReason?: string | null;
}

/**
 * Writes a spend and recomputes its pocket.
 *
 * The amount must be strictly positive. A refund or a correction is a void
 * plus a new row, never a negative line — the ledger is a record of things
 * that happened, and "minus R50 of bread" did not happen.
 *
 * There is no `userId` parameter: the pocket determines the owner. An OCR line
 * must carry the confidence it was read at, and an override must carry the
 * reason the student gave — both are server-side constraints, checked here so
 * they fail on the handset rather than on the next sync.
 */
export function recordSpend(db: Database, options: RecordSpendOptions): string {
  return db.transaction((tx) => recordSpendIn(tx, options));
}

/** What one manually entered spend needs. */
export interface RecordSpendOptions {
  transactionId: string;
  pocketId: string;
  amount: Money;
  description?: string | null;
  occurredAt: Date;
  entryMethod?: EntryMethod;
  ocrConfidence?: number | null;
  wasOverride?: boolean;
  overrideReason?: string | null;
  productId?: string | null;
  retailerId?: string | null;
}

/**
 * @see recordSpend
 *
 * The override gate is what needs this half. An override moves allocation
 * between two pockets and then writes the spend, and those are one decision:
 * a transfer that lands without its spend leaves the student's money moved for
 * a purchase that never got recorded, and a spend that lands without its
 * transfer puts the pocket past what it holds — which is the exact state
 * FR3's transfer override exists to prevent. So the gate opens one
 * transaction and calls `saveAllocationIn` and this inside it.
 */
export function recordSpendIn(
  tx: Transactor,
  {
    transactionId,
    pocketId,
    amount,
    description = null,
    occurredAt,
    entryMethod = EntryMethod.manual,
    ocrConfidence = null,
    wasOverride = false,
    overrideReason = null,
    productId = null,
    retailerId = null,
  }: RecordSpendOptions
): string {
  if (!amount.isPositive) {
    throw new RangeError('a ledger line must be a positive amount');
  }
  if (wasOverride && overrideReason === null) {
    throw new RangeError('an override spend must record why it was made');
  }
  if (entryMethod === EntryMethod.ocr && ocrConfidence === null) {
    throw new RangeError(
      'an OCR line must record the confidence it was read at'
    );
  }

  const now = Date.now();
  tx.insert(transactionRecord)
    .values({
      transactionId,
      pocketId,
      productId,
      retailerId,
      amountCents: amount.cents,
      description,
      occurredAt: epochMs(occurredAt),
      entryMethod,
      ocrConfidence,
      wasOverride,
      overrideReason,
      voidedAt: null,
      syncStatus: SyncStatus.pending,
      updatedAt: now,
      createdAt: now,
    })
    .run();
  recomputeSpentAmount(tx, pocketId);

  return transactionId;
}

/**
 * Writes a whole receipt in one transaction, then recomputes each pocket it
 * touched exactly once.
 *
 * All or nothing: a receipt that half-lands leaves the student reconciling by
 * hand, which is the thing the OCR path exists to avoid.
 *
 * `ocrConfidence` is required rather than optional. Every line written here is
 * an `OCR` line, and the server will not accept one that cannot say how well
 * it was read (FR-04).
 */
export function recordReceipt(db: Database, options: RecordReceiptOptions): string[] {
  return db.transaction((tx) => recordReceiptIn(tx, options));
}

/** What a read receipt needs. */
export interface RecordReceiptOptions {
  transactionIds: readonly string[];
  occurredAt: Date;
  lines: readonly ReceiptLine[];
  ocrConfidence: number;
}

/**
 * @see recordReceipt
 *
 * The override gate is what needs this half, for the reason `recordSpendIn`
 * gives: a receipt whose one pocket needed the override lands with that
 * pocket's transfer, in the gate's transaction, or not at all.
 */
export function recordReceiptIn(
  tx: Transactor,
  { transactionIds, occurredAt, lines, ocrConfidence }: RecordReceiptOptions
): string[] {
  if (lines.length === 0) {
    throw new RangeError('a receipt must have at least one line');
  }
  if (transactionIds.length !== lines.length) {
    throw new RangeError('every receipt line needs its own transaction id');
  }
  if (!(ocrConfidence >= 0 && ocrConfidence <= 1)) {
    throw new RangeError('OCR confidence must be between 0 and 1');
  }
  for (const line of lines) {
    if (!line.amount.isPositive) {
      throw new RangeError('a ledger line must be a positive amount');
    }
  }

  const now = Date.now();
  tx.insert(transactionRecord)
    .values(
      lines.map((line, i) => ({
        transactionId: transactionIds[i],
        pocketId: line.pocketId,
        productId: line.productId ?? null,
        retailerId: line.retailerId ?? null,
        amountCents: line.amount.cents,
        description: line.description ?? null,
        occurredAt: epochMs(occurredAt),
        entryMethod: EntryMethod.ocr,
        ocrConfidence,
        wasOverride: (line.overrideReason ?? null) !== null,
        overrideReason: line.overrideReason ?? null,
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
 * Undoes a void: the line counts again, and its pocket is recomputed.
 *
 * What §7.8's Undo calls in the seconds after a swipe-to-void. A void is a
 * soft delete precisely so this is possible — the row never left — and
 * restoring one that is not voided does nothing, for the same reason voiding
 * twice does nothing: a double tap must not rewrite history.
 */
export function restoreTransaction(db: Database, transactionId: string): void {
  db.transaction((tx) => {
    const row = tx
      .select({ pocketId: transactionRecord.pocketId, voidedAt: transactionRecord.voidedAt })
      .from(transactionRecord)
      .where(eq(transactionRecord.transactionId, transactionId))
      .get();
    if (row === undefined || row.voidedAt === null) return;

    tx.update(transactionRecord)
      .set({ voidedAt: null, syncStatus: SyncStatus.pending, updatedAt: Date.now() })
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
        ...(amount === undefined ? {} : { amountCents: amount.cents }),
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

/**
 * The override spends, for the monthly review.
 *
 * `transaction_record` has no `user_id`. Ownership derives through
 * pocket -> allowance -> user, which is exactly how the server's RLS policy
 * reads it, so this join and that policy select the same rows.
 */
export function overridesFor(tx: Readable, userId: string) {
  return tx
    .select()
    .from(transactionRecord)
    .innerJoin(
      budgetPocket,
      eq(budgetPocket.pocketId, transactionRecord.pocketId)
    )
    .innerJoin(allowance, eq(allowance.allowanceId, budgetPocket.allowanceId))
    .where(
      and(
        eq(allowance.userId, userId),
        eq(transactionRecord.wasOverride, true),
        isNull(transactionRecord.voidedAt)
      )
    )
    .all()
    .map((row) => row.transaction_record);
}

/**
 * FR15: deletes a spend for good — from this phone now, and from the server
 * on the next sync, through a `sync_deletion` row written in the same
 * transaction. Its pocket is recomputed, here and by the server's own
 * trigger. A list that logged it keeps its ticks and loses the link (the
 * foreign key sets it null on both sides).
 *
 * # Not a sync loss (NFR8)
 *
 * NFR8 is about the sync machinery: a row it drops or doubles without anyone
 * asking. A delete the student asked for is a write like any other — recorded,
 * queued, and carried to the server in order — so it is the opposite of a
 * lost transaction: the one outcome the student chose. Decided 2026-09-28.
 *
 * In a closed month, the close stands as it was recorded: what it carried or
 * swept was worked out from the spends it saw, and it is not re-run.
 */
export function deleteTransaction(
  db: Database,
  { userId, transactionId, now = new Date() }: { userId: string; transactionId: string; now?: Date }
): void {
  db.transaction((tx) => {
    const row = tx
      .select({ pocketId: transactionRecord.pocketId })
      .from(transactionRecord)
      .where(eq(transactionRecord.transactionId, transactionId))
      .get();
    if (row === undefined) return;

    tx.delete(transactionRecord).where(eq(transactionRecord.transactionId, transactionId)).run();
    recomputeSpentAmount(tx, row.pocketId);
    recordDeletionIn(tx, { table: 'transaction_record', rowId: transactionId, userId, now });
  });
}

/**
 * FR15's "delete purchase history": what each of this student's spends was
 * for and where it was bought — `description`, `product_id`, `retailer_id` —
 * removed from every spend, here and (by the next push) on the server. The
 * amounts stay, because they are the budget: removing them would change what
 * every pocket says is left. Returns how many spends it touched.
 */
export function deletePurchaseHistory(db: Database, userId: string, now: Date = new Date()): number {
  return db.transaction((tx) => {
    const ids = tx
      .select({ id: transactionRecord.transactionId })
      .from(transactionRecord)
      .innerJoin(budgetPocket, eq(budgetPocket.pocketId, transactionRecord.pocketId))
      .innerJoin(allowance, eq(allowance.allowanceId, budgetPocket.allowanceId))
      .where(
        and(
          eq(allowance.userId, userId),
          or(
            isNotNull(transactionRecord.description),
            isNotNull(transactionRecord.productId),
            isNotNull(transactionRecord.retailerId)
          )
        )
      )
      .all()
      .map((row) => row.id);

    for (let i = 0; i < ids.length; i += 500) {
      tx.update(transactionRecord)
        .set({
          description: null,
          productId: null,
          retailerId: null,
          updatedAt: now.getTime(),
          syncStatus: SyncStatus.pending,
        })
        .where(inArray(transactionRecord.transactionId, ids.slice(i, i + 500)))
        .run();
    }
    return ids.length;
  });
}

/**
 * What was spent on each whole day of a period so far — from its first day to
 * yesterday, oldest first — for FR13's "steady week", which holds each day to
 * the daily amount it had that morning and so needs the days before the week
 * as well as the week. Voided spends count as nothing, as everywhere else.
 * Today is left out: it is not over.
 */
export function dailySpendsInPeriod(
  tx: Readable,
  { allowanceId, periodStart, asOf }: { allowanceId: string; periodStart: Date; asOf: Date }
): Money[] {
  const today = new Date(asOf.getFullYear(), asOf.getMonth(), asOf.getDate());
  const first = new Date(periodStart.getFullYear(), periodStart.getMonth(), periodStart.getDate());

  const rows = tx
    .select({ occurredAt: transactionRecord.occurredAt, amountCents: transactionRecord.amountCents })
    .from(transactionRecord)
    .innerJoin(budgetPocket, eq(budgetPocket.pocketId, transactionRecord.pocketId))
    .where(
      and(
        eq(budgetPocket.allowanceId, allowanceId),
        isNull(transactionRecord.voidedAt),
        sql`${transactionRecord.occurredAt} >= ${first.getTime()}`,
        sql`${transactionRecord.occurredAt} < ${today.getTime()}`
      )
    )
    .all();

  const totals: Money[] = [];
  for (let day = first; day < today; day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) {
    const start = day.getTime();
    const end = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
    totals.push(
      new Money(rows.filter((row) => row.occurredAt >= start && row.occurredAt < end).reduce((sum, row) => sum + row.amountCents, 0))
    );
  }
  return totals;
}
