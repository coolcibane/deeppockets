/**
 * The split the student is editing, before it is written.
 *
 * Allocate is the one screen whose whole job is arithmetic, so none of that
 * arithmetic is done in the screen. This holds the draft and the four things
 * that can happen to it — a stepper moves one pocket, "Split evenly" moves all
 * of them, "Use last month" copies a previous decision, and the whole thing is
 * turned into rows for the write — and nothing here imports React or React
 * Native, so each one is testable on its own.
 *
 * # A draft of allocations, not of pockets
 *
 * Keyed by `templateId` and holding `allocated` alone. The rest of a `Pocket`
 * is not the student's to change here: `carriedIn` was decided by last
 * period's close and `spent` is a fact about what has already happened. A
 * draft that carried whole pockets could put either of them back, and a screen
 * that can silently rewrite what was spent is a screen that can lose money.
 *
 * `applyTo` is what turns the draft back into pockets, and it is the only way
 * the rules see it — `validateAllocation` and `unallocatedAmount` both take
 * pockets, and they are the same two functions the write calls. So what the
 * docked bar reports and what `saveAllocation` enforces cannot disagree.
 *
 * # Money that is not in the draft
 *
 * A pocket with no entry keeps what it already had, rather than dropping to
 * zero. That matters for "Use last month": a template that did not exist last
 * month has nothing to copy, and the student's current figure for it is a
 * better answer than nothing.
 */

import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import {
  AllocationFailure,
  AllocationFailureReason,
  splitEvenly,
} from '../../domain/rules/allocation';

/** What each pocket is being given, keyed by template. */
export type AllocationDraft = ReadonlyMap<string, Money>;

/** The split as it stands in the database — where the screen opens. */
export function draftFrom(pockets: readonly Pocket[]): AllocationDraft {
  return new Map(pockets.map((pocket) => [pocket.templateId, pocket.allocated]));
}

/**
 * What one pocket holds in the draft.
 *
 * Falls back to the pocket's own figure rather than to zero, so a draft that
 * has never been touched reads the same as the period it came from.
 */
export function amountFor(draft: AllocationDraft, pocket: Pocket): Money {
  return draft.get(pocket.templateId) ?? pocket.allocated;
}

/**
 * One stepper press.
 *
 * Negative is refused rather than clamped. §7.6's stepper already stops its
 * own minus at zero, so a negative arriving here is a caller that has gone
 * around the control — and `validateAllocation` would reject the split at the
 * end of it anyway, three taps after the mistake.
 */
export function withAmount(
  draft: AllocationDraft,
  templateId: string,
  amount: Money
): AllocationDraft {
  if (amount.isNegative) {
    throw new RangeError('a pocket cannot be given less than nothing');
  }
  const next = new Map(draft);
  next.set(templateId, amount);
  return next;
}

/**
 * "Split evenly" — `available` shared across every pocket on the screen.
 *
 * `splitEvenly` does the dividing, including where the odd cent goes, so the
 * shortcut and the even split onboarding writes cannot land on different
 * answers for the same money.
 *
 * In display order, because that is the order `splitEvenly` hands the
 * remainder out in: the student sees the extra cent on the pocket at the top
 * of their own list rather than on whichever one a query returned first.
 */
export function splitEvenlyDraft(
  pockets: readonly Pocket[],
  available: Money
): AllocationDraft {
  if (pockets.length === 0) return new Map();

  const ordered = [...pockets].sort((a, b) => a.displayOrder - b.displayOrder);
  const shares = splitEvenly(available, ordered.length);
  return new Map(ordered.map((pocket, index) => [pocket.templateId, shares[index]]));
}

/**
 * "Use last month" — last period's allocation, for the pockets that had one.
 *
 * A template with no entry last month keeps its current figure. The two months
 * are not required to hold the same pockets, and a pocket the student added
 * since is not one they decided nothing about — it is one the question was
 * never put to.
 *
 * This deliberately does not reconcile to the new allowance. Last month's
 * split against a different total may well leave money over or go past it, and
 * the docked bar says which — reporting the overshoot rather than preventing
 * it is what §7.6 asks of every ceiling in the app.
 */
export function fromLastMonth(
  pockets: readonly Pocket[],
  last: ReadonlyMap<string, Money>
): AllocationDraft {
  return new Map(
    pockets.map((pocket) => [
      pocket.templateId,
      last.get(pocket.templateId) ?? pocket.allocated,
    ])
  );
}

/** Whether anything in the draft differs from what is stored. */
export function isDirty(draft: AllocationDraft, pockets: readonly Pocket[]): boolean {
  return pockets.some((pocket) => !amountFor(draft, pocket).equals(pocket.allocated));
}

/**
 * The draft as pockets, for the rules.
 *
 * Every figure the screen shows goes through here first, so the live total in
 * the docked bar is `unallocatedAmount` of the same pockets `validateAllocation`
 * judges and `saveAllocation` writes.
 */
export function applyTo(
  pockets: readonly Pocket[],
  draft: AllocationDraft
): Pocket[] {
  return pockets.map((pocket) =>
    pocket.copyWith({ allocated: amountFor(draft, pocket) })
  );
}

/** The draft in the shape `saveAllocation` takes. */
export function entriesFrom(
  pockets: readonly Pocket[],
  draft: AllocationDraft
): { templateId: string; amount: Money }[] {
  return pockets.map((pocket) => ({
    templateId: pocket.templateId,
    amount: amountFor(draft, pocket),
  }));
}

/**
 * The most this pocket can hold before BR-01 fails, given the rest of the draft.
 *
 * The whole allowance plus carry-in, less what every *other* pocket is being
 * given. Deliberately not floored at zero: once the other pockets alone are
 * past the available money the ceiling is negative, and a negative ceiling is
 * the honest figure. Flooring it would make `amount - ceiling` smaller than
 * the shortfall the docked bar reports, and a row that names a different
 * number from the bar above it is a row nobody can act on.
 *
 * The identity that matters, and the one the tests pin: for any pocket,
 * `amount > ceiling` exactly when `validateAllocation` raises
 * `exceedsAllowance`, and `amount - ceiling` is exactly that failure's
 * `amount`. So the ceiling is not a second copy of BR-01 — it is BR-01, read
 * one pocket at a time.
 */
export function ceilingFor(
  pockets: readonly Pocket[],
  draft: AllocationDraft,
  available: Money,
  pocket: Pocket
): Money {
  const elsewhere = Money.sum(
    pockets
      .filter((other) => other.templateId !== pocket.templateId)
      .map((other) => amountFor(draft, other))
  );
  return available.subtract(elsewhere);
}

/**
 * The sentence a pocket past its ceiling owes the student, or null.
 *
 * `AllocationFailure` writes it, exactly as it does for the screen's alert and
 * for the refused save. A stepper held past the total and a figure typed past
 * it produce the same failure, with the same amount in it, because both arrive
 * here as nothing more than a number.
 */
export function overshootFailure(amount: Money, ceiling: Money): AllocationFailure | null {
  if (!amount.gt(ceiling)) return null;
  return new AllocationFailure({
    reason: AllocationFailureReason.exceedsAllowance,
    amount: amount.subtract(ceiling),
  });
}

/**
 * The money this period has to place: the allowance plus everything carried in.
 *
 * The same sum BR-01 is measured against in `validateAllocation`, which is why
 * "Split evenly" reaches exactly zero left to allocate rather than leaving the
 * carry-over stranded.
 */
export function availableIn(allowanceTotal: Money, pockets: readonly Pocket[]): Money {
  return allowanceTotal.add(Money.sum(pockets.map((pocket) => pocket.carriedIn)));
}
