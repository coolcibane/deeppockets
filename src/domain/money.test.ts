import { describe, it, expect } from 'vitest';
import { Money } from './money';

describe('Money construction', () => {
  it('rejects fractional cents', () => {
    expect(() => new Money(10.5)).toThrow(TypeError);
  });

  it('builds from rands', () => {
    expect(Money.fromRands(23.4).cents).toBe(2340);
    expect(Money.fromRands(0).cents).toBe(0);
  });

  it('builds from whole rands', () => {
    expect(Money.rands(1650).cents).toBe(165_000);
  });

  it('rounds half away from zero, not toward positive infinity', () => {
    expect(Money.fromRands(0.005).cents).toBe(1);
    expect(Money.fromRands(-0.005).cents).toBe(-1);
  });

  it('survives the classic float trap', () => {
    const total = Money.fromRands(0.1).add(Money.fromRands(0.2));
    expect(total.cents).toBe(30);
    expect(total.equals(Money.fromRands(0.3))).toBe(true);
  });
});

describe('Money.tryParse', () => {
  it('parses a plain decimal', () => {
    expect(Money.tryParse('2340.50')?.cents).toBe(234_050);
  });

  it('parses SA comma decimals and space grouping', () => {
    expect(Money.tryParse('2 340,50')?.cents).toBe(234_050);
  });

  it('parses a leading rand sign', () => {
    expect(Money.tryParse('R2 340,50')?.cents).toBe(234_050);
  });

  it('parses whole rands', () => {
    expect(Money.tryParse('2340')?.cents).toBe(234_000);
  });

  it('handles non-breaking and narrow spaces from mobile keyboards', () => {
    expect(Money.tryParse('2\u00A0340,50')?.cents).toBe(234_050);
    expect(Money.tryParse('2\u202F340,50')?.cents).toBe(234_050);
  });

  it('returns null for empty and partial input rather than throwing', () => {
    expect(Money.tryParse('')).toBeNull();
    expect(Money.tryParse('   ')).toBeNull();
    expect(Money.tryParse('abc')).toBeNull();
    expect(Money.tryParse('R')).toBeNull();
  });
});

describe('Money arithmetic', () => {
  it('adds and subtracts', () => {
    expect(new Money(500).add(new Money(250)).cents).toBe(750);
    expect(new Money(500).subtract(new Money(750)).cents).toBe(-250);
  });

  it('allows negative balances, because an overspend is real', () => {
    const pocket = Money.rands(100).subtract(Money.rands(150));
    expect(pocket.isNegative).toBe(true);
    expect(pocket.cents).toBe(-5000);
  });

  it('multiplies by a count', () => {
    expect(new Money(1999).multiply(3).cents).toBe(5997);
  });

  it('refuses fractional multipliers', () => {
    expect(() => new Money(1000).multiply(1.5)).toThrow(TypeError);
  });

  it('divides to the nearest cent', () => {
    expect(new Money(1000).dividedBy(3).cents).toBe(333);
  });

  it('refuses division by zero', () => {
    expect(() => new Money(1000).dividedBy(0)).toThrow(RangeError);
  });

  it('sums an empty list to zero', () => {
    expect(Money.sum([]).cents).toBe(0);
  });

  it('sums a list', () => {
    expect(Money.sum([new Money(100), new Money(250), new Money(5)]).cents).toBe(355);
  });
});

describe('Money comparison', () => {
  it('orders correctly', () => {
    const small = new Money(100);
    const large = new Money(500);
    expect(small.lt(large)).toBe(true);
    expect(large.gt(small)).toBe(true);
    expect(small.lte(new Money(100))).toBe(true);
    expect(small.gte(new Money(100))).toBe(true);
  });

  it('picks max and min', () => {
    expect(Money.max(new Money(100), new Money(500)).cents).toBe(500);
    expect(Money.min(new Money(100), new Money(500)).cents).toBe(100);
  });

  it('sorts via compareTo', () => {
    const amounts = [new Money(500), new Money(100), new Money(300)];
    amounts.sort((a, b) => a.compareTo(b));
    expect(amounts.map((m) => m.cents)).toEqual([100, 300, 500]);
  });
});

describe('Money.ratioTo', () => {
  it('returns a proportion', () => {
    expect(new Money(2500).ratioTo(new Money(10_000))).toBe(0.25);
  });

  it('returns zero rather than dividing by zero', () => {
    expect(new Money(2500).ratioTo(Money.zero)).toBe(0);
  });
});

describe('Money.format', () => {
  it('uses a comma decimal and space grouping', () => {
    expect(new Money(234_050).format()).toBe('R2 340,50');
  });

  it('pads the cents', () => {
    expect(new Money(100_005).format()).toBe('R1 000,05');
  });

  it('formats small amounts without a group separator', () => {
    expect(new Money(1999).format()).toBe('R19,99');
  });

  it('formats zero', () => {
    expect(Money.zero.format()).toBe('R0,00');
  });

  it('prefixes the minus before the R', () => {
    expect(new Money(-234_050).format()).toBe('-R2 340,50');
  });

  it('rounds rather than truncates when hiding cents', () => {
    expect(new Money(9960).format({ showCents: false })).toBe('R100');
    expect(new Money(9940).format({ showCents: false })).toBe('R99');
  });

  it('formats a realistic NSFAS allowance', () => {
    expect(Money.rands(1650).format({ showCents: false })).toBe('R1 650');
  });

  it('groups into millions correctly', () => {
    expect(new Money(123_456_789).format()).toBe('R1 234 567,89');
  });
});

describe('Money helpers', () => {
  it('truncates toward zero for wholeRands', () => {
    expect(new Money(19_999).wholeRands).toBe(199);
    expect(new Money(-19_999).wholeRands).toBe(-199);
  });

  it('reports state', () => {
    expect(Money.zero.isZero).toBe(true);
    expect(new Money(1).isPositive).toBe(true);
    expect(new Money(-1).isNegative).toBe(true);
  });

  it('serialises to cents for the database', () => {
    expect(JSON.stringify({ amount: new Money(234_050) })).toBe('{"amount":234050}');
  });
});