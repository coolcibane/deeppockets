import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { PocketHealth } from '../models/pocketHealth';
import { calculatePocket } from './pocketCalculations';

/**
 * A pocket with money to spare, offered as a source when the student overrides
 * a locked one. "Money has to come from somewhere."
 */
export class SurplusPocket {
  readonly templateId: string;
  readonly pocketId: string | null;
  readonly name: string;
  readonly colourIndex: number;

  /** What is available to move out of it. */
  readonly surplus: Money;

  constructor(props: {
    templateId: string;
    pocketId?: string | null;
    name: string;
    colourIndex: number;
    surplus: Money;
  }) {
    this.templateId = props.templateId;
    this.pocketId = props.pocketId ?? null;
    this.name = props.name;
    this.colourIndex = props.colourIndex;
    this.surplus = props.surplus;
  }
}

/**
 * Which of the three answers came back. Dart sealed this class hierarchy; the
 * TypeScript equivalent is a discriminated union, so a `switch` on `kind` is
 * checked for exhaustiveness and a screen cannot forget the override branch and
 * silently let a locked pocket through.
 */
export const SpendAuthorisationKind = {
  permitted: 'permitted',
  permittedWithWarning: 'permittedWithWarning',
  requiresOverride: 'requiresOverride',
} as const;
export type SpendAuthorisationKind =
  (typeof SpendAuthorisationKind)[keyof typeof SpendAuthorisationKind];

/** Go ahead. Nothing to say to the student. */
export class SpendPermitted {
  readonly kind = SpendAuthorisationKind.permitted;

  /** Whether the ledger row this produces carries `was_override = 1`. */
  readonly wasOverride: boolean;

  constructor(props: { wasOverride?: boolean } = {}) {
    this.wasOverride = props.wasOverride ?? false;
  }

  /** Whether the write may proceed at all. */
  get isPermitted(): boolean {
    return true;
  }
}

/**
 * Go ahead, but the pocket ends up in the red.
 *
 * A non-essential pocket warns and does not block: the student is an adult and
 * takeaway money is theirs to overspend. The warning still has to be shown.
 */
export class SpendPermittedWithWarning {
  readonly kind = SpendAuthorisationKind.permittedWithWarning;
  readonly pocketName: string;

  /** How far past the limit this spend takes the pocket. */
  readonly overspend: Money;

  constructor(props: { pocketName: string; overspend: Money }) {
    this.pocketName = props.pocketName;
    this.overspend = props.overspend;
  }

  readonly wasOverride = false;

  get isPermitted(): boolean {
    return true;
  }
}

/**
 * Refused until the student goes through the two-step override.
 *
 * The isolation rule: an essential pocket at its limit does not quietly
 * borrow. Step one is this refusal; step two is nominating a pocket the money
 * comes out of.
 */
export class RequiresOverride {
  readonly kind = SpendAuthorisationKind.requiresOverride;
  readonly pocketName: string;

  /**
   * How much of the spend the pocket cannot cover. Zero when the pocket is
   * locked but still has enough for this particular purchase — the lock is
   * about the state of the pocket, not only about this line.
   */
  readonly shortfall: Money;

  /** The pocket's remaining balance at the moment of the refusal. */
  readonly remaining: Money;

  /** Where the money could come from, richest first. */
  readonly sources: readonly SurplusPocket[];

  constructor(props: {
    pocketName: string;
    shortfall: Money;
    remaining: Money;
    sources: readonly SurplusPocket[];
  }) {
    this.pocketName = props.pocketName;
    this.shortfall = props.shortfall;
    this.remaining = props.remaining;
    this.sources = props.sources;
  }

  readonly wasOverride = false;

  get isPermitted(): boolean {
    return false;
  }

  /**
   * True when there is nowhere to take the money from. The student is told
   * this rather than being shown an empty picker.
   */
  get hasNoSources(): boolean {
    return this.sources.length === 0;
  }
}

/** The answer to "may this spend go ahead?". */
export type SpendAuthorisation =
  | SpendPermitted
  | SpendPermittedWithWarning
  | RequiresOverride;

/**
 * Decides whether a spend may be written.
 *
 * `overrideConfirmed` is set only after the student has completed both steps
 * of the override. Passing it on the first call defeats the whole rule.
 */
export function authoriseSpend({
  pocket,
  amount,
  allPockets,
  overrideConfirmed = false,
}: {
  pocket: Pocket;
  amount: Money;
  allPockets: readonly Pocket[];
  overrideConfirmed?: boolean;
}): SpendAuthorisation {
  const calculation = calculatePocket(pocket);

  if (calculation.isLocked) {
    if (overrideConfirmed) {
      return new SpendPermitted({ wasOverride: true });
    }
    const shortfall = amount.subtract(calculation.remaining);
    return new RequiresOverride({
      pocketName: pocket.name,
      shortfall: shortfall.isNegative ? Money.zero : shortfall,
      remaining: calculation.remaining,
      sources: surplusPocketsFrom(allPockets, {
        excludingTemplateId: pocket.templateId,
      }),
    });
  }

  const after = calculation.remaining.subtract(amount);
  if (after.isNegative) {
    return new SpendPermittedWithWarning({
      pocketName: pocket.name,
      overspend: after.negate(),
    });
  }

  return new SpendPermitted();
}

/**
 * The pockets that could fund an override, richest first.
 *
 * Only healthy pockets are offered. Taking money out of one that is itself
 * close to the line just moves the problem.
 */
export function surplusPocketsFrom(
  pockets: readonly Pocket[],
  { excludingTemplateId }: { excludingTemplateId: string }
): SurplusPocket[] {
  const candidates: SurplusPocket[] = [];
  for (const pocket of pockets) {
    if (pocket.templateId === excludingTemplateId) continue;
    const calculation = calculatePocket(pocket);
    if (calculation.health !== PocketHealth.healthy) continue;
    if (!calculation.remaining.isPositive) continue;
    candidates.push(
      new SurplusPocket({
        templateId: pocket.templateId,
        pocketId: pocket.pocketId,
        name: pocket.name,
        colourIndex: pocket.colourIndex,
        surplus: calculation.remaining,
      })
    );
  }
  candidates.sort((a, b) => b.surplus.compareTo(a.surplus));
  return candidates;
}

/**
 * The transfer the second step of an override performs: money moves out of
 * `from` and into `to` as an allocation change, before the spend is written.
 *
 * Returns the two pockets with their new allocations. Allocation moves, not
 * spend — the ledger stays a record of what was bought, and the budget stays a
 * record of what was planned.
 */
export function applyOverrideTransfer({
  from,
  to,
  amount,
}: {
  from: Pocket;
  to: Pocket;
  amount: Money;
}): { from: Pocket; to: Pocket } {
  if (!amount.isPositive) {
    throw new RangeError('an override must move money');
  }
  return {
    from: from.copyWith({ allocated: from.allocated.subtract(amount) }),
    to: to.copyWith({ allocated: to.allocated.add(amount) }),
  };
}
