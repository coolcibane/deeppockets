import { describe, expect, it } from 'vitest';

import {
  AnswerKey,
  defaultSelection,
  suggestionsFor,
} from '../../domain/models/pocketCatalogue';
import { MAXIMUM_POCKETS, MINIMUM_POCKETS } from '../../domain/rules/allocation';
import {
  NO_DECISIONS,
  chosenPocketIds,
  togglePocket,
  type AddedPocket,
  type PocketDecisions,
} from './pocketSelection';

const BR09 = { minimum: MINIMUM_POCKETS, maximum: MAXIMUM_POCKETS };

/** What a student who answers nothing is shown. */
const proposed = suggestionsFor(new Set());

/** One custom pocket, in the shape the picker hands back. */
const stokvel: AddedPocket = {
  id: 'added-1-Stokvel',
  name: 'Stokvel',
  iconKey: 'piggy-bank',
  colourIndex: 7,
};

/** The step drawing a row, tapping it, and drawing it again. */
function tap(
  id: string,
  decisions: PocketDecisions,
  { suggestions = proposed, added = [] as readonly AddedPocket[] } = {}
) {
  const before = chosenPocketIds(suggestions, added, decisions, BR09);
  const after = togglePocket(decisions, before, id);
  return {
    decisions: after,
    chosen: chosenPocketIds(suggestions, added, after, BR09),
  };
}

describe('a row that starts unticked', () => {
  // The regression. Savings and Social are listed for everybody and neither is
  // essential, so neither is in the proposal — and while the decisions were
  // kept as removals alone, tapping one recorded a removal of something that
  // was never there. The row was drawn, it was pressable, and it did nothing.
  it('is one of the rows on the screen', () => {
    const ids = proposed.map((entry) => entry.id);
    expect(ids).toContain('cat-savings');
    expect(ids).toContain('cat-social');
    const start = defaultSelection(proposed, BR09);
    expect(start.has('cat-savings')).toBe(false);
    expect(start.has('cat-social')).toBe(false);
  });

  it('ticks on when it is tapped', () => {
    const { chosen } = tap('cat-savings', NO_DECISIONS);
    expect(chosen.has('cat-savings')).toBe(true);
  });

  it('ticks off again when it is tapped twice', () => {
    const first = tap('cat-savings', NO_DECISIONS);
    expect(first.chosen.has('cat-savings')).toBe(true);

    const second = tap('cat-savings', first.decisions);
    expect(second.chosen.has('cat-savings')).toBe(false);
  });

  it('moves only itself', () => {
    const before = chosenPocketIds(proposed, [], NO_DECISIONS, BR09);
    const { chosen } = tap('cat-social', NO_DECISIONS);
    for (const entry of proposed) {
      if (entry.id === 'cat-social') continue;
      expect(chosen.has(entry.id), entry.name).toBe(before.has(entry.id));
    }
  });
});

describe('every row on the screen', () => {
  // The contract the screen owes: there is no such thing as a listed row that
  // cannot be tapped, in either direction, whichever side it starts on.
  const added = [stokvel];
  const rows = [...proposed.map((entry) => entry.id), stokvel.id];

  for (const id of rows) {
    it(`toggles ${id} both ways`, () => {
      const start = chosenPocketIds(proposed, added, NO_DECISIONS, BR09);
      const was = start.has(id);

      const once = tap(id, NO_DECISIONS, { added });
      expect(once.chosen.has(id)).toBe(!was);

      const twice = tap(id, once.decisions, { added });
      expect(twice.chosen.has(id)).toBe(was);
    });
  }
});

describe('a pocket the student added', () => {
  it('starts ticked', () => {
    const chosen = chosenPocketIds(proposed, [stokvel], NO_DECISIONS, BR09);
    expect(chosen.has(stokvel.id)).toBe(true);
  });

  it('can be taken off and put back', () => {
    const off = tap(stokvel.id, NO_DECISIONS, { added: [stokvel] });
    expect(off.chosen.has(stokvel.id)).toBe(false);

    const on = tap(stokvel.id, off.decisions, { added: [stokvel] });
    expect(on.chosen.has(stokvel.id)).toBe(true);
  });
});

describe('going back to the questionnaire', () => {
  const withRent = suggestionsFor(new Set([AnswerKey.paysOwnRent]));

  it('re-proposes a pocket the new answers suggest', () => {
    const chosen = chosenPocketIds(withRent, [], NO_DECISIONS, BR09);
    expect(chosen.has('cat-rent')).toBe(true);
  });

  it('keeps a pocket the student took off, off', () => {
    const { decisions } = tap('cat-groceries', NO_DECISIONS);
    const chosen = chosenPocketIds(withRent, [], decisions, BR09);
    expect(chosen.has('cat-groceries')).toBe(false);
  });

  it('keeps a pocket the student ticked on, on', () => {
    const { decisions } = tap('cat-savings', NO_DECISIONS);
    const chosen = chosenPocketIds(withRent, [], decisions, BR09);
    expect(chosen.has('cat-savings')).toBe(true);
  });

  it('does not count a pocket the new answers stopped proposing', () => {
    // Family support is only suggested to a student who sends money home, and
    // it is not essential, so it arrives unticked. Tick it, then answer that
    // question the other way: the row goes, and the count has to go with it —
    // BR-09's floor and ceiling are read off that number.
    const supporting = suggestionsFor(new Set([AnswerKey.supportsFamily]));
    const { decisions } = tap('cat-family', NO_DECISIONS, {
      suggestions: supporting,
    });
    expect(chosenPocketIds(supporting, [], decisions, BR09).has('cat-family')).toBe(
      true
    );

    const notSupporting = suggestionsFor(new Set());
    expect(notSupporting.map((entry) => entry.id)).not.toContain('cat-family');

    const chosen = chosenPocketIds(notSupporting, [], decisions, BR09);
    expect(chosen.has('cat-family')).toBe(false);
    expect(chosen.size).toBe(
      chosenPocketIds(notSupporting, [], NO_DECISIONS, BR09).size
    );
  });
});
