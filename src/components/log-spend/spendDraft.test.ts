import { describe, expect, it } from 'vitest';

import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { OverrideKind, RequiresOverride, authoriseSpend } from '../../domain/rules/spendAuthorisation';
import {
  EMPTY_SPEND,
  canLog,
  consentReasonFor,
  descriptionFor,
  joinNames,
  limitHelperFor,
  overrideReasonFor,
  pocketFor,
  shortfallFor,
  type SpendDraft,
} from './spendDraft';

function pocket(
  templateId: string,
  name: string,
  { allocated = 0, carriedIn = 0, spent = 0, essential = false } = {}
): Pocket {
  return new Pocket({
    templateId,
    name,
    isEssential: essential,
    colourIndex: 0,
    displayOrder: 0,
    allocated: Money.rands(allocated),
    carriedIn: Money.rands(carriedIn),
    spent: Money.rands(spent),
  });
}

/** R2 000 left of R3 000. */
const SAVINGS = pocket('tpl-savings', 'Savings', { allocated: 3000, spent: 1000 });
/** Over by R120. */
const SOCIAL = pocket('tpl-social', 'Social', { allocated: 400, spent: 520 });
/** Never funded. */
const STOKVEL = pocket('tpl-stokvel', 'Stokvel');
/** Essential, 5% left: under a tenth, so the non-essential pockets are locked (FR5). */
const GROCERIES = pocket('tpl-groceries', 'Groceries', {
  allocated: 2000,
  spent: 1900,
  essential: true,
});

const POCKETS = [SAVINGS, SOCIAL, STOKVEL, GROCERIES];

function draft(changes: Partial<SpendDraft> = {}): SpendDraft {
  return { ...EMPTY_SPEND, ...changes };
}

describe('the form gate', () => {
  it('needs an amount and a pocket', () => {
    expect(canLog(EMPTY_SPEND, POCKETS)).toBe(false);
    expect(canLog(draft({ amount: Money.rands(50) }), POCKETS)).toBe(false);
    expect(canLog(draft({ templateId: 'tpl-savings' }), POCKETS)).toBe(false);
    expect(
      canLog(draft({ amount: Money.rands(50), templateId: 'tpl-savings' }), POCKETS)
    ).toBe(true);
  });

  it('refuses a zero amount', () => {
    expect(
      canLog(draft({ amount: Money.zero, templateId: 'tpl-savings' }), POCKETS)
    ).toBe(false);
  });

  it('refuses a pocket that is not in this period', () => {
    expect(
      canLog(draft({ amount: Money.rands(50), templateId: 'tpl-gone' }), POCKETS)
    ).toBe(false);
    expect(pocketFor(draft({ templateId: 'tpl-gone' }), POCKETS)).toBeNull();
  });

  // The gate is a screen, not a disabled button: a refused spend must still be
  // submittable, or the student is stopped with no explanation and no route to
  // the override.
  it('stays open for a spend past what the pocket holds (transfer)', () => {
    const short = draft({ amount: Money.rands(200), templateId: 'tpl-groceries' });

    expect(canLog(short, POCKETS)).toBe(true);
    const answer = authoriseSpend({ pocket: GROCERIES, amount: Money.rands(200), allPockets: POCKETS });
    expect(answer.isPermitted).toBe(false);
    expect((answer as RequiresOverride).overrideKind).toBe(OverrideKind.transfer);
  });

  it('stays open for a locked pocket (consent)', () => {
    const locked = draft({ amount: Money.rands(20), templateId: 'tpl-savings' });

    expect(canLog(locked, POCKETS)).toBe(true);
    const answer = authoriseSpend({ pocket: SAVINGS, amount: Money.rands(20), allPockets: POCKETS });
    expect((answer as RequiresOverride).overrideKind).toBe(OverrideKind.consent);
  });
});

describe('the helper under the amount', () => {
  it('names what is left, not what was allocated', () => {
    // R3 000 allocated, R1 000 spent. The allocation is not the answer.
    expect(limitHelperFor(SAVINGS)).toBe('Savings has R2 000,00 available.');
  });

  it('says a pocket is over rather than reporting a negative', () => {
    expect(limitHelperFor(SOCIAL)).toBe('Social is already over by R120,00.');
  });

  it('tells an unfunded pocket apart from a spent-out one', () => {
    expect(limitHelperFor(STOKVEL)).toBe('Stokvel has nothing in it yet.');

    const spentOut = pocket('tpl-out', 'Laundry', { allocated: 200, spent: 200 });
    expect(limitHelperFor(spentOut)).toBe('Laundry has R0,00 available.');
  });

  it('asks for a pocket when there is none', () => {
    expect(limitHelperFor(null)).toBe('Choose the pocket this comes out of.');
  });
});

describe('the shortfall message', () => {
  it('names the exact amount over', () => {
    // R2 000 left, R2 400 asked for.
    const over = draft({ amount: Money.rands(2400), templateId: 'tpl-savings' });

    expect(shortfallFor(over, POCKETS)).toBe('R400,00 more than Savings holds');
  });

  it('is silent for a spend the pocket covers', () => {
    const fits = draft({ amount: Money.rands(2000), templateId: 'tpl-savings' });

    expect(shortfallFor(fits, POCKETS)).toBeUndefined();
  });

  it('is silent to the exact cent at the limit', () => {
    const exact = draft({
      amount: new Money(Money.rands(2000).cents),
      templateId: 'tpl-savings',
    });
    expect(shortfallFor(exact, POCKETS)).toBeUndefined();

    const oneCentOver = draft({
      amount: new Money(Money.rands(2000).cents + 1),
      templateId: 'tpl-savings',
    });
    expect(shortfallFor(oneCentOver, POCKETS)).toBe('R0,01 more than Savings holds');
  });

  it('does not repeat itself on a pocket already over', () => {
    // limitHelperFor has already said Social is in the red.
    const more = draft({ amount: Money.rands(50), templateId: 'tpl-social' });

    expect(shortfallFor(more, POCKETS)).toBeUndefined();
  });

  it('counts the carry-over as money the pocket holds', () => {
    // R500 allocated, R300 carried in, R100 spent — R700 left, not R400.
    const withCarry = pocket('tpl-carry', 'Transport', {
      allocated: 500,
      carriedIn: 300,
      spent: 100,
    });
    const asking = draft({ amount: Money.rands(700), templateId: 'tpl-carry' });

    expect(shortfallFor(asking, [withCarry])).toBeUndefined();
    expect(limitHelperFor(withCarry)).toBe('Transport has R700,00 available.');
  });

  it('says nothing before an amount is typed', () => {
    expect(shortfallFor(draft({ templateId: 'tpl-savings' }), POCKETS)).toBeUndefined();
  });
});

describe('what reaches the ledger', () => {
  it('turns an empty description into null, not an empty string', () => {
    expect(descriptionFor(draft())).toBeNull();
    expect(descriptionFor(draft({ description: '   ' }))).toBeNull();
  });

  it('trims what the student typed', () => {
    expect(descriptionFor(draft({ description: '  Checkers ' }))).toBe('Checkers');
  });

  it('writes an override reason that names the pocket and the amount', () => {
    // recordSpend refuses an override with no reason; this is that reason, and
    // it has to be true of the transfer that was actually made.
    expect(overrideReasonFor(SOCIAL, Money.rands(120))).toBe(
      'Moved R120,00 from Social'
    );
  });

  it('names the essential pockets a consent override went ahead against', () => {
    expect(consentReasonFor([{ name: 'Groceries' }])).toBe('Spent while Groceries was under a tenth');
    expect(consentReasonFor([{ name: 'Rent' }, { name: 'Groceries' }])).toBe(
      'Spent while Rent and Groceries were under a tenth'
    );
  });
});

describe('joinNames', () => {
  it('reads as a list in a sentence', () => {
    expect(joinNames([])).toBe('');
    expect(joinNames(['Groceries'])).toBe('Groceries');
    expect(joinNames(['Rent', 'Groceries'])).toBe('Rent and Groceries');
    expect(joinNames(['Rent', 'Groceries', 'Transport'])).toBe('Rent, Groceries and Transport');
  });
});
