/**
 * The spend being entered, and what the screen may say about it.
 *
 * `authoriseSpend` already decides whether a spend is allowed and
 * `spendAuthorisation.test.ts` already proves it. What is not covered by that,
 * and is the part a student actually reads, is the sentence under the amount
 * field: §7.5 asks the filled state to "state the limit" and the error state to
 * "name the exact shortfall". Both are money figures about their own pocket,
 * and both are wrong in ways nobody would notice in review — a helper that
 * names the allocation instead of what is left, a shortfall off by the
 * carry-over. So they are derived here, from `calculatePocket`, and tested.
 *
 * No React and no React Native, for that reason.
 *
 * # What is not decided here
 *
 * Whether the spend may go ahead. That is `authoriseSpend`, and this module
 * deliberately does not second-guess it: `canLog` gates on the two things the
 * *form* needs — an amount and a pocket — and nothing else. A screen that
 * disabled its own submit for a locked pocket would be a second copy of FR5's
 * isolation rule, and the quiet one, because a disabled button never explains
 * itself. The gate is a screen the student is sent to, not a button that stops
 * responding.
 */

import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { calculatePocket } from '../../domain/rules/pocketCalculations';

/** What the student has filled in so far. */
export interface SpendDraft {
  readonly amount: Money;
  /** Null until a pocket is chosen — the form opens with no pocket assumed. */
  readonly templateId: string | null;
  /** Optional. Empty means the row falls back to the time it happened. */
  readonly description: string;
}

export const EMPTY_SPEND: SpendDraft = {
  amount: Money.zero,
  templateId: null,
  description: '',
};

/** The pocket the draft names, or null when none is chosen or it has gone. */
export function pocketFor(
  draft: SpendDraft,
  pockets: readonly Pocket[]
): Pocket | null {
  if (draft.templateId === null) return null;
  return pockets.find((pocket) => pocket.templateId === draft.templateId) ?? null;
}

/**
 * Whether the form is complete enough to submit.
 *
 * An amount and a pocket. Not whether the pocket can afford it — see above.
 */
export function canLog(draft: SpendDraft, pockets: readonly Pocket[]): boolean {
  return draft.amount.isPositive && pocketFor(draft, pockets) !== null;
}

/**
 * §7.5's filled helper: "Savings has R2 000,00 available".
 *
 * What is *left*, not what was allocated — the student is deciding whether
 * this spend fits, and the allocation stopped being the answer to that the
 * first time they spent from it.
 *
 * An overspent pocket says so instead of reporting a negative "available",
 * which would be the one place in the app a money figure carried a sign
 * (§1 rule 3).
 */
export function limitHelperFor(pocket: Pocket | null): string | undefined {
  if (pocket === null) return 'Choose the pocket this comes out of.';

  const { remaining, over, overspend, unfunded } = calculatePocket(pocket);
  if (unfunded) return `${pocket.name} has nothing in it yet.`;
  if (over) return `${pocket.name} is already over by ${overspend.format()}.`;
  return `${pocket.name} has ${remaining.format()} available.`;
}

/**
 * §7.5's error: "R400,00 more than Savings holds".
 *
 * Returned only when the spend would take the pocket past what it holds, and
 * it is a message rather than a refusal — a non-essential pocket is the
 * student's to overspend, and §7.5's error state is about naming the shortfall,
 * not about blocking. The submit stays live; `authoriseSpend` decides what
 * happens next.
 *
 * Undefined for a pocket that is already over, because there the shortfall is
 * the whole amount and `limitHelperFor` has already said the pocket is in the
 * red. Repeating it under a figure the student is still typing would be two
 * sentences about one problem.
 */
export function shortfallFor(
  draft: SpendDraft,
  pockets: readonly Pocket[]
): string | undefined {
  const pocket = pocketFor(draft, pockets);
  if (pocket === null || !draft.amount.isPositive) return undefined;

  const { remaining, over } = calculatePocket(pocket);
  if (over) return undefined;

  const shortfall = draft.amount.subtract(remaining);
  if (!shortfall.isPositive) return undefined;
  return `${shortfall.format()} more than ${pocket.name} holds`;
}

/**
 * The description as the ledger should store it.
 *
 * Empty becomes null rather than an empty string: `transaction_record`
 * distinguishes "no description" from one, and a row holding `''` would draw
 * an empty line where the fallback should be.
 */
export function descriptionFor(draft: SpendDraft): string | null {
  const trimmed = draft.description.trim();
  return trimmed.length === 0 ? null : trimmed;
}

/**
 * The reason written against an override spend.
 *
 * `recordSpend` refuses an override with no reason, and the reason is this
 * sentence rather than something the student types: the override's second step
 * is nominating where the money comes from, and that nomination *is* the
 * reason. Asking them to also write it out would be asking twice, and the
 * answer that comes back in the monthly review would be less exact than this
 * one — which names the pocket and the amount that actually moved.
 */
export function overrideReasonFor(from: Pocket, amount: Money): string {
  return `Moved ${amount.format()} from ${from.name}`;
}
