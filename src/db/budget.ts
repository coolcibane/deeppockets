/**
 * Setting a budget up: the student, their allowance, their pockets and the
 * split across them.
 *
 * The third of the three data-layer files, and the division between them is
 * deliberate. `pockets.ts` reads a period back out and writes nothing.
 * `ledger.ts` writes spends and maintains `spent_amount`. This one writes the
 * structure those two operate on, and it is the only thing that does.
 *
 * Until it existed, `devSeed.ts` was the only writer of an allowance in the
 * app — and it is `__DEV__`-only, so a published build opened permanently
 * empty for every tester. Onboarding is what fixes that, and this is what
 * onboarding writes through.
 *
 * Synchronous, matching the driver, and every write is inside one
 * `db.transaction` — the same discipline as `ledger.ts`. A half-written budget
 * is worse than none: an allowance with no pockets draws an empty month the
 * student cannot fix from any screen.
 *
 * # Why each one comes in two halves
 *
 * Every write here exists as `fooIn(tx, …)`, which needs to already be inside
 * a transaction, and `foo(db, …)`, which opens one around it. SQLite has no
 * nested transactions — a second `BEGIN` is an error, not a savepoint — so a
 * function that opens its own cannot be called from inside another's.
 *
 * Onboarding is what needs this: it writes a student, their pockets, their
 * allowance and the split across it, and either all of that lands or none of
 * it does. An allowance written without its pockets would pass the gate that
 * decides whether onboarding runs, and the student would arrive at an empty
 * Home with no way back. `ledger.ts` splits `recomputeSpentAmount` from its
 * callers for the same reason.
 */

import { and, eq, inArray } from 'drizzle-orm';

import { currentPeriodFor } from '../domain/dates';
import { Money } from '../domain/money';
import {
  AllowanceSource,
  PayoutStatus,
  RolloverPolicy,
  SyncStatus,
} from '../domain/models/enums';
import { Pocket } from '../domain/models/pocket';
import { DEFAULT_POCKET_ICON_KEY } from '../domain/models/pocketTemplate';
import {
  validateAllocation,
  type AllocationValidation,
} from '../domain/rules/allocation';
import { newId } from './client';
import { isoDate } from './conversions';
import { allowance, appUser, budgetPocket, userPocketTemplate } from './schema';
import type { Database, Transactor } from './types';

/**
 * A split that broke a rule, thrown rather than returned.
 *
 * `saveAllocation` is the last point at which an invalid split can be stopped,
 * and by then the screen has already had its chance to say what is wrong
 * politely — `validateAllocation` is what it asked. Reaching here means the
 * screen did not ask, or asked and wrote anyway, and both are bugs rather than
 * situations the student can resolve. It carries the validation so a caller
 * that does want to recover has the same failures the screen would have shown.
 */
export class AllocationRejected extends Error {
  readonly validation: AllocationValidation;

  constructor(validation: AllocationValidation) {
    super(
      `the split was not saved: ${validation.failures
        .map((failure) => failure.message)
        .join(' ')}`
    );
    this.name = 'AllocationRejected';
    this.validation = validation;
  }
}

/**
 * Creates the `app_user` row everything else hangs off.
 *
 * Every other table here references it with `ON DELETE CASCADE`, so this is
 * the first write onboarding makes and the one "clear all local data" removes.
 *
 * `pinHash` is a hash and this function has no way to tell one from a PIN, so
 * it must never be handed a PIN (NFR4). Hashing is the caller's job because it
 * is asynchronous — `expo-crypto` offers no synchronous digest — and nothing
 * in the data layer is async.
 *
 * `onboardedAt` stays null. It is set by `completeOnboarding` once the
 * allowance and pockets are written, so a run that dies halfway leaves a
 * student who has not onboarded rather than one who has, with nothing to show.
 */
export function createStudent(
  db: Database,
  options: {
    userId: string;
    displayName: string;
    pinHash: string;
    biometricEnabled?: boolean;
    now?: Date;
  }
): string {
  return db.transaction((tx) => createStudentIn(tx, options));
}

/** @see createStudent */
export function createStudentIn(
  tx: Transactor,
  {
    userId,
    displayName,
    pinHash,
    biometricEnabled = false,
    now = new Date(),
  }: {
    userId: string;
    displayName: string;
    pinHash: string;
    biometricEnabled?: boolean;
    now?: Date;
  }
): string {
  const name = displayName.trim();
  if (name.length === 0) {
    throw new RangeError('a student needs a name to show on their own screen');
  }
  if (pinHash.trim().length === 0) {
    throw new RangeError('a student row must carry a PIN hash (NFR4)');
  }

  const at = now.getTime();
  tx.insert(appUser)
    .values({
      userId,
      displayName: name,
      pinHash,
      biometricEnabled,
      onboardedAt: null,
      createdAt: at,
      syncStatus: SyncStatus.pending,
      updatedAt: at,
    })
    .run();

  return userId;
}

/**
 * Marks onboarding finished.
 *
 * A timestamp rather than a flag, because that is what the server stores; "is
 * it complete" is `onboardedAt !== null`. Idempotent: a second call leaves the
 * first instant in place, so a retried sync cannot move the date.
 */
export function completeOnboarding(
  db: Database,
  userId: string,
  options: { now?: Date } = {}
): void {
  db.transaction((tx) => completeOnboardingIn(tx, userId, options));
}

/** @see completeOnboarding */
export function completeOnboardingIn(
  tx: Transactor,
  userId: string,
  { now = new Date() }: { now?: Date } = {}
): void {
  const at = now.getTime();
  const rows = tx
    .select({ onboardedAt: appUser.onboardedAt })
    .from(appUser)
    .where(eq(appUser.userId, userId))
    .all();

  const row = rows[0];
  if (row === undefined) {
    throw new RangeError(`no student ${userId} to finish onboarding for`);
  }
  if (row.onboardedAt !== null) return;

  tx.update(appUser)
    .set({ onboardedAt: at, syncStatus: SyncStatus.pending, updatedAt: at })
    .where(eq(appUser.userId, userId))
    .run();
}

/**
 * The calendar date a payday lands on, within a period's opening month.
 *
 * The student picks a day of the month (§7.18's 1–31 grid), and
 * `allowance.disbursed_on` stores a date. This is the conversion, and it is
 * the whole of what the picked day does today: periods stay on the first
 * Friday that `dates.ts` computes, and this records when the money actually
 * arrived, which is exactly what the column is for — the schema note calls out
 * a late disbursement being correctable without the period arithmetic being
 * re-run.
 *
 * The day is taken in the calendar month the period opens in, clamped to that
 * month's length. February with a payday of the 31st pays on the 28th or 29th,
 * which is what §7.18's own helper line promises the student: "Months with
 * fewer days pay on the last one."
 *
 * It may therefore fall before `period_start`, and that is not an error: a
 * student paid on the 2nd and a period opening on the first Friday, the 5th,
 * is an ordinary arrangement. The two dates answer different questions.
 */
export function disbursementDateFor(periodStart: Date, payday: number): Date {
  if (!Number.isInteger(payday) || payday < 1 || payday > 31) {
    throw new RangeError(`a payday is a day of the month, not ${payday}`);
  }

  const year = periodStart.getFullYear();
  const month = periodStart.getMonth();
  // Day 0 of the next month is the last day of this one.
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(payday, daysInMonth));
}

/**
 * Writes the allowance for the period containing `asOf`.
 *
 * The period comes from `dates.ts` rather than from the payday. That split is
 * the point: `period_start`/`period_end` are the grid every figure in the app
 * is measured against, and `disbursed_on` is when the money turned up. A
 * student whose money arrives on the 25th still has a period, and
 * `currentAllowanceFor` finds it by the stored dates either way.
 *
 * `idx_allowance_one_per_period` means a second call for the same period
 * throws rather than quietly creating a second allowance the reads would have
 * to choose between.
 */
export function createAllowance(
  db: Database,
  options: {
    userId: string;
    amount: Money;
    payday: number;
    asOf?: Date;
    payoutStatus?: PayoutStatus;
    source?: AllowanceSource;
  }
): string {
  return db.transaction((tx) => createAllowanceIn(tx, options));
}

/** @see createAllowance */
export function createAllowanceIn(
  tx: Transactor,
  {
    userId,
    amount,
    payday,
    asOf = new Date(),
    payoutStatus = PayoutStatus.active,
    source = AllowanceSource.manual,
  }: {
    userId: string;
    amount: Money;
    /** Day of the month, 1–31, from §7.18's picker. */
    payday: number;
    asOf?: Date;
    payoutStatus?: PayoutStatus;
    source?: AllowanceSource;
  }
): string {
  if (!amount.isPositive) {
    throw new RangeError('an allowance must be a positive amount');
  }

  const period = currentPeriodFor(asOf);
  const disbursedOn = disbursementDateFor(period.start, payday);
  const allowanceId = newId();
  const at = asOf.getTime();

  tx.insert(allowance)
    .values({
      allowanceId,
      userId,
      amountCents: amount.cents,
      periodStart: isoDate(period.start),
      periodEnd: isoDate(period.end),
      payoutStatus,
      source,
      isClosed: false,
      closedAt: null,
      disbursedOn: isoDate(disbursedOn),
      createdAt: at,
      syncStatus: SyncStatus.pending,
      updatedAt: at,
    })
    .run();

  return allowanceId;
}

/**
 * Writes one pocket template: the student's configuration for a pocket, with
 * no period attached.
 *
 * Takes the three things a `PocketTemplate` carries — name, glyph, hue — plus
 * the two a suggestion does not (`isEssential`, `displayOrder`), which are
 * decisions about a funded pocket rather than about how one is drawn.
 *
 * `displayOrder` defaults to the end of the student's existing pockets, so
 * adding one later does not collide with an order already in use. That matters
 * beyond tidiness: `pocketsIn` orders by it, and two pockets sharing an order
 * fall back to a template-id tie-break the student never chose.
 *
 * `idx_template_user_name` is unique, so a duplicate name throws. That is the
 * right behaviour — two pockets called Groceries cannot be told apart in a
 * list — and the screen catches it to say so.
 */
export function createTemplate(
  db: Database,
  options: {
    userId: string;
    name: string;
    iconKey?: string;
    colourIndex: number;
    isEssential?: boolean;
    displayOrder?: number;
    rolloverPolicy?: RolloverPolicy;
    now?: Date;
  }
): string {
  return db.transaction((tx) => createTemplateIn(tx, options));
}

/** @see createTemplate */
export function createTemplateIn(
  tx: Transactor,
  {
    userId,
    name,
    iconKey = DEFAULT_POCKET_ICON_KEY,
    colourIndex,
    isEssential = false,
    displayOrder,
    rolloverPolicy = RolloverPolicy.carryOver,
    now = new Date(),
  }: {
    userId: string;
    name: string;
    iconKey?: string;
    colourIndex: number;
    isEssential?: boolean;
    displayOrder?: number;
    rolloverPolicy?: RolloverPolicy;
    now?: Date;
  }
): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) {
    throw new RangeError('a pocket needs a name');
  }
  if (!Number.isInteger(colourIndex) || colourIndex < 0 || colourIndex > 9) {
    throw new RangeError(
      `colourIndex is an index into the ten-hue ramp, not ${colourIndex}`
    );
  }

  const templateId = newId();
  const at = now.getTime();

  tx.insert(userPocketTemplate)
    .values({
      templateId,
      userId,
      name: trimmed,
      isEssential,
      colourIndex,
      iconKey,
      displayOrder: displayOrder ?? nextDisplayOrder(tx, userId),
      rolloverPolicy,
      isActive: true,
      createdAt: at,
      syncStatus: SyncStatus.pending,
      updatedAt: at,
    })
    .run();

  return templateId;
}

/**
 * Deletes a student and everything that hangs off them.
 *
 * One delete: `allowance`, `user_pocket_template`, `budget_pocket` and
 * `transaction_record` all cascade from `app_user`, which is why that row is
 * written first and removed last.
 *
 * This is how the empty states and onboarding are reached again on a handset.
 * It was `clearDemoData` in `devSeed.ts` and is not a development affordance:
 * there is no server copy of any of this (NFR3), so it is the only way a
 * student can start over, and Settings will want it under its own words.
 */
export function clearLocalData(db: Database, userId: string): void {
  db.transaction((tx) => {
    tx.delete(appUser).where(eq(appUser.userId, userId)).run();
  });
}

/** One past the highest order this student has used, active or retired. */
function nextDisplayOrder(tx: Transactor, userId: string): number {
  const rows = tx
    .select({ displayOrder: userPocketTemplate.displayOrder })
    .from(userPocketTemplate)
    .where(eq(userPocketTemplate.userId, userId))
    .all();

  return rows.reduce((highest, row) => Math.max(highest, row.displayOrder + 1), 0);
}

/** One pocket's share of a period. */
export interface AllocationEntry {
  readonly templateId: string;
  readonly amount: Money;
}

/**
 * Saves a split across a period's pockets, creating the `budget_pocket` rows
 * if the period has not been instantiated yet.
 *
 * This is the write `validateAllocation` never had. The rules it enforces are
 * that function's — BR-01 against the allowance plus carry-in, BR-09's three
 * to ten pockets, no negative share — and they are enforced by *calling* it,
 * not by restating them. A second copy of BR-01 here is a second copy to
 * disagree with the first, and the one that runs last would win silently.
 *
 * All of it in one transaction. A split that half-lands leaves pockets holding
 * numbers that do not add up to the allowance above them, which is the one
 * thing the hero and its rows are built never to do.
 *
 * `spent_amount` is not touched. It is derived, and `recomputeSpentAmount` in
 * `ledger.ts` is the only thing that writes it.
 */
export function saveAllocation(
  db: Database,
  options: {
    allowanceId: string;
    entries: readonly AllocationEntry[];
    now?: Date;
  }
): void {
  db.transaction((tx) => saveAllocationIn(tx, options));
}

/** @see saveAllocation */
export function saveAllocationIn(
  tx: Transactor,
  {
    allowanceId,
    entries,
    now = new Date(),
  }: {
    allowanceId: string;
    entries: readonly AllocationEntry[];
    now?: Date;
  }
): void {
  const at = now.getTime();

  {
    const allowanceRows = tx
      .select({
        amountCents: allowance.amountCents,
        userId: allowance.userId,
      })
      .from(allowance)
      .where(eq(allowance.allowanceId, allowanceId))
      .all();

    const found = allowanceRows[0];
    if (found === undefined) {
      throw new RangeError(`no allowance ${allowanceId} to allocate against`);
    }

    // Every template named must belong to this allowance's student. Without
    // this, a mistyped id would write a pocket into someone else's period —
    // and the foreign key would happily accept it.
    const templateIds = entries.map((entry) => entry.templateId);
    const templates =
      templateIds.length === 0
        ? []
        : tx
            .select({
              templateId: userPocketTemplate.templateId,
              name: userPocketTemplate.name,
              isEssential: userPocketTemplate.isEssential,
              colourIndex: userPocketTemplate.colourIndex,
              iconKey: userPocketTemplate.iconKey,
              displayOrder: userPocketTemplate.displayOrder,
            })
            .from(userPocketTemplate)
            .where(
              and(
                eq(userPocketTemplate.userId, found.userId),
                inArray(userPocketTemplate.templateId, templateIds)
              )
            )
            .all();

    if (templates.length !== new Set(templateIds).size) {
      throw new RangeError(
        'a template in this split does not belong to the allowance\'s student'
      );
    }

    // What is already there, so carry-in counts towards what may be assigned.
    const existing = new Map(
      tx
        .select({
          pocketId: budgetPocket.pocketId,
          templateId: budgetPocket.templateId,
          carriedInAmount: budgetPocket.carriedInAmount,
        })
        .from(budgetPocket)
        .where(eq(budgetPocket.allowanceId, allowanceId))
        .all()
        .map((row) => [row.templateId, row])
    );

    const byTemplate = new Map(templates.map((row) => [row.templateId, row]));
    const proposed = entries.map((entry) => {
      const template = byTemplate.get(entry.templateId)!;
      return new Pocket({
        pocketId: existing.get(entry.templateId)?.pocketId ?? null,
        templateId: template.templateId,
        name: template.name,
        isEssential: template.isEssential,
        colourIndex: template.colourIndex,
        iconKey: template.iconKey,
        displayOrder: template.displayOrder,
        allocated: entry.amount,
        carriedIn: new Money(existing.get(entry.templateId)?.carriedInAmount ?? 0),
      });
    });

    const validation = validateAllocation({
      allowanceTotal: new Money(found.amountCents),
      pockets: proposed,
    });
    if (!validation.isValid) throw new AllocationRejected(validation);

    for (const pocket of proposed) {
      const row = existing.get(pocket.templateId!);
      if (row === undefined) {
        tx.insert(budgetPocket)
          .values({
            pocketId: newId(),
            allowanceId,
            templateId: pocket.templateId!,
            allocatedAmount: pocket.allocated.cents,
            carriedInAmount: pocket.carriedIn.cents,
            createdAt: at,
            syncStatus: SyncStatus.pending,
            updatedAt: at,
          })
          .run();
      } else {
        tx.update(budgetPocket)
          .set({
            allocatedAmount: pocket.allocated.cents,
            syncStatus: SyncStatus.pending,
            updatedAt: at,
          })
          .where(eq(budgetPocket.pocketId, row.pocketId))
          .run();
      }
    }
  }
}
