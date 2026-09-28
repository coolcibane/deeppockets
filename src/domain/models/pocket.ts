import { Money } from '../money';
import { EntryMethod, RolloverPolicy } from './enums';
import { DEFAULT_POCKET_ICON_KEY, PocketTemplate } from './pocketTemplate';

/**
 * A pocket as the rules see it: the student's configuration for it joined to
 * this period's numbers.
 *
 * Plain TypeScript. It knows nothing about Drizzle, and nothing about
 * components — which is what lets every rule be tested without a database or a
 * render tree.
 *
 * Fields are readonly and mutation goes through `copyWith`, matching the Dart
 * original. A rule that could mutate its input is a rule you cannot reason
 * about from its signature.
 */
export interface PocketProps {
  /** `budget_pocket.pocket_id`. Null for a pocket being planned rather than
   * one that has been written. */
  readonly pocketId?: string | null;

  /** `user_pocket_template.template_id`. Stable across periods, which is what
   * makes a carry-over land in the right place next month. */
  readonly templateId: string;

  readonly name: string;

  /** Protected by FR5's lock: while an essential pocket is under a tenth, the
   * non-essential ones are locked. User-settable per template, including on
   * pockets the student invented — there is no fixed list of essentials. */
  readonly isEssential: boolean;

  /** Index into the ten-hue category ramp. */
  readonly colourIndex: number;

  /**
   * The pocket's glyph, as a key from the frozen identity contract
   * (docs/DESIGN_SYSTEM.md §7.14) — `shopping-basket`, `bus`, `piggy-bank`.
   *
   * A key rather than the contract's index, so a renumbering cannot repoint a
   * student's pockets at different glyphs. Typed as a string because the
   * contract itself is a design-system token and the rules must not depend on
   * the theme; the theme narrows it when it draws one.
   */
  readonly iconKey?: string;

  readonly displayOrder: number;

  readonly rolloverPolicy?: RolloverPolicy;

  /** What the student assigned to this pocket this period. */
  readonly allocated?: Money;

  /** What last period's close carried in. */
  readonly carriedIn?: Money;

  /** Derived from the ledger. Stored on `budget_pocket` for read performance
   * only, and recomputed inside the same database transaction as every ledger
   * write. */
  readonly spent?: Money;
}

export class Pocket {
  readonly pocketId: string | null;
  readonly templateId: string;
  readonly name: string;
  readonly isEssential: boolean;
  readonly colourIndex: number;
  readonly iconKey: string;
  readonly displayOrder: number;
  readonly rolloverPolicy: RolloverPolicy;
  readonly allocated: Money;
  readonly carriedIn: Money;
  readonly spent: Money;

  constructor(props: PocketProps) {
    this.pocketId = props.pocketId ?? null;
    this.templateId = props.templateId;
    this.name = props.name;
    this.isEssential = props.isEssential;
    this.colourIndex = props.colourIndex;
    this.iconKey = props.iconKey ?? DEFAULT_POCKET_ICON_KEY;
    this.displayOrder = props.displayOrder;
    this.rolloverPolicy = props.rolloverPolicy ?? RolloverPolicy.carryOver;
    this.allocated = props.allocated ?? Money.zero;
    this.carriedIn = props.carriedIn ?? Money.zero;
    this.spent = props.spent ?? Money.zero;
  }

  copyWith(changes: Partial<PocketProps>): Pocket {
    return new Pocket({
      pocketId: changes.pocketId ?? this.pocketId,
      templateId: changes.templateId ?? this.templateId,
      name: changes.name ?? this.name,
      isEssential: changes.isEssential ?? this.isEssential,
      colourIndex: changes.colourIndex ?? this.colourIndex,
      iconKey: changes.iconKey ?? this.iconKey,
      displayOrder: changes.displayOrder ?? this.displayOrder,
      rolloverPolicy: changes.rolloverPolicy ?? this.rolloverPolicy,
      allocated: changes.allocated ?? this.allocated,
      carriedIn: changes.carriedIn ?? this.carriedIn,
      spent: changes.spent ?? this.spent,
    });
  }

  /**
   * The identity half of this pocket, without its figures.
   *
   * What a row's disc and a picker actually draw. Having it here means a screen
   * that needs both never takes the name from one object and the hue from
   * another.
   */
  get template(): PocketTemplate {
    return new PocketTemplate({
      templateId: this.templateId,
      name: this.name,
      iconKey: this.iconKey,
      colourIndex: this.colourIndex,
    });
  }

  toString(): string {
    return (
      `Pocket(${this.name}, allocated: ${this.allocated}, ` +
      `carriedIn: ${this.carriedIn}, spent: ${this.spent})`
    );
  }
}

/** A savings goal, and the destination of a `SWEEP_TO_SAVINGS` rollover. */
export class SavingsGoal {
  readonly goalId: string;
  readonly name: string;
  readonly target: Money;
  readonly saved: Money;

  /** Where a sweep goes when the student nominated no goal. At most one goal
   * should carry this; if several do, the first in the list wins and the
   * result is still deterministic. */
  readonly isDefaultSweep: boolean;

  /**
   * A holding pot the app made on the student's behalf rather than a goal
   * they set — see `closePeriod`, which nominates one when a retired pocket
   * still holds money and there is nowhere to sweep it.
   *
   * Do not render progress or completion state for a system goal: no progress
   * bar, no percentage, no "goal reached". `target` is the amount that was
   * swept in, because `savings_goal.target_amount` is `CHECK (> 0)` and that
   * is the only figure available when the row is written — so `saved` equals
   * `target` from the start. Treating that as completion would congratulate a
   * student for money they never chose to save. Show `saved` on its own.
   */
  readonly isSystem: boolean;

  constructor(props: {
    goalId: string;
    name: string;
    target: Money;
    saved?: Money;
    isDefaultSweep?: boolean;
    isSystem?: boolean;
  }) {
    this.goalId = props.goalId;
    this.name = props.name;
    this.target = props.target;
    this.saved = props.saved ?? Money.zero;
    this.isDefaultSweep = props.isDefaultSweep ?? false;
    this.isSystem = props.isSystem ?? false;
  }

  copyWith(changes: { saved?: Money }): SavingsGoal {
    return new SavingsGoal({
      goalId: this.goalId,
      name: this.name,
      target: this.target,
      saved: changes.saved ?? this.saved,
      isDefaultSweep: this.isDefaultSweep,
      isSystem: this.isSystem,
    });
  }
}

/** A ledger line, in the shape the rules need it. */
export class SpendEntry {
  readonly transactionId: string;
  readonly pocketId: string;
  readonly amount: Money;
  readonly description: string | null;
  readonly occurredAt: Date;
  readonly entryMethod: EntryMethod;

  /** Set when the student used the two-step override to spend from a locked
   * essential pocket. Surfaced back to them in the monthly review. */
  readonly wasOverride: boolean;

  /** Soft delete. A voided line stays in the ledger so that the recomputation
   * of `spent_amount` stays auditable. */
  readonly voidedAt: Date | null;

  constructor(props: {
    transactionId: string;
    pocketId: string;
    amount: Money;
    occurredAt: Date;
    description?: string | null;
    entryMethod?: EntryMethod;
    wasOverride?: boolean;
    voidedAt?: Date | null;
  }) {
    this.transactionId = props.transactionId;
    this.pocketId = props.pocketId;
    this.amount = props.amount;
    this.occurredAt = props.occurredAt;
    this.description = props.description ?? null;
    this.entryMethod = props.entryMethod ?? EntryMethod.manual;
    this.wasOverride = props.wasOverride ?? false;
    this.voidedAt = props.voidedAt ?? null;
  }

  get isVoided(): boolean {
    return this.voidedAt !== null;
  }
}