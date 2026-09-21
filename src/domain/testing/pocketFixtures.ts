import { Money, roundHalfAwayFromZero } from '../money';
import { RolloverPolicy } from '../models/enums';
import { Pocket, SavingsGoal } from '../models/pocket';
import { DEFAULT_POCKET_ICON_KEY } from '../models/pocketTemplate';

/**
 * Builders for test data.
 *
 * Every test that needs a pocket builds one here rather than writing the
 * constructor out, so a change to `Pocket` touches one file and so a test
 * reads as the thing it is checking rather than as a wall of fields.
 */
export class PocketBuilder {
  private _pocketId: string | null = null;
  private _templateId: string;
  private _name: string;
  private _isEssential = false;
  private _colourIndex = 0;
  private _iconKey = DEFAULT_POCKET_ICON_KEY;
  private _displayOrder = 0;
  private _policy: RolloverPolicy = RolloverPolicy.carryOver;
  private _allocated: Money = Money.zero;
  private _carriedIn: Money = Money.zero;
  private _spent: Money = Money.zero;

  private constructor(templateId: string, name: string) {
    this._templateId = templateId;
    this._name = name;
  }

  /** A pocket with nothing set. Give it numbers with the methods below. */
  static named(name: string, opts: { templateId?: string } = {}): PocketBuilder {
    return new PocketBuilder(
      opts.templateId ?? `tpl-${name.toLowerCase()}`,
      name
    );
  }

  id(value: string): this {
    this._pocketId = value;
    return this;
  }

  template(value: string): this {
    this._templateId = value;
    return this;
  }

  essential(value = true): this {
    this._isEssential = value;
    return this;
  }

  colour(index: number): this {
    this._colourIndex = index;
    return this;
  }

  /** A key from the identity contract (docs/DESIGN_SYSTEM.md §7.14). */
  icon(key: string): this {
    this._iconKey = key;
    return this;
  }

  order(value: number): this {
    this._displayOrder = value;
    return this;
  }

  policy(value: RolloverPolicy): this {
    this._policy = value;
    return this;
  }

  allocated(value: Money): this {
    this._allocated = value;
    return this;
  }

  carriedIn(value: Money): this {
    this._carriedIn = value;
    return this;
  }

  spent(value: Money): this {
    this._spent = value;
    return this;
  }

  /** Allocates whole rand — the unit the allocation steppers work in. */
  allocatedRands(rands: number): this {
    this._allocated = Money.rands(rands);
    return this;
  }

  spentRands(rands: number): this {
    this._spent = Money.rands(rands);
    return this;
  }

  carriedInRands(rands: number): this {
    this._carriedIn = Money.rands(rands);
    return this;
  }

  /**
   * Sets `spent` so that exactly `fraction` of the pocket is left.
   *
   * Used for the FR-05 boundary tests, where "exactly 25%" has to be exactly
   * 25% and not 24.9997% because of a rounding step.
   */
  withFractionRemaining(fraction: number): this {
    const base = this._allocated.add(this._carriedIn).cents;
    this._spent = new Money(base - roundHalfAwayFromZero(base * fraction));
    return this;
  }

  build(): Pocket {
    return new Pocket({
      pocketId: this._pocketId,
      templateId: this._templateId,
      name: this._name,
      isEssential: this._isEssential,
      colourIndex: this._colourIndex,
      iconKey: this._iconKey,
      displayOrder: this._displayOrder,
      rolloverPolicy: this._policy,
      allocated: this._allocated,
      carriedIn: this._carriedIn,
      spent: this._spent,
    });
  }
}

/**
 * A realistic seven-pocket month for a DUT residence student, matching the
 * figures in the approved mockup.
 *
 * Total allowance R6 400. Data & airtime is essential and at its limit, which
 * is the case the isolation rule exists for.
 */
export function mockupMonth(): Pocket[] {
  return [
    PocketBuilder.named('Rent & res', { templateId: 'tpl-rent' })
      .icon('house')
      .essential()
      .colour(0)
      .order(0)
      .allocatedRands(2800)
      .spentRands(2800)
      .build(),
    PocketBuilder.named('Groceries', { templateId: 'tpl-groc' })
      .icon('shopping-basket')
      .essential()
      .colour(1)
      .order(1)
      .allocatedRands(1400)
      .spentRands(880)
      .build(),
    PocketBuilder.named('Transport', { templateId: 'tpl-trans' })
      .icon('bus')
      .essential()
      .colour(2)
      .order(2)
      .allocatedRands(600)
      .spentRands(465)
      .build(),
    PocketBuilder.named('Data & airtime', { templateId: 'tpl-data' })
      .icon('signal')
      .essential()
      .colour(3)
      .order(3)
      .allocatedRands(350)
      .spentRands(350)
      .build(),
    PocketBuilder.named('Printing & books', { templateId: 'tpl-print' })
      .icon('printer')
      .colour(4)
      .order(4)
      .allocatedRands(450)
      .spentRands(150)
      .build(),
    PocketBuilder.named('Toiletries', { templateId: 'tpl-toil' })
      .icon('spray-can')
      .colour(5)
      .order(5)
      .allocatedRands(300)
      .spentRands(208)
      .build(),
    PocketBuilder.named('Takeaways & fun', { templateId: 'tpl-fun' })
      .icon('utensils')
      .colour(6)
      .order(6)
      .allocatedRands(500)
      .spentRands(327)
      .build(),
  ];
}

/** A savings goal fixture. */
export function goal(
  name: string,
  opts: {
    id?: string;
    targetRands?: number;
    savedRands?: number;
    isDefaultSweep?: boolean;
    isSystem?: boolean;
  } = {}
): SavingsGoal {
  return new SavingsGoal({
    goalId: opts.id ?? `goal-${name.toLowerCase()}`,
    name,
    target: Money.rands(opts.targetRands ?? 2000),
    saved: Money.rands(opts.savedRands ?? 0),
    isDefaultSweep: opts.isDefaultSweep ?? false,
    isSystem: opts.isSystem ?? false,
  });
}
