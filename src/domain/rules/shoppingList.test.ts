import { describe, expect, it } from 'vitest';

import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { lineTotal, listAgainstPocket, listTotals } from './shoppingList';

const groceries = (allocated: number, spent: number) =>
  new Pocket({
    templateId: 't',
    name: 'Groceries',
    isEssential: true,
    colourIndex: 0,
    displayOrder: 0,
    allocated: Money.rands(allocated),
    spent: Money.rands(spent),
  });

describe('lineTotal', () => {
  it('multiplies by quantity, and has no total without a price', () => {
    expect(lineTotal({ quantity: 3, price: Money.fromRands(18.99) })!.cents).toBe(5697);
    expect(lineTotal({ quantity: 3, price: null })).toBeNull();
  });
});

describe('listTotals', () => {
  it('counts checked lines in the total and separately as the trolley', () => {
    const totals = listTotals([
      { quantity: 2, price: Money.rands(10), checked: true },
      { quantity: 1, price: Money.rands(35), checked: false },
      { quantity: 1, price: null, checked: true },
    ]);
    expect(totals.total.cents).toBe(Money.rands(55).cents);
    expect(totals.checkedTotal.cents).toBe(Money.rands(20).cents);
    expect(totals.lineCount).toBe(3);
    expect(totals.checkedCount).toBe(2);
    expect(totals.unpricedCount).toBe(1);
  });

  it('is zero for an empty list', () => {
    const totals = listTotals([]);
    expect(totals.total.isZero).toBe(true);
    expect(totals.lineCount).toBe(0);
  });
});

describe('listAgainstPocket', () => {
  it('fits when the pocket has enough left', () => {
    const result = listAgainstPocket(Money.rands(300), groceries(1000, 500));
    expect(result.isOver).toBe(false);
    expect(result.remaining.cents).toBe(Money.rands(500).cents);
    expect(result.overBy.isZero).toBe(true);
  });

  it('is over by exactly the difference, including at one cent', () => {
    expect(listAgainstPocket(Money.rands(620), groceries(1000, 500)).overBy.cents).toBe(
      Money.rands(120).cents
    );
    expect(listAgainstPocket(new Money(50001), groceries(1000, 500)).overBy.cents).toBe(1);
    expect(listAgainstPocket(Money.rands(500), groceries(1000, 500)).isOver).toBe(false);
  });

  it('treats an overspent pocket as having nothing left, not a negative', () => {
    const result = listAgainstPocket(Money.rands(40), groceries(100, 150));
    expect(result.remaining.isZero).toBe(true);
    expect(result.overBy.cents).toBe(Money.rands(40).cents);
  });
});
