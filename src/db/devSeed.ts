/**
 * A month of real rows, for looking at the app on a handset.
 *
 * Development only, and reachable only from Profile's dev section. It exists
 * because of an ordering problem: every screen reads the local database, and
 * the only thing that will ever write an allowance and its pockets is
 * onboarding, which is built last. Without this there is no way to see Home in
 * any state but empty until the whole phase is finished.
 *
 * It is not mock data in a screen. Nothing here is imported by a screen, and
 * no component knows it exists: it writes ordinary rows through the ordinary
 * data layer, and Home then reads them the same way it will read a real
 * student's. In particular `spent_amount` is *not* written — the spends go in
 * as `transaction_record` lines and `recomputeSpentAmount` derives the column,
 * exactly as it will in use. Seeding it any other way would prove nothing.
 *
 * Delete this file and Profile's two rows on the day onboarding lands.
 */

import { eq } from 'drizzle-orm';

import { currentPeriodFor } from '../domain/dates';
import { mockupMonth } from '../domain/testing/pocketFixtures';
import { newId } from './client';
import { isoDate } from './conversions';
import { recordSpend } from './ledger';
import { allowance, appUser, budgetPocket, userPocketTemplate } from './schema';
import type { Database } from './types';

/**
 * Writes the seven-pocket month from `pocketFixtures` for `userId`, replacing
 * anything already there.
 *
 * The allowance is this period, computed from today, so the hero's "a day for
 * N days" is a live figure rather than a stale one.
 */
export function seedDemoMonth(db: Database, userId: string, displayName: string): void {
  clearDemoData(db, userId);

  const pockets = mockupMonth();
  const period = currentPeriodFor(new Date());
  const now = Date.now();
  const allowanceId = newId();

  db.transaction((tx) => {
    tx.insert(appUser)
      .values({
        userId,
        displayName,
        // Local-only and never synced (see schema.ts). A seeded user has no
        // PIN; this is a placeholder no PIN can hash to.
        pinHash: 'seeded-no-pin',
        createdAt: now,
        updatedAt: now,
      })
      .run();

    tx.insert(allowance)
      .values({
        allowanceId,
        userId,
        amountCents: pockets.reduce((sum, pocket) => sum + pocket.allocated.cents, 0),
        periodStart: isoDate(period.start),
        periodEnd: isoDate(period.end),
        createdAt: now,
        updatedAt: now,
      })
      .run();

    tx.insert(userPocketTemplate)
      .values(
        pockets.map((pocket) => ({
          templateId: pocket.templateId,
          userId,
          name: pocket.name,
          isEssential: pocket.isEssential,
          colourIndex: pocket.colourIndex,
          iconKey: pocket.iconKey,
          displayOrder: pocket.displayOrder,
          rolloverPolicy: pocket.rolloverPolicy,
          createdAt: now,
          updatedAt: now,
        }))
      )
      .run();

    tx.insert(budgetPocket)
      .values(
        pockets.map((pocket) => ({
          pocketId: pocket.pocketId ?? pocket.templateId,
          allowanceId,
          templateId: pocket.templateId,
          allocatedAmount: pocket.allocated.cents,
          carriedInAmount: pocket.carriedIn.cents,
          // Left at its default. The ledger writes below derive it.
          createdAt: now,
          updatedAt: now,
        }))
      )
      .run();
  });

  // Outside the transaction above because `recordSpend` opens its own, and
  // because it is the real write path: one ledger line per pocket that has
  // been spent from, with `spent_amount` recomputed from it.
  for (const pocket of pockets) {
    if (!pocket.spent.isPositive) continue;
    recordSpend(db, {
      transactionId: newId(),
      pocketId: pocket.pocketId ?? pocket.templateId,
      amount: pocket.spent,
      description: `${pocket.name} so far this month`,
      occurredAt: new Date(),
    });
  }
}

/**
 * Removes the seeded student and everything that hangs off them.
 *
 * One delete: `allowance`, `user_pocket_template`, `budget_pocket` and
 * `transaction_record` all cascade from `app_user`. This is also how Home's
 * empty states are reached on a device.
 */
export function clearDemoData(db: Database, userId: string): void {
  db.delete(appUser).where(eq(appUser.userId, userId)).run();
}
