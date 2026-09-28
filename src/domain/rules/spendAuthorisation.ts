import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { PocketHealth } from '../models/pocketHealth';
import { calculatePocket, essentialsAtRisk, isLockedIn, remainingIn } from './pocketCalculations';

/**
 * A pocket with money to spare, offered as a source when a spend is more than
 * its pocket holds. "Money has to come from somewhere."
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
 * Which answer came back. Dart sealed this class hierarchy; the TypeScript
 * equivalent is a discriminated union, so a `switch` on `kind` is checked for
 * exhaustiveness and a screen cannot forget the override branch and silently
 * let a locked pocket through.
 */
export const SpendAuthorisationKind = {
  permitted: 'permitted',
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
 * The two overrides (FR3, FR5), decided 2026-09-28.
 *
 * - **consent** — a non-essential pocket locked because an essential one is
 *   under a tenth (`isLockedIn`), and this spend fits in the pocket's own
 *   money. Nothing moves: the student sees the trade-off, naming the pocket at
 *   risk, and says yes to it. Logged as an override.
 * - **transfer** — the spend is more than the pocket holds, whichever pocket
 *   it is, essential or not. Money has to come from somewhere, so the
 *   shortfall moves in from a pocket with room before the spend lands.
 *   Logged as an override. A locked pocket going over is this kind: the
 *   transfer is the bigger step, and its trade-off names the pocket at risk
 *   too.
 */
export const OverrideKind = {
  consent: 'consent',
  transfer: 'transfer',
} as const;
export type OverrideKind = (typeof OverrideKind)[keyof typeof OverrideKind];

/** An essential pocket under a tenth, as the trade-off names it. */
export interface AtRiskPocket {
  readonly templateId: string;
  readonly name: string;
  readonly remaining: Money;
}

/**
 * Refused until the student goes through the two-step override of `kind`.
 *
 * Step one is this refusal and its trade-off; step two is nominating where the
 * money comes from (transfer) or saying yes to it (consent).
 */
export class RequiresOverride {
  readonly kind = SpendAuthorisationKind.requiresOverride;
  readonly overrideKind: OverrideKind;
  readonly pocketName: string;
  /**
   * How much of the spend the pocket cannot cover — what a transfer moves.
   * Zero for a consent override, where the pocket has the money.
   */
  readonly shortfall: Money;
  /** The pocket's remaining balance at the moment of the refusal. */
  readonly remaining: Money;
  /** Essential pockets under a tenth. Empty unless something is at risk. */
  readonly atRisk: readonly AtRiskPocket[];
  /** Where a transfer could come from, richest first. Empty for consent. */
  readonly sources: readonly SurplusPocket[];

  constructor(props: {
    overrideKind: OverrideKind;
    pocketName: string;
    shortfall: Money;
    remaining: Money;
    atRisk: readonly AtRiskPocket[];
    sources: readonly SurplusPocket[];
  }) {
    this.overrideKind = props.overrideKind;
    this.pocketName = props.pocketName;
    this.shortfall = props.shortfall;
    this.remaining = props.remaining;
    this.atRisk = props.atRisk;
    this.sources = props.sources;
  }

  readonly wasOverride = false;

  get isPermitted(): boolean {
    return false;
  }

  /**
   * True when a transfer has nowhere to come from. The student is told this
   * rather than being shown an empty picker. Never true for consent, which
   * moves nothing.
   */
  get hasNoSources(): boolean {
    return this.overrideKind === OverrideKind.transfer && this.sources.length === 0;
  }
}

/** The answer to "may this spend go ahead?". */
export type SpendAuthorisation = SpendPermitted | RequiresOverride;

/**
 * Decides whether a spend may be written.
 *
 * In order: a spend past what the pocket holds takes the transfer override,
 * whichever pocket it is (FR3); a spend from a pocket FR5 has locked takes the
 * consent override; anything else is permitted. `overrideConfirmed` is set
 * only after the student has completed both steps of the override. Passing it
 * on the first call defeats the whole rule.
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
  if (overrideConfirmed) return new SpendPermitted({ wasOverride: true });

  const { remaining } = calculatePocket(pocket);
  const available = remaining.isPositive ? remaining : Money.zero;
  const shortfall = amount.subtract(available);
  const atRisk: AtRiskPocket[] = essentialsAtRisk(allPockets)
    .filter((entry) => entry.templateId !== pocket.templateId)
    .map((entry) => ({
      templateId: entry.templateId,
      name: entry.name,
      remaining: remainingIn(entry),
    }));

  if (shortfall.isPositive) {
    return new RequiresOverride({
      overrideKind: OverrideKind.transfer,
      pocketName: pocket.name,
      shortfall,
      remaining,
      atRisk,
      sources: surplusPocketsFrom(allPockets, { excludingTemplateId: pocket.templateId }),
    });
  }

  if (isLockedIn(pocket, allPockets)) {
    return new RequiresOverride({
      overrideKind: OverrideKind.consent,
      pocketName: pocket.name,
      shortfall: Money.zero,
      remaining,
      atRisk,
      sources: [],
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
