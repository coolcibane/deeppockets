/**
 * The two steps an override puts between a refused spend and the ledger.
 *
 * Two shapes (see `OverrideKind`). A **transfer** — the spend is more than
 * the pocket holds — is the cost, then nominating the pocket the shortfall
 * comes out of. A **consent** override — a non-essential pocket FR5 has
 * locked, with the money for this spend — is the cost, naming the essential
 * pocket at risk, then a confirmation; nothing moves.
 *
 * `spendAuthorisation.ts` already decides *that* an override is needed and
 * what could fund it — `authoriseSpend`, `surplusPocketsFrom`,
 * `applyOverrideTransfer` — and is tested. This is the part that was missing:
 * which step the student is on, what the step is allowed to do, and the
 * sentence the first step owes the second.
 *
 * # Why the steps are data and not two screens
 *
 * "Two deliberate steps" is a rule about consent, and a rule about consent
 * that lives in a navigation stack can be walked around — a deep link, a
 * restored modal, a back gesture that lands on step two. Holding the step in
 * one value, with `confirmedAt` set only by completing step one, means the
 * second step cannot be reached without the first having happened, whatever
 * the router does.
 *
 * `overrideConfirmed` is passed to `authoriseSpend` exactly once, at the end,
 * and this module is what earns it. Passing it on the first call defeats the
 * whole rule — which is what that function's own doc says.
 *
 * # What the first step owes
 *
 * FR5: the gate "states what the spend costs the rest of the month before the
 * second one". That is not the pocket's balance, which the student has already
 * been shown, and not the shortfall, which is about this purchase. It is what
 * the rest of the month looks like *after* the spend, and `calculateVelocity`
 * is what knows: the per-day figure the remaining days now have to live on.
 *
 * Nothing here imports React or React Native.
 */

import { AllowancePeriod } from '../../domain/dates';
import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { calculateVelocity } from '../../domain/rules/velocity';
import {
  OverrideKind,
  type SurplusPocket,
} from '../../domain/rules/spendAuthorisation';

/** Which step the student is on. */
export const OverrideStep = {
  /** The refusal, and what the spend costs the rest of the month. */
  cost: 'cost',
  /** Transfer: nominating the pocket the shortfall comes out of. */
  source: 'source',
  /** Consent: saying yes to the trade-off. */
  confirm: 'confirm',
} as const;
export type OverrideStep = (typeof OverrideStep)[keyof typeof OverrideStep];

/** Where the student has got to. */
export interface OverrideProgress {
  readonly step: OverrideStep;
  /** The pocket nominated on step two, if one has been. */
  readonly sourceTemplateId: string | null;
  /**
   * Set when step one was completed, and the only way to step two.
   *
   * A timestamp rather than a flag, so that a gate restored from somewhere
   * else cannot arrive already true — there is nothing to serialise it from,
   * and `beginAt` is the only thing that sets it.
   */
  readonly acknowledgedAt: Date | null;
}

/** A gate that has just opened: step one, nothing acknowledged. */
export const UNSTARTED: OverrideProgress = {
  step: OverrideStep.cost,
  sourceTemplateId: null,
  acknowledgedAt: null,
};

/**
 * Completing step one, onto the step `kind` has second.
 *
 * The only thing that moves the gate forward, and it records *when*. A student
 * who backs out and comes in again starts at step one with a fresh gate: the
 * acknowledgement is of this spend, at this moment, against this pocket, and
 * nothing about it should survive leaving.
 */
export function acknowledgeCost(
  progress: OverrideProgress,
  kind: OverrideKind,
  now: Date = new Date()
): OverrideProgress {
  return {
    ...progress,
    step: kind === OverrideKind.transfer ? OverrideStep.source : OverrideStep.confirm,
    acknowledgedAt: now,
  };
}

/** Nominating a source on step two. */
export function chooseSource(
  progress: OverrideProgress,
  templateId: string
): OverrideProgress {
  if (progress.acknowledgedAt === null || progress.step !== OverrideStep.source) {
    throw new Error('a source cannot be chosen before the cost has been seen');
  }
  return { ...progress, sourceTemplateId: templateId };
}

/** Back to step one, keeping nothing. */
export function backToCost(): OverrideProgress {
  return UNSTARTED;
}

/**
 * Whether the override may now be written.
 *
 * Both steps, in order. For a transfer, also a source that can cover the
 * shortfall (`transferAmount`). This is the single question the screen's
 * confirm is gated on, and the only place `overrideConfirmed` is earned.
 */
export function canOverride(
  progress: OverrideProgress,
  {
    kind,
    sources,
    transferAmount,
  }: { kind: OverrideKind; sources: readonly SurplusPocket[]; transferAmount: Money }
): boolean {
  if (progress.acknowledgedAt === null) return false;

  if (kind === OverrideKind.consent) return progress.step === OverrideStep.confirm;

  if (progress.step !== OverrideStep.source) return false;
  if (progress.sourceTemplateId === null) return false;
  if (!transferAmount.isPositive) return false;

  const source = sources.find(
    (candidate) => candidate.templateId === progress.sourceTemplateId
  );
  return source !== undefined && source.surplus.gte(transferAmount);
}

/** What the rest of the month looks like once this spend has happened. */
export interface MonthAfter {
  /** What every pocket together still holds, after the spend. */
  readonly remaining: Money;
  /** What that leaves for each day still to come. */
  readonly perDay: Money;
  /** How much less per day than before the spend. */
  readonly perDayLost: Money;
  readonly daysRemaining: number;
}

/**
 * FR5's sentence, as figures.
 *
 * The spend is applied to the pocket it is coming out of and the whole period
 * is re-measured with `calculateVelocity`, rather than the per-day figure
 * being divided by hand. The result is the same rule Home's hero and its
 * alerts use, so the gate cannot tell the student the month is worse — or
 * better — than the screen behind it will.
 *
 * The transfer is deliberately not applied. An override moves allocation
 * between pockets, which leaves the period's total untouched; what the month
 * loses is the spend, and saying otherwise would understate it.
 */
export function monthAfter({
  pocket,
  amount,
  allPockets,
  period,
  asOf = new Date(),
}: {
  pocket: Pocket;
  amount: Money;
  allPockets: readonly Pocket[];
  period: AllowancePeriod;
  asOf?: Date;
}): MonthAfter {
  const before = calculateVelocity({ pockets: allPockets, period, asOf });
  const after = calculateVelocity({
    pockets: allPockets.map((entry) =>
      entry.templateId === pocket.templateId
        ? entry.copyWith({ spent: entry.spent.add(amount) })
        : entry
    ),
    period,
    asOf,
  });

  return {
    remaining: after.allowanceRemaining,
    perDay: after.dailyBudget,
    perDayLost: before.dailyBudget.subtract(after.dailyBudget),
    daysRemaining: after.daysRemaining,
  };
}
