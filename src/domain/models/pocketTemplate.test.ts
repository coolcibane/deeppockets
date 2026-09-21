import { describe, expect, it } from 'vitest';

import { Money } from '../money';
import { calculatePocket } from '../rules/pocketCalculations';
import { PocketBuilder } from '../testing/pocketFixtures';
import { DEFAULT_POCKET_ICON_KEY, PocketTemplate } from './pocketTemplate';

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
