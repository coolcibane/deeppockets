/**
 * FR14 — what a student likes, for ranking: favourite shops and aisles, set
 * on Profile, and the brands and shops they have actually bought from.
 *
 * Stored in `user_preference` (see `schema.ts`), which syncs like every other
 * table the student writes. Onboarding's answers are stored here too, as
 * `QUESTIONNAIRE` rows, so the account keeps what the student said about
 * themselves rather than only the pockets it led to.
 *
 * What reaches the ranking is a `PurchaseAffinity`, and it reaches only the
 * history term: a tenth of the score, capped, so a favourite can break a tie
 * between two equally good buys and can never outrank a cheaper price per
 * kilogram (BR-04).
 *
 * Synchronous, matching the driver. See `types.ts`.
 */

import { and, eq, isNotNull, isNull } from 'drizzle-orm';

import { PreferenceType, SyncStatus } from '../domain/models/enums';
import { PurchaseAffinity } from '../domain/rules/recommendation';
import { newId } from './client';
import { allowance, budgetPocket, product, transactionRecord, userPreference } from './schema';
import { recordDeletionIn } from './syncOutbox';
import type { Database, Readable, Transactor } from './types';

/** The value a favourite row carries. The key says what; this says it is liked. */
const FAVOURITE = 'FAVOURITE';

export type FavouriteType = typeof PreferenceType.store | typeof PreferenceType.category;

export interface Favourites {
  /** Bundled-catalogue retailer ids. */
  readonly retailerIds: ReadonlySet<string>;
  /** Catalogue category names. */
  readonly categories: ReadonlySet<string>;
}

export function favouritesFor(tx: Readable, userId: string): Favourites {
  const rows = tx
    .select({ type: userPreference.prefType, key: userPreference.prefKey })
    .from(userPreference)
    .where(eq(userPreference.userId, userId))
    .all();
  return {
    retailerIds: new Set(rows.filter((r) => r.type === PreferenceType.store).map((r) => r.key)),
    categories: new Set(rows.filter((r) => r.type === PreferenceType.category).map((r) => r.key)),
  };
}

/**
 * Favourites or un-favourites one shop or aisle. Un-favouriting deletes the
 * row and records the delete for the server, in the same transaction.
 */
export function setFavourite(
  db: Database,
  {
    userId,
    type,
    key,
    on,
    now = new Date(),
  }: { userId: string; type: FavouriteType; key: string; on: boolean; now?: Date }
): void {
  db.transaction((tx) => {
    const existing = tx
      .select({ id: userPreference.preferenceId })
      .from(userPreference)
      .where(
        and(
          eq(userPreference.userId, userId),
          eq(userPreference.prefType, type),
          eq(userPreference.prefKey, key)
        )
      )
      .get();

    if (on) {
      if (existing !== undefined) return;
      tx.insert(userPreference)
        .values({
          preferenceId: newId(),
          userId,
          prefType: type,
          prefKey: key,
          prefValue: FAVOURITE,
          createdAt: now.getTime(),
          updatedAt: now.getTime(),
          syncStatus: SyncStatus.pending,
        })
        .run();
      return;
    }

    if (existing === undefined) return;
    tx.delete(userPreference).where(eq(userPreference.preferenceId, existing.id)).run();
    recordDeletionIn(tx, { table: 'user_preference', rowId: existing.id, userId, now });
  });
}

/**
 * Onboarding's answers, one `QUESTIONNAIRE` row per question: the question id
 * as the key, the option id as the value. Inside onboarding's transaction, so
 * a month and the answers that shaped it land together.
 */
export function saveAnswersIn(
  tx: Transactor,
  {
    userId,
    answers,
    now = new Date(),
  }: { userId: string; answers: Readonly<Record<string, string>>; now?: Date }
): void {
  for (const [questionId, optionId] of Object.entries(answers)) {
    tx.insert(userPreference)
      .values({
        preferenceId: newId(),
        userId,
        prefType: PreferenceType.questionnaire,
        prefKey: questionId,
        prefValue: optionId,
        createdAt: now.getTime(),
        updatedAt: now.getTime(),
        syncStatus: SyncStatus.pending,
      })
      .onConflictDoUpdate({
        target: [userPreference.userId, userPreference.prefType, userPreference.prefKey],
        set: { prefValue: optionId, updatedAt: now.getTime(), syncStatus: SyncStatus.pending },
      })
      .run();
  }
}

/**
 * What Shop ranks with (FR14): favourite shops and aisles, and the brands and
 * shops of this student's own past spends — voided ones left out, since a
 * voided spend is one they said did not happen.
 */
export function purchaseAffinityFor(tx: Readable, userId: string): PurchaseAffinity {
  const favourites = favouritesFor(tx, userId);
  const bought = tx
    .select({ brand: product.brand, retailerId: transactionRecord.retailerId })
    .from(transactionRecord)
    .innerJoin(budgetPocket, eq(budgetPocket.pocketId, transactionRecord.pocketId))
    .innerJoin(allowance, eq(allowance.allowanceId, budgetPocket.allowanceId))
    .leftJoin(product, eq(product.productId, transactionRecord.productId))
    .where(
      and(
        eq(allowance.userId, userId),
        isNull(transactionRecord.voidedAt),
        isNotNull(transactionRecord.productId)
      )
    )
    .all();

  const brands = new Set<string>();
  const retailerIds = new Set(favourites.retailerIds);
  for (const row of bought) {
    if (row.brand !== null) brands.add(row.brand);
    if (row.retailerId !== null) retailerIds.add(row.retailerId);
  }
  return new PurchaseAffinity({ brands, retailerIds, categories: favourites.categories });
}
