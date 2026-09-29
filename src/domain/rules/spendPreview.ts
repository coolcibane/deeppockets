/**
 * Log spend's preview (§7.27, §7.33, added 2026-09-30): what a spend would do,
 * shown while it is typed, before anything is saved.
 *
 * # Read-only
 *
 * This reads the same figures the gate reads — `authoriseSpend`, and the
 * essential pockets under a tenth the way the gate names them — and writes
 * nothing, and returns nothing a screen could write. It informs and never
 * bypasses: a spend that needs an override still goes through the gate and the
 * PIN (BR-05), because Log spend's primary still asks `authoriseSpend` and
 * nothing here answers it.
 *
 * # What it says
 *
 * One alert, at most: the override the spend needs, or — when it needs none —
 * that it would take an essential pocket under a tenth and lock the
 * non-essential ones. The override wins where both are true (decided
 * 2026-09-30): it is what the next tap does, and a transfer's alert names the
 * shortfall. Then at most three rows: the essential pockets already under a
 * tenth, the chosen pocket before and after, and what is left a day before and
 * after. The per-day figures are floored with the hero's own rule,
 * `perDayUntilPayday`, so they cannot disagree by a cent with the figure the
 * student has just seen on Home (decided 2026-09-30). No shortfall figure in
 * the rows, no per-pocket daily budget, no projection.
 *
 * Nothing here imports React or React Native.
 */

import { AllowancePeriod, daysRemainingIn } from '../dates';
import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { essentialsAtRisk, isLockedIn, remainingIn } from './pocketCalculations';
import { OverrideKind, RequiresOverride, authoriseSpend } from './spendAuthorisation';
import { allowanceRemainingOf, perDayUntilPayday } from './velocity';

export type PreviewAlert =
  /** "R20,00 more than Social has" · "Where does the rest come from?" */
  | { readonly kind: 'transfer'; readonly pocketName: string; readonly shortfall: Money; readonly hasNoSources: boolean }
  /** "Social is locked" · "Spend it from Social?" */
  | { readonly kind: 'consent'; readonly pocketName: string }
  /** "2 non-essential pockets would lock" · "Groceries would have R72,00 left, under a tenth, …" */
  | {
      readonly kind: 'wouldLock';
      readonly lockCount: number;
      readonly essentialName: string;
      readonly essentialLeft: Money;
    };

/** The essential pockets under a tenth now: one is named, several are counted, as Home's alert does. */
export type AtRiskLine =
  | { readonly kind: 'one'; readonly name: string; readonly remaining: Money }
  | { readonly kind: 'several'; readonly count: number };

export interface PocketChange {
  readonly name: string;
  /** What it has now. Never below R0,00: money is never signed. */
  readonly before: Money;
  /** What it would have. Never below R0,00; the alert names the difference. */
  readonly after: Money;
  /**
   * The pocket as it would stand once the spend is through — with the
   * transfer, when one is needed — for its meter at the after level.
   */
  readonly afterPocket: Pocket;
}

export interface SpendPreview {
  readonly alert: PreviewAlert | null;
  readonly atRisk: AtRiskLine | null;
  readonly pocket: PocketChange;
  readonly perDay: { readonly before: Money; readonly after: Money };
}

/** Null when there is nothing to say: no pocket, or no amount — "Empty or zero amount: nothing is drawn." */
export function previewSpend({
  pocket,
  amount,
  allPockets,
  period,
  asOf = new Date(),
}: {
  pocket: Pocket | null;
  amount: Money;
  allPockets: readonly Pocket[];
  period: AllowancePeriod;
  asOf?: Date;
}): SpendPreview | null {
  if (pocket === null || !amount.isPositive) return null;

  const authorisation = authoriseSpend({ pocket, amount, allPockets });
  const shortfall = authorisation instanceof RequiresOverride ? authorisation.shortfall : Money.zero;
  const afterPocket = pocket.copyWith({
    // A transfer moves the shortfall in first, so the spend lands on what the
    // pocket then holds — exactly nothing, unless it was over already.
    allocated: pocket.allocated.add(shortfall),
    spent: pocket.spent.add(amount),
  });
  const after = allPockets.map((entry) => (entry.templateId === pocket.templateId ? afterPocket : entry));

  const days = daysRemainingIn(period, asOf);
  const left = allowanceRemainingOf(allPockets);

  return {
    alert: alertFor(authorisation, pocket, afterPocket, allPockets, after),
    atRisk: atRiskLine(pocket, allPockets),
    pocket: {
      name: pocket.name,
      before: atLeastZero(remainingIn(pocket)),
      after: atLeastZero(remainingIn(pocket).subtract(amount)),
      afterPocket,
    },
    perDay: {
      before: perDayUntilPayday(left, days),
      // A transfer moves money between pockets and leaves the month's total
      // alone; what the month loses is the spend.
      after: perDayUntilPayday(left.subtract(amount), days),
    },
  };
}

function alertFor(
  authorisation: ReturnType<typeof authoriseSpend>,
  pocket: Pocket,
  afterPocket: Pocket,
  before: readonly Pocket[],
  after: readonly Pocket[],
): PreviewAlert | null {
  if (authorisation instanceof RequiresOverride) {
    return authorisation.overrideKind === OverrideKind.transfer
      ? {
          kind: 'transfer',
          pocketName: pocket.name,
          shortfall: authorisation.shortfall,
          hasNoSources: authorisation.hasNoSources,
        }
      : { kind: 'consent', pocketName: pocket.name };
  }

  // Would this spend be the one that locks them? Not if they are locked
  // already, and only an essential pocket going under a tenth can do it.
  if (essentialsAtRisk(before).length > 0) return null;
  if (!essentialsAtRisk(after).some((entry) => entry.templateId === pocket.templateId)) return null;
  const lockCount = after.filter((entry) => isLockedIn(entry, after)).length;
  if (lockCount === 0) return null;
  return {
    kind: 'wouldLock',
    lockCount,
    essentialName: pocket.name,
    essentialLeft: atLeastZero(remainingIn(afterPocket)),
  };
}

/** As the gate names them: essential pockets under a tenth, other than the one being spent from. */
function atRiskLine(pocket: Pocket, pockets: readonly Pocket[]): AtRiskLine | null {
  const atRisk = essentialsAtRisk(pockets).filter((entry) => entry.templateId !== pocket.templateId);
  if (atRisk.length === 0) return null;
  if (atRisk.length > 1) return { kind: 'several', count: atRisk.length };
  return { kind: 'one', name: atRisk[0].name, remaining: remainingIn(atRisk[0]) };
}

function atLeastZero(money: Money): Money {
  return money.isNegative ? Money.zero : money;
}
