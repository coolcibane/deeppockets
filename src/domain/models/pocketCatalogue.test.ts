import { describe, expect, it } from 'vitest';

import { MAXIMUM_POCKETS, MINIMUM_POCKETS } from '../rules/allocation';
import {
  AnswerKey,
  POCKET_CATALOGUE,
  QUESTIONNAIRE,
  defaultSelection,
  suggestionsFor,
} from './pocketCatalogue';

const BR09 = { minimum: MINIMUM_POCKETS, maximum: MAXIMUM_POCKETS };

/** Every key a questionnaire answer can produce. */
const ASKABLE = new Set(
  QUESTIONNAIRE.flatMap((question) =>
    question.options.map((option) => option.key).filter((key) => key !== null)
  )
);

describe('the catalogue and the questionnaire agree', () => {
  // The failure this prevents is silent in review and invisible on a handset:
  // a question whose answer matches no entry does nothing, and an entry keyed
  // on something nobody is asked can never be suggested.
  it('asks about every key an entry listens for', () => {
    const listenedFor = new Set(
      POCKET_CATALOGUE.flatMap((entry) => entry.suggestWhen)
    );
    for (const key of listenedFor) {
      expect(ASKABLE, `nothing asks about ${key}`).toContain(key);
    }
  });

  it('has an entry listening for every key it asks about', () => {
    const listenedFor = new Set(
      POCKET_CATALOGUE.flatMap((entry) => entry.suggestWhen)
    );
    for (const key of ASKABLE) {
      expect(listenedFor, `${key} suggests nothing`).toContain(key);
    }
  });

  it('gives every entry and every option a distinct id', () => {
    const ids = POCKET_CATALOGUE.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);

    const names = POCKET_CATALOGUE.map((entry) => entry.name);
    // A duplicate name would be rejected by idx_template_user_name at the
    // point of writing, which is far too late to tell the student.
    expect(new Set(names).size).toBe(names.length);

    for (const question of QUESTIONNAIRE) {
      const optionIds = question.options.map((option) => option.id);
      expect(new Set(optionIds).size, question.id).toBe(optionIds.length);
    }
  });

  it('keeps every hue on the ten-hue ramp', () => {
    for (const entry of POCKET_CATALOGUE) {
      expect(entry.colourIndex, entry.name).toBeGreaterThanOrEqual(0);
      expect(entry.colourIndex, entry.name).toBeLessThanOrEqual(9);
    }
  });
});

describe('suggestionsFor', () => {
  it('proposes the unconditional entries to someone who answers nothing', () => {
    const suggestions = suggestionsFor(new Set());
    expect(suggestions.every((entry) => entry.suggestWhen.length === 0)).toBe(true);
    expect(suggestions.map((entry) => entry.name)).toContain('Groceries');
    expect(suggestions.map((entry) => entry.name)).not.toContain('Laundry');
  });

  it('adds laundry for a student in residence', () => {
    const names = suggestionsFor(new Set([AnswerKey.inResidence])).map((e) => e.name);
    expect(names).toContain('Laundry');
    expect(names).not.toContain('Rent & res');
  });

  it('adds rent for either reason to give it', () => {
    for (const key of [AnswerKey.paysOwnRent, AnswerKey.offCampus]) {
      const names = suggestionsFor(new Set([key])).map((entry) => entry.name);
      expect(names, key).toContain('Rent & res');
    }
  });

  it('proposes prepared food once when both its reasons are true', () => {
    const suggestions = suggestionsFor(
      new Set([AnswerKey.noKitchen, AnswerKey.eatsOnCampus])
    );
    const preparedFood = suggestions.filter((e) => e.name === 'Prepared food');
    expect(preparedFood).toHaveLength(1);
  });

  it('keeps the catalogue\'s own order, which the review step draws', () => {
    const all = suggestionsFor(new Set(Object.values(AnswerKey)));
    expect(all.map((entry) => entry.id)).toEqual(
      POCKET_CATALOGUE.map((entry) => entry.id)
    );
  });
});

describe('defaultSelection', () => {
  it('ticks the essentials', () => {
    const suggestions = suggestionsFor(new Set());
    const chosen = defaultSelection(suggestions, BR09);
    for (const entry of suggestions.filter((e) => e.essential)) {
      expect(chosen, entry.name).toContain(entry.id);
    }
  });

  it('always lands inside BR-09, whatever was answered', () => {
    // Every combination of answers, so no path through the questionnaire can
    // reach the review step already invalid.
    const keys = Object.values(AnswerKey);
    for (let mask = 0; mask < 1 << keys.length; mask++) {
      const answers = new Set(keys.filter((_, i) => (mask & (1 << i)) !== 0));
      const chosen = defaultSelection(suggestionsFor(answers), BR09);
      expect(chosen.size, [...answers].join(',')).toBeGreaterThanOrEqual(
        MINIMUM_POCKETS
      );
      expect(chosen.size, [...answers].join(',')).toBeLessThanOrEqual(
        MAXIMUM_POCKETS
      );
    }
  });

  it('tops up from the suggestions when too few are essential', () => {
    const suggestions = [
      { ...POCKET_CATALOGUE[0], essential: true },
      { ...POCKET_CATALOGUE[1], essential: false },
      { ...POCKET_CATALOGUE[2], essential: false },
      { ...POCKET_CATALOGUE[3], essential: false },
    ];
    const chosen = defaultSelection(suggestions, BR09);

    expect(chosen.size).toBe(MINIMUM_POCKETS);
    expect(chosen).toContain(POCKET_CATALOGUE[0].id);
  });

  it('stops at the ceiling when far too many are essential', () => {
    const suggestions = POCKET_CATALOGUE.map((entry) => ({
      ...entry,
      essential: true,
    }));
    expect(defaultSelection(suggestions, BR09).size).toBe(MAXIMUM_POCKETS);
  });
});
