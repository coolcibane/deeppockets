/**
 * Reading a period and its pockets back out as domain objects.
 *
 * The boundary the screens sit behind. Every row that leaves this file has
 * already become a `Pocket`, a `Money` and an `AllowancePeriod`, so no screen
 * ever sees a cents integer or an ISO string, and no screen decides what a
 * pocket's health is — `calculatePocket` does, from these figures.
 *
 * Reads only. Writes go through `ledger.ts` (spends) and, when it exists, the
 * allocation layer; keeping them apart is what makes it obvious that a screen
 * rendering a list cannot have changed anything.
 *
 * Synchronous, matching the driver. See `types.ts`.
 */

import { and, asc, desc, eq, gt, gte, lt, lte } from 'drizzle-orm';

import { AllowancePeriod } from '../domain/dates';
import { Money } from '../domain/money';
import {
  payoutStatusFromWire,
  rolloverPolicyFromWire,
  type PayoutStatus,
} from '../domain/models/enums';
import { Pocket } from '../domain/models/pocket';
import { PocketTemplate } from '../domain/models/pocketTemplate';
import { fromIsoDate, isoDate } from './conversions';
import { allowance, budgetPocket, userPocketTemplate } from './schema';
import type { Readable } from './types';

/** One period's allowance, as the screens need it. */
export interface CurrentAllowance {
  readonly allowanceId: string;
  /** What was paid in. Not what is left — that is the pockets' business. */
  readonly amount: Money;
  readonly period: AllowancePeriod;
  readonly payoutStatus: PayoutStatus;
  /** True once the period has been closed and its rollovers written. */
  readonly isClosed: boolean;
}

/**
 * The allowance whose period contains `asOf`, or null when there is none.
 *
 * Matched on the stored `period_start`/`period_end` rather than by recomputing
 * the period from `dates.ts`. The two agree today — both are the first-Friday
 * rule — and the stored dates are still the ones to read: they are what the
 * rest of the data was written against, so a student whose period was created
 * before a fix to that maths, or corrected by hand after a late disbursement,
 * still sees their own money.
 *
 * Null is a real answer and the common one before onboarding has run. It is
 * not an error, and the caller renders the §7.10 empty state for it.
 */
export function currentAllowanceFor(
  tx: Readable,
  userId: string,
  asOf: Date
): CurrentAllowance | null {
  const today = isoDate(asOf);

  const rows = tx
    .select()
    .from(allowance)
    .where(
      and(
        eq(allowance.userId, userId),
        lte(allowance.periodStart, today),
        gte(allowance.periodEnd, today)
      )
    )
    // A period is unique per user (`idx_allowance_one_per_period`), so this can
    // only match one row — ordered anyway so that overlapping rows written by
    // an older build resolve to the newest rather than to an arbitrary one.
    .orderBy(desc(allowance.periodStart))
    .limit(1)
    .all();

  const row = rows[0];
  if (row === undefined) return null;

  return {
    allowanceId: row.allowanceId,
    amount: new Money(row.amountCents),
    period: new AllowancePeriod(
      fromIsoDate(row.periodStart),
      fromIsoDate(row.periodEnd)
    ),
    payoutStatus: payoutStatusFromWire(row.payoutStatus),
    isClosed: row.isClosed,
  };
}

/**
 * Every pocket in a period, in the order the student arranged them.
 *
 * An inner join: a `budget_pocket` whose template has been deleted is not a
 * pocket the app can draw — it has no name, no hue and no glyph — and the
 * cascade on `template_id` means such a row cannot exist. The join states that
 * rather than assuming it.
 */
export function pocketsIn(tx: Readable, allowanceId: string): Pocket[] {
  return tx
    .select({
      pocketId: budgetPocket.pocketId,
      templateId: userPocketTemplate.templateId,
      name: userPocketTemplate.name,
      isEssential: userPocketTemplate.isEssential,
      colourIndex: userPocketTemplate.colourIndex,
      iconKey: userPocketTemplate.iconKey,
      displayOrder: userPocketTemplate.displayOrder,
      rolloverPolicy: userPocketTemplate.rolloverPolicy,
      allocatedAmount: budgetPocket.allocatedAmount,
      carriedInAmount: budgetPocket.carriedInAmount,
      spentAmount: budgetPocket.spentAmount,
    })
    .from(budgetPocket)
    .innerJoin(
      userPocketTemplate,
      eq(userPocketTemplate.templateId, budgetPocket.templateId)
    )
    .where(eq(budgetPocket.allowanceId, allowanceId))
    // `display_order` is not unique, so template_id breaks the tie. Without it
    // two pockets sharing an order could swap places between reads, and a list
    // that reshuffles under a student is a list they stop trusting.
    .orderBy(asc(userPocketTemplate.displayOrder), asc(userPocketTemplate.templateId))
    .all()
    .map(
      (row) =>
        new Pocket({
          pocketId: row.pocketId,
          templateId: row.templateId,
          name: row.name,
          isEssential: row.isEssential,
          colourIndex: row.colourIndex,
          iconKey: row.iconKey,
          displayOrder: row.displayOrder,
          rolloverPolicy: rolloverPolicyFromWire(row.rolloverPolicy),
          allocated: new Money(row.allocatedAmount),
          carriedIn: new Money(row.carriedInAmount),
          spent: new Money(row.spentAmount),
        })
    );
}

/**
 * A student's pocket templates, with no period attached.
 *
 * What onboarding's suggested-pockets step and the picker read: the
 * configuration on its own, before there is an allowance to fund it from. See
 * `PocketTemplate` for why that is a different type from `Pocket`.
 *
 * Retired templates (`is_active = 0`) are left out. The app retires rather than
 * deletes, because deleting one would cascade through its pockets into the
 * ledger.
 */
export function activeTemplatesFor(tx: Readable, userId: string): PocketTemplate[] {
  return tx
    .select({
      templateId: userPocketTemplate.templateId,
      name: userPocketTemplate.name,
      iconKey: userPocketTemplate.iconKey,
      colourIndex: userPocketTemplate.colourIndex,
    })
    .from(userPocketTemplate)
    .where(
      and(
        eq(userPocketTemplate.userId, userId),
        eq(userPocketTemplate.isActive, true)
      )
    )
    .orderBy(asc(userPocketTemplate.displayOrder), asc(userPocketTemplate.templateId))
    .all()
    .map((row) => new PocketTemplate(row));
}

/**
 * The active templates as figure-less `Pocket`s, in display order.
 *
 * What `closePeriod` builds the next period from, and what it reads to know a
 * template has been retired. It needs the rollover policy, the essential flag
 * and the display order, which `activeTemplatesFor` deliberately leaves out —
 * that one is for drawing a template, this one is for deciding about it.
 */
export function activeTemplatePocketsFor(tx: Readable, userId: string): Pocket[] {
  return tx
    .select()
    .from(userPocketTemplate)
    .where(
      and(
        eq(userPocketTemplate.userId, userId),
        eq(userPocketTemplate.isActive, true)
      )
    )
    .orderBy(asc(userPocketTemplate.displayOrder), asc(userPocketTemplate.templateId))
    .all()
    .map(
      (row) =>
        new Pocket({
          templateId: row.templateId,
          name: row.name,
          isEssential: row.isEssential,
          colourIndex: row.colourIndex,
          iconKey: row.iconKey,
          displayOrder: row.displayOrder,
          rolloverPolicy: rolloverPolicyFromWire(row.rolloverPolicy),
        })
    );
}

/** A template and whether it is still in use, for Profile's pocket list. */
export interface TemplateEntry {
  readonly pocket: Pocket;
  readonly isActive: boolean;
}

/**
 * Every template the student has ever made, active first and then retired,
 * each in display order. What Profile lists: a retired pocket is still the
 * student's, and bringing one back has to start from seeing it.
 */
export function allTemplatesFor(tx: Readable, userId: string): TemplateEntry[] {
  return tx
    .select()
    .from(userPocketTemplate)
    .where(eq(userPocketTemplate.userId, userId))
    .orderBy(
      desc(userPocketTemplate.isActive),
      asc(userPocketTemplate.displayOrder),
      asc(userPocketTemplate.templateId)
    )
    .all()
    .map((row) => ({
      isActive: row.isActive,
      pocket: new Pocket({
        templateId: row.templateId,
        name: row.name,
        isEssential: row.isEssential,
        colourIndex: row.colourIndex,
        iconKey: row.iconKey,
        displayOrder: row.displayOrder,
        rolloverPolicy: rolloverPolicyFromWire(row.rolloverPolicy),
      }),
    }));
}

/**
 * The student's most recent allowance, whatever period it covers, or null
 * before onboarding.
 *
 * `currentAllowanceFor` asks "is there one for today"; this asks "what was the
 * last one", which is the question a period close starts from. The two differ
 * exactly on the day a period ends.
 */
export function latestAllowanceFor(tx: Readable, userId: string): CurrentAllowance | null {
  const rows = tx
    .select()
    .from(allowance)
    .where(eq(allowance.userId, userId))
    .orderBy(desc(allowance.periodStart))
    .limit(1)
    .all();

  const row = rows[0];
  if (row === undefined) return null;
  return toCurrentAllowance(row);
}

/** One allowance by id, for a screen that was handed the id. */
export function allowanceById(tx: Readable, allowanceId: string): CurrentAllowance | null {
  const rows = tx
    .select()
    .from(allowance)
    .where(eq(allowance.allowanceId, allowanceId))
    .limit(1)
    .all();

  const row = rows[0];
  if (row === undefined) return null;
  return toCurrentAllowance(row);
}

/**
 * The allowance that followed the one ending on `periodEnd`, or null.
 *
 * The first one to start after it, rather than the calendar's next period: a
 * student who did not open the app for a month is closed straight into the
 * period they came back in, so the one that follows may not be adjacent.
 */
export function nextAllowanceAfter(
  tx: Readable,
  userId: string,
  periodEnd: Date
): CurrentAllowance | null {
  const rows = tx
    .select()
    .from(allowance)
    .where(and(eq(allowance.userId, userId), gt(allowance.periodStart, isoDate(periodEnd))))
    .orderBy(asc(allowance.periodStart))
    .limit(1)
    .all();

  const row = rows[0];
  if (row === undefined) return null;
  return toCurrentAllowance(row);
}

function toCurrentAllowance(row: typeof allowance.$inferSelect): CurrentAllowance {
  return {
    allowanceId: row.allowanceId,
    amount: new Money(row.amountCents),
    period: new AllowancePeriod(fromIsoDate(row.periodStart), fromIsoDate(row.periodEnd)),
    payoutStatus: payoutStatusFromWire(row.payoutStatus),
    isClosed: row.isClosed,
  };
}

/**
 * The period before the one starting on `periodStart`, or null when there is
 * none.
 *
 * What Allocate's "Use last month" reads. Defined as the latest allowance that
 * *ended* before this one began, rather than as "the previous calendar month":
 * a student who skipped a month, or whose period was corrected after a late
 * disbursement, still gets the last split they actually made rather than a
 * lookup that misses and reports nothing to copy.
 *
 * Null is an ordinary answer — the first month is the common case — and the
 * screen disables the shortcut and says why rather than hiding it (§7.6).
 */
export function previousAllowanceFor(
  tx: Readable,
  userId: string,
  periodStart: Date
): CurrentAllowance | null {
  const rows = tx
    .select()
    .from(allowance)
    .where(
      and(eq(allowance.userId, userId), lt(allowance.periodEnd, isoDate(periodStart)))
    )
    .orderBy(desc(allowance.periodEnd))
    .limit(1)
    .all();

  const row = rows[0];
  if (row === undefined) return null;

  return {
    allowanceId: row.allowanceId,
    amount: new Money(row.amountCents),
    period: new AllowancePeriod(
      fromIsoDate(row.periodStart),
      fromIsoDate(row.periodEnd)
    ),
    payoutStatus: payoutStatusFromWire(row.payoutStatus),
    isClosed: row.isClosed,
  };
}

/**
 * What each template was given last period, keyed by template.
 *
 * A map rather than a list of pockets, because the caller is matching against
 * *this* period's pockets: a template that existed last month and does not now
 * has nothing to copy onto, and one that is new this month has nothing to copy
 * from. Both are ordinary, and a map makes each a lookup that misses rather
 * than a list that has to be searched and reconciled.
 *
 * `allocated` alone. Carry-in is this period's own — it was computed by the
 * close that ended last period — and spend belongs to the month it happened
 * in. Copying either would be copying a fact rather than a decision.
 */
export function lastAllocationFor(
  tx: Readable,
  allowanceId: string
): Map<string, Money> {
  return new Map(
    pocketsIn(tx, allowanceId).map((pocket) => [pocket.templateId, pocket.allocated])
  );
}
