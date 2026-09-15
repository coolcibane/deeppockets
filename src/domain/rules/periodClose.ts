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

/**
 * One `pocket_rollover` row, ready to write.
 *
 * Only built for a pocket that had something to move. `pocket_rollover`
 * carries `CHECK (amount_cents > 0)`, so `surplus` here is always positive.
 */
export class RolloverEntry {
  /** A written `budget_pocket.pocket_id`, never a template id. */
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

/**
 * A savings goal the close needs created before its credits can be applied.
 *
 * Emitted only when a retired template ends the period holding money and the
 * student has no goal flagged `is_default_sweep` — there is then nowhere to
 * put the balance, and discarding it is not an option, so the close nominates
 * a destination and the caller writes it.
 *
 * `target` is the amount swept in. `savings_goal.target_amount` carries
 * `CHECK (target_amount > 0)`, so a holding pot still has to state a target,
 * and the only honest figure available is what went into it. That leaves
 * `saved` equal to `target` the moment the row is written, which is why the
 * goal is flagged `is_system`: consumers must not render progress or
 * completion state for it. See `SavingsGoal.isSystem`.
 */
export class NewSavingsGoal {
  readonly goalId: string;
  readonly name: string;
  readonly target: Money;

  /** Always true: this becomes the student's default sweep destination. */
  readonly isDefaultSweep = true;

  /**
   * Always true: the app made this goal, the student did not ask for it.
   * Consumers must not show progress or completion for it — no bar, no
   * percentage, no "goal reached".
   */
  readonly isSystem = true;

  constructor(props: { goalId: string; name: string; target: Money }) {
    this.goalId = props.goalId;
    this.name = props.name;
    this.target = props.target;
  }

  toString(): string {
    return `NewSavingsGoal(${this.name}, ${this.target}, system)`;
  }
}

/** The name given to a goal the close has to invent. */
export const CARRIED_OVER_GOAL_NAME = 'Carried over';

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
   * A goal that must be written before `goalCredits` can be applied, or null
   * when every credit lands on a goal that already exists.
   */
  readonly newGoal: NewSavingsGoal | null;

  /**
   * True when the allowance was already closed and nothing was produced.
   * Running a close twice has to change nothing.
   */
  readonly wasAlreadyClosed: boolean;

  constructor(props: {
    rollovers: readonly RolloverEntry[];
    nextPeriodPockets: readonly NextPeriodPocket[];
    goalCredits: readonly GoalCredit[];
    newGoal?: NewSavingsGoal | null;
    wasAlreadyClosed?: boolean;
  }) {
    this.rollovers = props.rollovers;
    this.nextPeriodPockets = props.nextPeriodPockets;
    this.goalCredits = props.goalCredits;
    this.newGoal = props.newGoal ?? null;
    this.wasAlreadyClosed = props.wasAlreadyClosed ?? false;
  }

  static readonly noOp = new PeriodCloseResult({
    rollovers: [],
    nextPeriodPockets: [],
    goalCredits: [],
    wasAlreadyClosed: true,
  });

  /** Everything the close found, across every pocket. */
  get totalSurplus(): Money {
    return Money.sum(this.rollovers.map((r) => r.surplus));
  }

  get totalCarriedForward(): Money {
    return Money.sum(this.nextPeriodPockets.map((p) => p.carriedIn));
  }

  get totalSwept(): Money {
    return Money.sum(this.goalCredits.map((c) => c.amount));
  }

  /**
   * Surplus that went neither into next period nor into a goal.
   *
   * This is only ever a `RESET` the student chose on a template they kept —
   * their own instruction not to carry the money. It must never be anything
   * else: a retired template is swept rather than reset precisely so that
   * nothing lands here by accident. Assert it is zero in any test where no
   * pocket is set to `RESET`.
   */
  get totalDiscarded(): Money {
    return this.totalSurplus
      .subtract(this.totalCarriedForward)
      .subtract(this.totalSwept);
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
 * `activeTemplates` is what the next period is built from, and is also what
 * says whether a template has been retired. A template with no pocket this
 * period still gets a row next period.
 *
 * A *retired* template holding money is the awkward case: there is no pocket
 * next period for it to carry into, so the surplus is swept to the student's
 * default savings goal instead. If they have no goal flagged
 * `is_default_sweep`, the close nominates one — `CARRIED_OVER_GOAL_NAME`,
 * returned as `result.newGoal` for the caller to write — and sweeps into that.
 * A retired template is never recorded as `RESET`: no path here may quietly
 * discard a student's balance, so when there is nowhere legitimate to put the
 * money the close raises rather than dropping it.
 *
 * A pocket that ended the period with nothing left produces no rollover row.
 * `pocket_rollover.amount_cents` is `CHECK (amount_cents > 0)` server-side, and
 * a row saying zero rand went nowhere is not a fact worth storing.
 *
 * Every pocket in `pockets` must already be written — a rollover row is a
 * foreign key onto `budget_pocket.pocket_id`, so a pocket with no id is a
 * caller error and throws rather than being papered over.
 */
export function closePeriod({
  pockets,
  activeTemplates,
  goals,
  decisions = [],
  isAlreadyClosed = false,
  fallbackGoalId,
}: {
  pockets: readonly Pocket[];
  activeTemplates: readonly Pocket[];
  goals: readonly SavingsGoal[];
  decisions?: readonly PocketCloseDecision[];
  isAlreadyClosed?: boolean;

  /**
   * The id to give the goal the close invents when a retired template holds
   * money and no default sweep goal exists. Generated by the caller, the same
   * way `recordReceipt` takes its transaction ids, so this stays a pure
   * function of its inputs.
   */
  fallbackGoalId?: string;
}): PeriodCloseResult {
  if (isAlreadyClosed) return PeriodCloseResult.noOp;

  const decisionByTemplate = new Map(
    decisions.map((decision) => [decision.templateId, decision])
  );

  const activeTemplateIds = new Set(activeTemplates.map((t) => t.templateId));
  const defaultGoal = goals.find((g) => g.isDefaultSweep) ?? null;

  const rollovers: RolloverEntry[] = [];
  const carryByTemplate = new Map<string, Money>();
  const creditByGoal = new Map<string, Money>();

  // Set the first time a retired template has to fall back to an invented
  // goal, so one close creates at most one.
  let inventedGoalId: string | null = null;

  /**
   * Where a forced sweep goes. The student's default goal if they have one,
   * otherwise the goal this close is nominating.
   */
  const sweepDestination = (templateId: string): string => {
    if (defaultGoal !== null) return defaultGoal.goalId;
    if (inventedGoalId === null) {
      if (fallbackGoalId === undefined) {
        throw new TypeError(
          `template ${templateId} was retired holding money, and there is ` +
            `no default savings goal to sweep it into: pass fallbackGoalId ` +
            `so the close can nominate one. Discarding it is not an option.`
        );
      }
      inventedGoalId = fallbackGoalId;
    }
    return inventedGoalId;
  };

  for (const pocket of pockets) {
    // A rollover row points at a real budget_pocket. Substituting the template
    // id here would write a foreign key that resolves to nothing.
    if (pocket.pocketId === null) {
      throw new TypeError(
        `cannot close a period containing an unwritten pocket (template ` +
          `${pocket.templateId}): it has no pocket_id to roll over from`
      );
    }

    const surplus = Money.max(Money.zero, remainingIn(pocket));

    // Nothing left, nothing to record. An overspent pocket lands here too:
    // remainingIn is clamped at zero, so a debt is never carried forward.
    if (!surplus.isPositive) continue;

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

    // A retired template has no pocket next period, so a carry-over has
    // nowhere to land and a reset would throw the balance away. Either way the
    // money goes to savings instead. A sweep that already found its goal is
    // left alone — it is going somewhere valid already.
    if (
      !activeTemplateIds.has(pocket.templateId) &&
      action !== RolloverAction.sweepToSavings
    ) {
      action = RolloverAction.sweepToSavings;
      goalId = sweepDestination(pocket.templateId);
    }

    // The surplus is positive by this point, so these need no further guard.
    switch (action) {
      case RolloverAction.carryOver:
        carryByTemplate.set(
          pocket.templateId,
          (carryByTemplate.get(pocket.templateId) ?? Money.zero).add(surplus)
        );
        break;
      case RolloverAction.sweepToSavings:
        if (goalId !== null) {
          creditByGoal.set(
            goalId,
            (creditByGoal.get(goalId) ?? Money.zero).add(surplus)
          );
        }
        break;
      case RolloverAction.reset:
        break;
    }

    // Where the money actually went. A carry-over names the template it lands
    // in, a sweep names the goal, a reset names neither — which is the shape
    // `pocket_rollover`'s destination constraint requires.
    rollovers.push(
      new RolloverEntry({
        fromPocketId: pocket.pocketId,
        toTemplateId:
          action === RolloverAction.carryOver ? pocket.templateId : null,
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

  // Its target is whatever was swept into it: the column is CHECK (> 0), so
  // even a holding pot has to name a figure, and this is the only one the
  // close actually knows.
  const newGoal =
    inventedGoalId === null
      ? null
      : new NewSavingsGoal({
          goalId: inventedGoalId,
          name: CARRIED_OVER_GOAL_NAME,
          target: creditByGoal.get(inventedGoalId) ?? Money.zero,
        });

  return new PeriodCloseResult({
    rollovers,
    nextPeriodPockets,
    goalCredits,
    newGoal,
  });
}

function byDisplayOrder(pockets: readonly Pocket[]): Pocket[] {
  return [...pockets].sort((a, b) => a.displayOrder - b.displayOrder);
}
