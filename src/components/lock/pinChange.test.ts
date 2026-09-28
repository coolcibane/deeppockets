import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  currentChecked,
  deletePinDigit,
  startPinChange,
  typePinDigit,
  type PinChangeState,
} from './pinChange';
import { PIN_DIGITS } from './pinDigits';

function type(state: PinChangeState, digits: string) {
  let current = state;
  let checkCurrent: string | null = null;
  for (const digit of digits) {
    ({ state: current, checkCurrent } = typePinDigit(current, digit));
  }
  return { state: current, checkCurrent };
}

describe('PIN_DIGITS', () => {
  it('matches the PIN entry primitive it restates', () => {
    const source = readFileSync(
      join(process.cwd(), 'src', 'theme', 'primitives', 'PinEntry.tsx'),
      'utf8'
    );
    expect(source).toContain(`export const PIN_LENGTH = ${PIN_DIGITS};`);
  });
});

describe('changing the PIN', () => {
  it('asks for the current PIN, then a new one twice', () => {
    let { state, checkCurrent } = type(startPinChange({ needsCurrent: true }), '1234');
    expect(state.step).toBe('current');
    expect(checkCurrent).toBe('1234');

    state = currentChecked(state, true);
    expect(state.step).toBe('new');
    expect(state.entry).toBe('');

    ({ state } = type(state, '5678'));
    expect(state.step).toBe('confirm');
    ({ state } = type(state, '5678'));
    expect(state.step).toBe('done');
    expect(state.result).toBe('5678');
  });

  it('shakes and clears on a wrong current PIN, and stays there', () => {
    let { state } = type(startPinChange({ needsCurrent: true }), '0000');
    state = currentChecked(state, false);
    expect(state.step).toBe('current');
    expect(state.entry).toBe('');
    expect(state.shakeKey).toBe(1);
  });

  it('skips the current PIN after a password sign-in', () => {
    expect(startPinChange({ needsCurrent: false }).step).toBe('new');
  });

  it('starts the new PIN over when the confirmation does not match', () => {
    let { state } = type(startPinChange({ needsCurrent: false }), '1111');
    ({ state } = type(state, '1112'));
    expect(state.step).toBe('new');
    expect(state.chosen).toBe('');
    expect(state.shakeKey).toBe(1);
    expect(state.result).toBeNull();
  });

  it('goes back to choosing on delete from an empty confirmation', () => {
    let { state } = type(startPinChange({ needsCurrent: false }), '1111');
    state = deletePinDigit(state);
    expect(state.step).toBe('new');
    expect(state.chosen).toBe('');
  });

  it('deletes a digit, but not one of a PIN being checked', () => {
    let { state } = type(startPinChange({ needsCurrent: true }), '12');
    state = deletePinDigit(state);
    expect(state.entry).toBe('1');

    ({ state } = type(state, '234'));
    expect(state.entry).toBe('1234');
    expect(deletePinDigit(state).entry).toBe('1234');
  });

  it('ignores anything that is not a digit, and anything after done', () => {
    const start = startPinChange({ needsCurrent: false });
    expect(typePinDigit(start, 'x').state).toBe(start);
    let { state } = type(start, '12341234');
    expect(state.step).toBe('done');
    expect(typePinDigit(state, '9').state).toBe(state);
  });
});
