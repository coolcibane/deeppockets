import { describe, expect, it } from 'vitest';

import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import {
  MAXIMUM_POCKETS,
  unallocatedAmount,
  validateAllocation,
} from '../../domain/rules/allocation';
import {
  amountFor,
  applyTo,
  availableIn,
  ceilingFor,
  draftFrom,
  entriesFrom,
  fromLastMonth,
  isDirty,
  overshootFailure,
  splitEvenlyDraft,
  withAmount,
} from './allocationDraft';

/** A period a student could actually be looking at. */
function pocket(
  templateId: string,
  {
    allocated = 0,
    carriedIn = 0,
    spent = 0,
    displayOrder = 0,
    essential = false,
  } = {}
): Pocket {
  return new Pocket({
    templateId,
    name: templateId,
    isEssential: essential,
    colourIndex: 0,
    displayOrder,
    allocated: Money.rands(allocated),
    carriedIn: Money.rands(carriedIn),
    spent: Money.rands(spent),
  });
}

const POCKETS = [
  pocket('tpl-rent', { allocated: 2800, displayOrder: 0, essential: true }),
  pocket('tpl-groceries', { allocated: 1400, carriedIn: 100, spent: 880, displayOrder: 1 }),
  pocket('tpl-social', { allocated: 600, displayOrder: 2 }),
];

const ALLOWANCE = Money.rands(6400);

describe('a draft that has not been touched', () => {
  it('reads the same as the period it came from', () => {
    const draft = draftFrom(POCKETS);

    for (const entry of POCKETS) {
      expect(amountFor(draft, entry)).toEqual(entry.allocated);
    }
    expect(isDirty(draft, POCKETS)).toBe(false);
  });

  it('leaves a pocket it has no entry for where it was', () => {
    // The state "Use last month" produces for a pocket that is new this month.
    const empty = new Map<string, Money>();

    expect(amountFor(empty, POCKETS[1])).toEqual(Money.rands(1400));
  });
});

describe('a stepper press', () => {
  it('moves one pocket and leaves the rest', () => {
    const draft = withAmount(draftFrom(POCKETS), 'tpl-social', Money.rands(650));

    expect(amountFor(draft, POCKETS[2])).toEqual(Money.rands(650));
    expect(amountFor(draft, POCKETS[0])).toEqual(Money.rands(2800));
    expect(amountFor(draft, POCKETS[1])).toEqual(Money.rands(1400));
    expect(isDirty(draft, POCKETS)).toBe(true);
  });

  it('refuses a negative rather than quietly clamping it', () => {
    expect(() =>
      withAmount(draftFrom(POCKETS), 'tpl-social', Money.rands(-50))
    ).toThrow(RangeError);
  });

  it('is not dirty once it is put back', () => {
    const moved = withAmount(draftFrom(POCKETS), 'tpl-social', Money.rands(650));
    const back = withAmount(moved, 'tpl-social', Money.rands(600));

    expect(isDirty(back, POCKETS)).toBe(false);
  });
});

describe('split evenly', () => {
  const available = availableIn(ALLOWANCE, POCKETS);

  it('places the allowance and the carry-in, to the cent', () => {
    // R6 400 plus R100 carried into Groceries.
    expect(available).toEqual(Money.rands(6500));

    const draft = splitEvenlyDraft(POCKETS, available);
    const total = Money.sum(POCKETS.map((entry) => amountFor(draft, entry)));

    expect(total).toEqual(available);
  });

  it('leaves nothing to allocate', () => {
    const draft = splitEvenlyDraft(POCKETS, available);

    expect(
      unallocatedAmount({
        allowanceTotal: ALLOWANCE,
        pockets: applyTo(POCKETS, draft),
      })
    ).toEqual(Money.zero);
  });

  it('gives the odd cent to the pocket at the top of the list', () => {
    // R100,00 across three is 3 333,33 and a cent over.
    const draft = splitEvenlyDraft(POCKETS, Money.rands(100));

    expect(amountFor(draft, POCKETS[0]).cents).toBe(3334);
    expect(amountFor(draft, POCKETS[1]).cents).toBe(3333);
    expect(amountFor(draft, POCKETS[2]).cents).toBe(3333);
  });

  it('hands the remainder out in display order, not query order', () => {
    const shuffled = [POCKETS[2], POCKETS[0], POCKETS[1]];
    const draft = splitEvenlyDraft(shuffled, Money.rands(100));

    // tpl-rent is displayOrder 0, so it takes the extra cent wherever it sits
    // in the array it arrived in.
    expect(amountFor(draft, POCKETS[0]).cents).toBe(3334);
  });

  it('is empty rather than a division by nothing when there are no pockets', () => {
    expect(splitEvenlyDraft([], ALLOWANCE).size).toBe(0);
  });
});

describe('use last month', () => {
  const last = new Map([
    ['tpl-rent', Money.rands(2800)],
    ['tpl-groceries', Money.rands(1200)],
  ]);

  it('copies what each pocket was given', () => {
    const draft = fromLastMonth(POCKETS, last);

    expect(amountFor(draft, POCKETS[0])).toEqual(Money.rands(2800));
    expect(amountFor(draft, POCKETS[1])).toEqual(Money.rands(1200));
  });

  it('leaves a pocket that did not exist last month where it is', () => {
    // Social is new. The student decided nothing about it last month, which is
    // not the same as having decided nothing.
    const draft = fromLastMonth(POCKETS, last);

    expect(amountFor(draft, POCKETS[2])).toEqual(Money.rands(600));
  });

  it('reports an overshoot rather than reconciling it away', () => {
    // Last month's split against a bigger allowance than this month's.
    const generous = new Map([
      ['tpl-rent', Money.rands(4000)],
      ['tpl-groceries', Money.rands(3000)],
      ['tpl-social', Money.rands(1000)],
    ]);
    const draft = fromLastMonth(POCKETS, generous);
    const left = unallocatedAmount({
      allowanceTotal: ALLOWANCE,
      pockets: applyTo(POCKETS, draft),
    });

    expect(left.isNegative).toBe(true);
    expect(left).toEqual(Money.rands(-1500));
  });

  it('changes nothing when there is nothing to copy', () => {
    const draft = fromLastMonth(POCKETS, new Map());

    expect(isDirty(draft, POCKETS)).toBe(false);
  });
});

describe('what the screen reports and what the write enforces', () => {
  // The whole reason the draft becomes pockets before anything reads it: the
  // docked bar and `saveAllocation` must be looking at one set of figures.
  it('are the same figures', () => {
    const draft = withAmount(draftFrom(POCKETS), 'tpl-social', Money.rands(1000));
    const proposed = applyTo(POCKETS, draft);

    const left = unallocatedAmount({ allowanceTotal: ALLOWANCE, pockets: proposed });
    const validation = validateAllocation({ allowanceTotal: ALLOWANCE, pockets: proposed });

    expect(validation.unallocated).toEqual(left);
    expect(validation.available).toEqual(availableIn(ALLOWANCE, POCKETS));
  });

  it('keeps carry-in and spend beyond the student’s reach', () => {
    const draft = withAmount(draftFrom(POCKETS), 'tpl-groceries', Money.rands(50));
    const groceries = applyTo(POCKETS, draft)[1];

    expect(groceries.allocated).toEqual(Money.rands(50));
    expect(groceries.carriedIn).toEqual(Money.rands(100));
    expect(groceries.spent).toEqual(Money.rands(880));
  });

  it('hands the write one entry per pocket, in order', () => {
    const draft = withAmount(draftFrom(POCKETS), 'tpl-social', Money.rands(650));

    expect(entriesFrom(POCKETS, draft)).toEqual([
      { templateId: 'tpl-rent', amount: Money.rands(2800) },
      { templateId: 'tpl-groceries', amount: Money.rands(1400) },
      { templateId: 'tpl-social', amount: Money.rands(650) },
    ]);
  });

  it('is judged over the allowance plus the carry-in, not the allowance alone', () => {
    // R6 500 available. A split of exactly that is valid; a cent more is not.
    const toTheCent = splitEvenlyDraft(POCKETS, Money.rands(6500));
    expect(
      validateAllocation({
        allowanceTotal: ALLOWANCE,
        pockets: applyTo(POCKETS, toTheCent),
      }).isValid
    ).toBe(true);

    const overBy = withAmount(toTheCent, 'tpl-social', amountFor(toTheCent, POCKETS[2]).add(new Money(1)));
    expect(
      validateAllocation({
        allowanceTotal: ALLOWANCE,
        pockets: applyTo(POCKETS, overBy),
      }).isValid
    ).toBe(false);
  });
});

describe('BR-09 still applies to a draft', () => {
  it('rejects a period with fewer than three pockets', () => {
    const two = POCKETS.slice(0, 2);
    const validation = validateAllocation({
      allowanceTotal: ALLOWANCE,
      pockets: applyTo(two, draftFrom(two)),
    });

    expect(validation.isValid).toBe(false);
    expect(validation.has('tooFewPockets')).toBe(true);
  });

  it('rejects a period with more than ten', () => {
    const many = Array.from({ length: MAXIMUM_POCKETS + 1 }, (_, index) =>
      pocket(`tpl-${index}`, { allocated: 100, displayOrder: index })
    );
    const validation = validateAllocation({
      allowanceTotal: ALLOWANCE,
      pockets: applyTo(many, draftFrom(many)),
    });

    expect(validation.has('tooManyPockets')).toBe(true);
  });
});

describe('the ceiling a typed figure is judged against', () => {
  const available = availableIn(ALLOWANCE, POCKETS);

  /** What the screen would report for a draft, from the rule the save uses. */
  function br01(draft: ReturnType<typeof draftFrom>) {
    return validateAllocation({
      allowanceTotal: ALLOWANCE,
      pockets: applyTo(POCKETS, draft),
    });
  }

  it('is what is left once every other pocket has been paid', () => {
    const draft = draftFrom(POCKETS);

    // R6 400 allowance + R100 carried in, less rent R2 800 and social R600.
    expect(ceilingFor(POCKETS, draft, available, POCKETS[1])).toEqual(Money.rands(3100));
  });

  it('moves as the other pockets move', () => {
    const draft = withAmount(draftFrom(POCKETS), 'tpl-rent', Money.rands(3000));

    expect(ceilingFor(POCKETS, draft, available, POCKETS[1])).toEqual(Money.rands(2900));
  });

  it('is the figure that makes the split add up exactly', () => {
    const draft = draftFrom(POCKETS);
    const ceiling = ceilingFor(POCKETS, draft, available, POCKETS[2]);
    const exact = withAmount(draft, 'tpl-social', ceiling);

    expect(br01(exact).isValid).toBe(true);
    expect(br01(exact).unallocated).toEqual(Money.zero);
  });

  it('breaks BR-01 at the first cent past it, and not before', () => {
    const draft = draftFrom(POCKETS);
    const ceiling = ceilingFor(POCKETS, draft, available, POCKETS[2]);

    expect(br01(withAmount(draft, 'tpl-social', ceiling)).isValid).toBe(true);
    expect(
      br01(withAmount(draft, 'tpl-social', ceiling.add(new Money(1)))).has('exceedsAllowance')
    ).toBe(true);
  });

  it('goes negative rather than flooring, so the row and the bar name one number', () => {
    // Rent alone already eats the lot; social's ceiling is past zero.
    const draft = withAmount(draftFrom(POCKETS), 'tpl-rent', Money.rands(7000));
    const ceiling = ceilingFor(POCKETS, draft, available, POCKETS[2]);

    expect(ceiling.isNegative).toBe(true);

    const amount = amountFor(draft, POCKETS[2]);
    const failure = overshootFailure(amount, ceiling);
    expect(failure?.amount).toEqual(br01(draft).unallocated.abs);
  });
});

describe('a figure that was typed and a figure that was stepped', () => {
  const available = availableIn(ALLOWANCE, POCKETS);

  it('are the same figure, and are refused in the same words', () => {
    const base = draftFrom(POCKETS);
    const ceiling = ceilingFor(POCKETS, base, available, POCKETS[2]);
    const over = ceiling.add(Money.rands(50));

    // R50 is one press of the plus; it is also five digits on the pad.
    const stepped = withAmount(base, 'tpl-social', over);
    const typed = withAmount(base, 'tpl-social', new Money(over.cents));

    expect(amountFor(typed, POCKETS[2])).toEqual(amountFor(stepped, POCKETS[2]));

    const fromStep = overshootFailure(amountFor(stepped, POCKETS[2]), ceiling);
    const fromPad = overshootFailure(amountFor(typed, POCKETS[2]), ceiling);
    expect(fromPad?.message).toEqual(fromStep?.message);
    // `AllocationFailure` words it through `Money.format`, which is the
    // domain's rand string — not §3.3's display format with its thin space.
    expect(fromPad?.message).toEqual('That is R50,00 more than you have.');
  });

  it('is not clamped on the way in — the draft keeps what was asked for', () => {
    const base = draftFrom(POCKETS);
    const ceiling = ceilingFor(POCKETS, base, available, POCKETS[2]);
    const over = ceiling.add(Money.rands(400));
    const draft = withAmount(base, 'tpl-social', over);

    expect(amountFor(draft, POCKETS[2])).toEqual(over);
    expect(
      validateAllocation({ allowanceTotal: ALLOWANCE, pockets: applyTo(POCKETS, draft) }).isValid
    ).toBe(false);
  });

  it('says nothing at all while the figure is inside the ceiling', () => {
    const base = draftFrom(POCKETS);
    const ceiling = ceilingFor(POCKETS, base, available, POCKETS[2]);

    expect(overshootFailure(ceiling, ceiling)).toBeNull();
    expect(overshootFailure(ceiling.subtract(new Money(1)), ceiling)).toBeNull();
    expect(overshootFailure(Money.zero, ceiling)).toBeNull();
  });
});
