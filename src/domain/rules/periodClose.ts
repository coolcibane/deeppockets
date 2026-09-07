import { Money } from '../money';
import { RolloverAction, RolloverPolicy } from '../models/enums';
import { Pocket, SavingsGoal } from '../models/pocket';
import { remainingIn } from './pocketCalculations';

/**
 * A student's decision at the period-close review, where they made one.
 *
 * Absent means "apply the pocket's own default". Present with a different
 * policy means the rollover row records `was_user_override = 1`.
 */
export class PocketCloseDecision {
  readonly templateId: string;

  /**
   * The policy the student chose for this period only. The template's own
   * default is untouched.
   */
  readonly policy: RolloverPolicy;

  /** Which goal a sweep should go to. Falls back to the default-sweep goal. */
  readonly nominatedGoalId: string | null;

  constructor(props: {
    templateId: string;
    policy: RolloverPolicy;
    nominatedGoalId?: string | null;
  }) {
    this.templateId = props.templateId;
    this.policy = props.policy;
    this.nominatedGoalId = props.nominatedGoalId ?? null;
  }
}

/** One `pocket_rollover` row, ready to write. */
export class RolloverEntry {
  readonly fromPocketId: string;

  /**
   * The next period's pocket the surplus lands in, for a carry-over. Filled in
   * by the caller once the next period's rows have ids.
   */
  readonly toTemplateId: string | null;

  /** Set when the action was a sweep. */
  readonly goalId: string | null;

  readonly surplus: Money;
  readonly action: RolloverAction;

  /** True when the student changed the policy at the review prompt. */
  readonly wasUserOverride: boolean;

  constructor(props: {
    fromPocketId: string;
    toTemplateId?: string | null;
    goalId?: string | null;
    surplus: Money;
    action: RolloverAction;
    wasUserOverride: boolean;
  }) {
    this.fromPocketId = props.fromPocketId;
    this.toTemplateId = props.toTemplateId ?? null;
    this.goalId = props.goalId ?? null;
    this.surplus = props.surplus;
    this.action = props.action;
    this.wasUserOverride = props.wasUserOverride;
  }

  toString(): string {
    return (
      `RolloverEntry(${this.fromPocketId}, ${this.action}, ${this.surplus}, ` +
      `override: ${this.wasUserOverride})`
    );
  }
}

/** A `budget_pocket` row for the period about to open. */
export class NextPeriodPocket {
  readonly templateId: string;
  readonly name: string;
  readonly colourIndex: number;
  readonly displayOrder: number;
  readonly isEssential: boolean;
  readonly rolloverPolicy: RolloverPolicy;

  /**
   * What the close carried in. Allocation starts at zero — the student divides
   * the new allowance themselves.
   */
  readonly carriedIn: Money;

  constructor(props: {
    templateId: string;
    name: string;
    colourIndex: number;
    displayOrder: number;
    isEssential: boolean;
    rolloverPolicy: RolloverPolicy;
    carriedIn: Money;
  }) {
    this.templateId = props.templateId;
    this.name = props.name;
    this.colourIndex = props.colourIndex;
    this.displayOrder = props.displayOrder;
    this.isEssential = props.isEssential;
    this.rolloverPolicy = props.rolloverPolicy;
    this.carriedIn = props.carriedIn;
  }
}

/** Money to add to a savings goal. */
export class GoalCredit {
  readonly goalId: string;
  readonly amount: Money;

  constructor(props: { goalId: string; amount: Money }) {
    this.goalId = props.goalId;
    this.amount = props.amount;
  }
}

/**
 * Everything a period close produces, as data. Nothing here has touched the
 * database yet, which is what makes the whole thing testable.
 */
export class PeriodCloseResult {
  readonly rollovers: readonly RolloverEntry[];
  readonly nextPeriodPockets: readonly NextPeriodPocket[];
  readonly goalCredits: readonly GoalCredit[];

  /**
   * True when the allowance was already closed and nothing was produced.
   * Running a close twice has to change nothing.
   */
  readonly wasAlreadyClosed: boolean;

  constructor(props: {
    rollovers: readonly RolloverEntry[];
    nextPeriodPockets: readonly NextPeriodPocket[];
    goalCredits: readonly GoalCredit[];
    wasAlreadyClosed?: boolean;
  }) {
    this.rollovers = props.rollovers;
    this.nextPeriodPockets = props.nextPeriodPockets;
    this.goalCredits = props.goalCredits;
    this.wasAlreadyClosed = props.wasAlreadyClosed ?? false;
  }

  static readonly noOp = new PeriodCloseResult({
    rollovers: [],
    nextPeriodPockets: [],
    goalCredits: [],
    wasAlreadyClosed: true,
  });

  get totalCarriedForward(): Money {
    return Money.sum(this.nextPeriodPockets.map((p) => p.carriedIn));
  }

  get totalSwept(): Money {
    return Money.sum(this.goalCredits.map((c) => c.amount));
  }
}

/**
 * Closes a period.
 *
 * For each pocket: work out the surplus, apply the policy (the student's
 * decision for this period if they made one, otherwise the template's
 * default), record what happened, and carry what should carry into the next
 * period's rows.
 *
 * `isAlreadyClosed` is the idempotency guard. `allowance.is_closed` is set in
 * the same database transaction that writes these rows, so a second run sees
 * the flag and produces `PeriodCloseResult.noOp`.
 *
 * `activeTemplates` is what the next period is built from. A template with no
 * pocket this period still gets a row next period; a pocket whose template has
 * since been archived still gets a rollover row, so the history stays whole,
 * but nothing is carried into a pocket that no longer exists.
 */
export function closePeriod({
  pockets,
  activeTemplates,
  goals,
  decisions = [],
  isAlreadyClosed = false,
}: {
  pockets: readonly Pocket[];
  activeTemplates: readonly Pocket[];
  goals: readonly SavingsGoal[];
  decisions?: readonly PocketCloseDecision[];
  isAlreadyClosed?: boolean;
}): PeriodCloseResult {
  if (isAlreadyClosed) return PeriodCloseResult.noOp;

  const decisionByTemplate = new Map(
    decisions.map((decision) => [decision.templateId, decision])
  );

  const defaultGoal = goals.find((g) => g.isDefaultSweep) ?? null;

  const rollovers: RolloverEntry[] = [];
  const carryByTemplate = new Map<string, Money>();
  const creditByGoal = new Map<string, Money>();

  for (const pocket of pockets) {
    const surplus = Money.max(Money.zero, remainingIn(pocket));
    const decision = decisionByTemplate.get(pocket.templateId);

    const policy = decision?.policy ?? pocket.rolloverPolicy;
    const wasUserOverride =
      decision !== undefined && decision.policy !== pocket.rolloverPolicy;

    let action: RolloverAction;
    switch (policy) {
      case RolloverPolicy.carryOver:
        action = RolloverAction.carryOver;
        break;
      case RolloverPolicy.sweepToSavings:
        action = RolloverAction.sweepToSavings;
        break;
      case RolloverPolicy.reset:
        action = RolloverAction.reset;
        break;
    }
    let goalId: string | null = null;

    if (policy === RolloverPolicy.sweepToSavings) {
      // Nominated goal, else the default-flagged one, else there is nowhere for
      // the money to go and a sweep becomes a carry-over rather than a loss.
      const nominated = decision?.nominatedGoalId ?? null;
      const target =
        nominated !== null
          ? (goals.find((g) => g.goalId === nominated) ?? null)
          : defaultGoal;
      if (target === null) {
        action = RolloverAction.carryOver;
      } else {
        goalId = target.goalId;
      }
    }

    switch (action) {
      case RolloverAction.carryOver:
        if (surplus.isPositive) {
          carryByTemplate.set(
            pocket.templateId,
            (carryByTemplate.get(pocket.templateId) ?? Money.zero).add(surplus)
          );
        }
        break;
      case RolloverAction.sweepToSavings:
        if (surplus.isPositive && goalId !== null) {
          creditByGoal.set(
            goalId,
            (creditByGoal.get(goalId) ?? Money.zero).add(surplus)
          );
        }
        break;
      case RolloverAction.reset:
        break;
    }

    // A row is written for every pocket, including one with nothing left.
    // "Where did my leftover grocery money go" is only answerable if the answer
    // was recorded even when the answer is "there was none".
    rollovers.push(
      new RolloverEntry({
        fromPocketId: pocket.pocketId ?? pocket.templateId,
        toTemplateId:
          action === RolloverAction.carryOver && surplus.isPositive
            ? pocket.templateId
            : null,
        goalId,
        surplus,
        action,
        wasUserOverride,
      })
    );
  }

  const nextPeriodPockets = byDisplayOrder(activeTemplates).map(
    (template) =>
      new NextPeriodPocket({
        templateId: template.templateId,
        name: template.name,
        colourIndex: template.colourIndex,
        displayOrder: template.displayOrder,
        isEssential: template.isEssential,
        rolloverPolicy: template.rolloverPolicy,
        carriedIn: carryByTemplate.get(template.templateId) ?? Money.zero,
      })
  );

  const goalCredits = [...creditByGoal.entries()].map(
    ([goalId, amount]) => new GoalCredit({ goalId, amount })
  );

  return new PeriodCloseResult({
    rollovers,
    nextPeriodPockets,
    goalCredits,
  });
}

function byDisplayOrder(pockets: readonly Pocket[]): Pocket[] {
  return [...pockets].sort((a, b) => a.displayOrder - b.displayOrder);
}
