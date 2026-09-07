import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { Pocket } from '../models/pocket';
import {
  AllocationFailureReason,
  MAXIMUM_POCKETS,
  MINIMUM_POCKETS,
  splitEvenly,
  splitEvenlyAcross,
  unallocatedAmount,
  validateAllocation,
} from './allocation';

let seq = 0;
function pocket(
  name: string,
  opts: {
    allocated?: Money;
    carriedIn?: Money;
    spent?: Money;
    displayOrder?: number;
    isEssential?: boolean;
  } = {}
): Pocket {
  seq += 1;
  return new Pocket({
    templateId: `tpl-${seq}`,
    name,
    isEssential: opts.isEssential ?? false,
    colourIndex: 0,
    displayOrder: opts.displayOrder ?? seq,
    allocated: opts.allocated ?? Money.zero,
    carriedIn: opts.carriedIn ?? Money.zero,
    spent: opts.spent ?? Money.zero,
  });
}

/** The minimum viable set — three pockets keeps BR-09 happy. */
function threePockets(a: number, b: number, c: number): Pocket[] {
  return [
    pocket('Groceries', { allocated: Money.rands(a), displayOrder: 1 }),
    pocket('Data', { allocated: Money.rands(b), displayOrder: 2 }),
    pocket('Transport', { allocated: Money.rands(c), displayOrder: 3 }),
  ];
}

describe('validateAllocation — BR-01 allowance ceiling', () => {
  it('accepts a split that fits exactly', () => {
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets: threePockets(1000, 400, 250),
    });
    expect(result.isValid).toBe(true);
    expect(result.unallocated.isZero).toBe(true);
  });

  it('accepts a split that leaves money unplaced', () => {
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets: threePockets(1000, 400, 100),
    });
    expect(result.isValid).toBe(true);
    expect(result.unallocated).toEqual(Money.rands(150));
  });

  it('rejects a split that exceeds the allowance', () => {
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets: threePockets(1000, 500, 250),
    });
    expect(result.isValid).toBe(false);
    expect(result.has(AllocationFailureReason.exceedsAllowance)).toBe(true);
  });

  it('reports how far over the line the split is', () => {
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets: threePockets(1000, 500, 250),
    });
    const failure = result.failures.find(
      (f) => f.reason === AllocationFailureReason.exceedsAllowance
    );
    expect(failure?.amount).toEqual(Money.rands(100));
    expect(failure?.message).toBe('That is R100,00 more than you have.');
  });

  it('counts carried-in money as available', () => {
    // 1650 allowance + 200 carried in = 1850 available
    const pockets = [
      pocket('Groceries', {
        allocated: Money.rands(1200),
        carriedIn: Money.rands(200),
        displayOrder: 1,
      }),
      pocket('Data', { allocated: Money.rands(400), displayOrder: 2 }),
      pocket('Transport', { allocated: Money.rands(250), displayOrder: 3 }),
    ];
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets,
    });
    expect(result.available).toEqual(Money.rands(1850));
    expect(result.isValid).toBe(true);
  });
});

describe('validateAllocation — BR-09 pocket count', () => {
  it('rejects fewer than the minimum', () => {
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets: [pocket('Groceries'), pocket('Data')],
    });
    expect(result.has(AllocationFailureReason.tooFewPockets)).toBe(true);
  });

  it('accepts exactly the minimum', () => {
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets: threePockets(500, 500, 500),
    });
    expect(result.has(AllocationFailureReason.tooFewPockets)).toBe(false);
  });

  it('accepts exactly the maximum', () => {
    const pockets = Array.from({ length: MAXIMUM_POCKETS }, (_, i) =>
      pocket(`P${i}`, { allocated: Money.rands(100), displayOrder: i })
    );
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets,
    });
    expect(result.has(AllocationFailureReason.tooManyPockets)).toBe(false);
  });

  it('rejects more than the maximum', () => {
    const pockets = Array.from({ length: MAXIMUM_POCKETS + 1 }, (_, i) =>
      pocket(`P${i}`, { allocated: Money.rands(100), displayOrder: i })
    );
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets,
    });
    expect(result.has(AllocationFailureReason.tooManyPockets)).toBe(true);
  });

  it('names the count in the message', () => {
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets: [pocket('Groceries')],
    });
    const failure = result.failures[0];
    expect(failure.message).toBe(
      `Keep at least ${MINIMUM_POCKETS} pockets. You have 1.`
    );
  });
});

describe('validateAllocation — negative allocations', () => {
  it('rejects a negative amount and names the pocket', () => {
    const pockets = threePockets(1000, 400, 0);
    pockets[2] = pocket('Transport', {
      allocated: Money.rands(-50),
      displayOrder: 3,
    });
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets,
    });
    const failure = result.failures.find(
      (f) => f.reason === AllocationFailureReason.negativeAllocation
    );
    expect(failure?.pocketName).toBe('Transport');
    expect(failure?.amount).toEqual(Money.rands(50));
  });

  it('collects one failure per offending pocket', () => {
    const pockets = [
      pocket('A', { allocated: Money.rands(-10) }),
      pocket('B', { allocated: Money.rands(-20) }),
      pocket('C', { allocated: Money.rands(100) }),
    ];
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets,
    });
    const negatives = result.failures.filter(
      (f) => f.reason === AllocationFailureReason.negativeAllocation
    );
    expect(negatives).toHaveLength(2);
  });
});

describe('unallocatedAmount', () => {
  it('returns what is still to place', () => {
    expect(
      unallocatedAmount({
        allowanceTotal: Money.rands(1650),
        pockets: threePockets(1000, 400, 100),
      })
    ).toEqual(Money.rands(150));
  });

  it('goes negative when over-allocated', () => {
    expect(
      unallocatedAmount({
        allowanceTotal: Money.rands(1650),
        pockets: threePockets(1000, 500, 250),
      }).cents
    ).toBe(-10_000);
  });
});

describe('splitEvenly', () => {
  it('splits evenly when it divides', () => {
    const shares = splitEvenly(Money.rands(900), 3);
    expect(shares.map((s) => s.cents)).toEqual([30_000, 30_000, 30_000]);
  });

  it('never loses a cent', () => {
    const shares = splitEvenly(Money.rands(100), 3);
    expect(Money.sum(shares)).toEqual(Money.rands(100));
  });

  it('gives the odd cents to the front of the list', () => {
    // 10000 cents / 3 = 3333 r1
    const shares = splitEvenly(Money.rands(100), 3);
    expect(shares.map((s) => s.cents)).toEqual([3334, 3333, 3333]);
  });

  it('distributes two spare cents across the first two', () => {
    // 1000 cents / 3 = 333 r1  ->  [334, 333, 333]
    expect(splitEvenly(new Money(1000), 3).map((s) => s.cents)).toEqual([
      334, 333, 333,
    ]);
    // 1001 cents / 3 = 333 r2  ->  [334, 334, 333]
    expect(splitEvenly(new Money(1001), 3).map((s) => s.cents)).toEqual([
      334, 334, 333,
    ]);
  });

  it('handles a split across one pocket', () => {
    expect(splitEvenly(Money.rands(500), 1).map((s) => s.cents)).toEqual([
      50_000,
    ]);
  });

  it('splits zero into zeroes', () => {
    expect(splitEvenly(Money.zero, 4).map((s) => s.cents)).toEqual([0, 0, 0, 0]);
  });

  it('keeps the sign when the total is negative', () => {
    const shares = splitEvenly(new Money(-1000), 3);
    expect(shares.map((s) => s.cents)).toEqual([-334, -333, -333]);
    expect(Money.sum(shares).cents).toBe(-1000);
  });

  it('refuses to split across no pockets', () => {
    expect(() => splitEvenly(Money.rands(100), 0)).toThrow(RangeError);
    expect(() => splitEvenly(Money.rands(100), -1)).toThrow(RangeError);
  });

  it('never loses a cent across many divisors', () => {
    for (let count = 1; count <= 10; count++) {
      for (const cents of [1, 7, 99, 100, 165_000, 234_567]) {
        const shares = splitEvenly(new Money(cents), count);
        expect(Money.sum(shares).cents).toBe(cents);
        expect(shares).toHaveLength(count);
      }
    }
  });
});

describe('splitEvenlyAcross', () => {
  it('assigns shares in display order, not list order', () => {
    const pockets = [
      pocket('Third', { displayOrder: 3 }),
      pocket('First', { displayOrder: 1 }),
      pocket('Second', { displayOrder: 2 }),
    ];
    const result = splitEvenlyAcross(new Money(1000), pockets);
    expect(result.map((p) => p.name)).toEqual(['First', 'Second', 'Third']);
    // the spare cent lands on the pocket the student sees first
    expect(result.map((p) => p.allocated.cents)).toEqual([334, 333, 333]);
  });

  it('leaves the input list untouched', () => {
    const pockets = threePockets(0, 0, 0);
    const before = pockets.map((p) => p.allocated.cents);
    splitEvenlyAcross(Money.rands(900), pockets);
    expect(pockets.map((p) => p.allocated.cents)).toEqual(before);
  });

  it('produces a split that validates', () => {
    const pockets = splitEvenlyAcross(Money.rands(1650), threePockets(0, 0, 0));
    const result = validateAllocation({
      allowanceTotal: Money.rands(1650),
      pockets,
    });
    expect(result.isValid).toBe(true);
    expect(result.unallocated.isZero).toBe(true);
  });
});