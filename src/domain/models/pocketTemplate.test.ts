import { describe, expect, it } from 'vitest';

import { Money } from '../money';
import { calculatePocket } from '../rules/pocketCalculations';
import { PocketBuilder } from '../testing/pocketFixtures';
import {
  DEFAULT_POCKET_ICON_KEY,
  MAX_POCKET_NAME,
  PocketTemplate,
  pocketNameRefusalMessage,
  refusePocketName,
} from './pocketTemplate';

describe('PocketTemplate', () => {
  it('is a pocket with no figures to invent', () => {
    const suggestion = new PocketTemplate({ name: 'Transport', iconKey: 'bus', colourIndex: 2 });

    expect(suggestion.templateId).toBeNull();
    expect(suggestion.name).toBe('Transport');
    expect(suggestion.iconKey).toBe('bus');
    expect(suggestion.colourIndex).toBe(2);
    // No allocated, carriedIn or spent to read: the point of the type.
    expect('spent' in suggestion).toBe(false);
  });

  it('takes the identity contract default when no glyph was chosen', () => {
    expect(new PocketTemplate({ name: 'Books', colourIndex: 0 }).iconKey).toBe(
      DEFAULT_POCKET_ICON_KEY
    );
  });

  it('copies with a change and leaves the rest alone', () => {
    const chosen = new PocketTemplate({ name: 'Books', colourIndex: 0 }).copyWith({
      iconKey: 'book-open',
    });

    expect(chosen.iconKey).toBe('book-open');
    expect(chosen.name).toBe('Books');
    expect(chosen.colourIndex).toBe(0);
  });

  it('is what a funded pocket hands over for its disc', () => {
    const pocket = PocketBuilder.named('Groceries', { templateId: 'tpl-groc' })
      .icon('shopping-basket')
      .colour(1)
      .allocatedRands(1400)
      .spentRands(880)
      .build();

    expect(pocket.template).toEqual(
      new PocketTemplate({
        templateId: 'tpl-groc',
        name: 'Groceries',
        iconKey: 'shopping-basket',
        colourIndex: 1,
      })
    );
  });

  /**
   * The reason the type exists. A suggested pocket has no period behind it, so
   * modelling one as a `Pocket` means zeroing three figures — and a zeroed
   * `Pocket` is not neutral, it is a pocket in trouble.
   */
  it('avoids the unfunded-critical reading a zeroed Pocket would give a suggestion', () => {
    const asPocket = PocketBuilder.named('Transport').icon('bus').colour(2).build();
    const calculation = calculatePocket(asPocket);

    expect(asPocket.allocated).toEqual(Money.zero);
    expect(calculation.unfunded).toBe(true);
    expect(calculation.health).toBe('critical');

    // The template says none of that, because it holds none of it.
    const suggestion = new PocketTemplate({ name: 'Transport', iconKey: 'bus', colourIndex: 2 });
    expect(Object.keys({ ...suggestion })).toEqual([
      'templateId',
      'name',
      'iconKey',
      'colourIndex',
    ]);
  });
});

describe('refusePocketName', () => {
  const existing = ['Groceries', 'Data & airtime', 'Savings'];

  it('accepts a name nobody is using', () => {
    expect(refusePocketName('Braai fund', existing)).toBeNull();
  });

  it('trims before deciding, so spaces are not a name', () => {
    expect(refusePocketName('   ', existing)).toEqual({ reason: 'empty' });
    expect(refusePocketName('  Braai fund  ', existing)).toBeNull();
  });

  it('holds the column to its 40 characters', () => {
    expect(refusePocketName('x'.repeat(MAX_POCKET_NAME), existing)).toBeNull();
    expect(refusePocketName('x'.repeat(MAX_POCKET_NAME + 1), existing)).toEqual({
      reason: 'tooLong',
      max: MAX_POCKET_NAME,
    });
  });

  it('refuses a duplicate, and names the one already there', () => {
    expect(refusePocketName('Groceries', existing)).toEqual({
      reason: 'duplicate',
      existing: 'Groceries',
    });
  });

  it('refuses a duplicate that differs only in case or spacing', () => {
    // Stricter than the unique index, which is binary-collated: two pockets
    // called `savings` and `Savings` cannot be told apart in a list.
    for (const attempt of ['savings', 'SAVINGS', '  Savings ']) {
      expect(refusePocketName(attempt, existing), attempt).toEqual({
        reason: 'duplicate',
        existing: 'Savings',
      });
    }
  });

  it('writes each refusal in the student\'s words', () => {
    expect(pocketNameRefusalMessage({ reason: 'empty' })).toMatch(/name/i);
    expect(pocketNameRefusalMessage({ reason: 'tooLong', max: 40 })).toContain('40');
    expect(
      pocketNameRefusalMessage({ reason: 'duplicate', existing: 'Savings' })
    ).toContain('Savings');
  });
});
