import { describe, expect, it } from 'vitest';

import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { listTotals } from '../../domain/rules/shoppingList';
import {
  doneSubLine,
  dockedLabel,
  itemDetail,
  listSubLine,
  logLabel,
  loggedLine,
  standingOf,
} from './listWords';

const identity = { templateId: 't', name: 'Groceries', colourIndex: 0, iconKey: 'shopping-basket', isActive: true };
const pocket = new Pocket({
  templateId: 't',
  name: 'Groceries',
  isEssential: true,
  colourIndex: 0,
  displayOrder: 0,
  allocated: Money.rands(500),
  spent: Money.rands(100),
});

const totals = listTotals([
  { quantity: 2, price: Money.rands(20), checked: true },
  { quantity: 1, price: null, checked: false },
  { quantity: 1, price: Money.rands(400), checked: false },
]);

describe('standingOf', () => {
  it('runs the total against the pocket when there is one this month', () => {
    const standing = standingOf({ totals, currentPocket: pocket, pocket: identity });
    expect(standing.kind).toBe('pocket');
    if (standing.kind !== 'pocket') return;
    expect(standing.against.overBy.cents).toBe(Money.rands(40).cents);
  });

  it('tells a retired pocket from one that is simply not in this month', () => {
    expect(standingOf({ totals, currentPocket: null, pocket: { ...identity, isActive: false } }).kind).toBe(
      'retired'
    );
    expect(standingOf({ totals, currentPocket: null, pocket: identity }).kind).toBe('absent');
  });
});

describe('listSubLine', () => {
  it('names the pocket, the count, the trolley and the unpriced', () => {
    expect(listSubLine({ totals, pocket: identity, loggedAt: null })).toBe(
      'Groceries · 3 items · 1 in the trolley · 1 has no price'
    );
  });

  it('leaves the trolley out of a done list', () => {
    expect(listSubLine({ totals, pocket: identity, loggedAt: new Date() })).toBe(
      'Groceries · 3 items · 1 has no price'
    );
  });
});

describe('dockedLabel and logLabel', () => {
  it('says what the pocket has, and states the exact amount on the button', () => {
    const standing = standingOf({ totals, currentPocket: pocket, pocket: identity });
    expect(dockedLabel({ pocket: identity }, standing)).toBe(
      `List total · Groceries has ${Money.rands(400).format()} left`
    );
    expect(logLabel(totals, 'Groceries')).toBe(`Log ${Money.rands(40).format()} from Groceries`);
  });

  it('asks for a tick before there is anything to log', () => {
    expect(logLabel(listTotals([{ quantity: 1, price: Money.rands(5), checked: false }]), 'Groceries')).toBe(
      'Tick what you bought'
    );
  });

  it('still offers to log a trolley of unpriced lines, without a figure', () => {
    expect(logLabel(listTotals([{ quantity: 1, price: null, checked: true }]), 'Groceries')).toBe(
      'Log a spend from Groceries'
    );
  });
});

describe('itemDetail', () => {
  it('reads quantity, price each and the shop', () => {
    expect(itemDetail({ quantity: 2, price: Money.fromRands(18.99), retailerName: 'Shoprite Berea' })).toBe(
      `2 × ${Money.fromRands(18.99).format()} · Shoprite Berea`
    );
    expect(itemDetail({ quantity: 1, price: Money.rands(5), retailerName: null })).toBe(
      `${Money.rands(5).format()} each`
    );
    expect(itemDetail({ quantity: 3, price: null, retailerName: null })).toBe('3 · no price');
  });
});

describe('loggedLine', () => {
  it('names the spend, or says it was voided', () => {
    const on = new Date(2025, 9, 3);
    expect(loggedLine('Groceries', Money.rands(250), on)).toBe(
      `Logged ${Money.rands(250).format()} from Groceries on 3 October.`
    );
    expect(loggedLine('Groceries', null, on)).toContain('voided');
  });
});

describe('doneSubLine', () => {
  it('says when and from where', () => {
    expect(doneSubLine('Groceries', new Date(2025, 9, 3))).toBe('Logged from Groceries on 3 October');
  });
});
