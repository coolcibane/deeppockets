import { describe, expect, it } from 'vitest';

import { Money } from '../../domain/money';
import { RolloverPolicy } from '../../domain/models/enums';
import { SavingsGoal } from '../../domain/models/pocket';
import {
  POLICY_SEGMENTS,
  goalProgressLine,
  paydayLine,
  policySentence,
  templateSubLine,
} from './profileWords';

const LAPTOP = new SavingsGoal({
  goalId: 'g',
  name: 'Laptop',
  target: Money.rands(8000),
  saved: Money.rands(1500),
});

describe('policySentence', () => {
  it('names where a sweep lands', () => {
    expect(policySentence(RolloverPolicy.sweepToSavings, LAPTOP)).toContain('Laptop');
  });

  it('says a sweep with no goal stays put, because that is what the close does', () => {
    expect(policySentence(RolloverPolicy.sweepToSavings, null)).toContain('stays in this pocket');
  });

  it('has a segment for every policy', () => {
    expect(POLICY_SEGMENTS.map((s) => s.value).sort()).toEqual(Object.values(RolloverPolicy).sort());
  });
});

describe('templateSubLine', () => {
  it('leads with essential, and says retired over everything', () => {
    expect(
      templateSubLine({ policy: RolloverPolicy.reset, isEssential: true, retired: false })
    ).toBe('Essential · Starts fresh');
    expect(
      templateSubLine({ policy: RolloverPolicy.reset, isEssential: true, retired: true })
    ).toBe('Retired');
  });
});

describe('paydayLine', () => {
  it('names the next first Friday, not today’s', () => {
    // 20 September 2025; October's first Friday is the 3rd.
    expect(paydayLine(new Date(2025, 8, 20))).toBe('First Friday · next 3 October');
    // On payday itself, the next one is a month away.
    expect(paydayLine(new Date(2025, 9, 3))).toBe('First Friday · next 7 November');
  });
});

describe('goalProgressLine', () => {
  it('says how far there is to go', () => {
    expect(goalProgressLine(LAPTOP, null)).toBe(
      `of ${Money.rands(8000).format()} · ${Money.rands(6500).format()} to go`
    );
  });

  it('says reached once it is', () => {
    expect(goalProgressLine(LAPTOP, new Date())).toContain('Reached');
  });

  it('never gives a system goal a target it did not choose', () => {
    const pot = new SavingsGoal({
      goalId: 's',
      name: 'Carried over',
      target: Money.rands(50),
      saved: Money.rands(50),
      isSystem: true,
    });
    const line = goalProgressLine(pot, null);
    expect(line).not.toContain('of');
    expect(line).not.toContain('Reached');
  });
});
