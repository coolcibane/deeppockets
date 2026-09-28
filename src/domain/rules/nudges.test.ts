import { describe, expect, it } from 'vitest';

import { AllowancePeriod } from '../dates';
import { Money } from '../money';
import { RolloverPolicy } from '../models/enums';
import { PocketBuilder } from '../testing/pocketFixtures';
import { NudgeKind, nudgeFor, type NudgeInputs } from './nudges';

/** A 28-day month. */
const period = new AllowancePeriod(new Date(2025, 8, 5), new Date(2025, 9, 2));

const calm = [
  PocketBuilder.named('Groceries').essential().allocatedRands(1400).spentRands(500).build(),
  PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(100).build(),
];

const inputs = (over: Partial<NudgeInputs> = {}): NudgeInputs => ({
  pockets: calm,
  period,
  dailyBudget: Money.rands(60),
  daysRemaining: 14,
  lastWeek: [],
  goalName: 'Laptop',
  dismissed: new Set(),
  ...over,
});

describe('FR13 nudges', () => {
  it('say nothing about a month with nothing worth saying', () => {
    expect(nudgeFor(inputs())).toBeNull();
  });

  it('notice a pocket ahead of the month while more than half of it is left', () => {
    const fast = PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(455).build();
    const nudge = nudgeFor(inputs({ pockets: [calm[0], fast], daysRemaining: 18 }));

    expect(nudge?.kind).toBe(NudgeKind.aheadOfMonth);
    expect(nudge?.title).toBe('Takeaways is ahead of the month');
    expect(nudge?.message).toBe(
      'R45,00 left with 18 days to go. A small move from a pocket with room now is easier than finding it later.'
    );
    expect(nudge?.action).toBe('adjustSplit');
    // Past the middle of the month, a low pocket is ordinary.
    expect(nudgeFor(inputs({ pockets: [calm[0], fast], daysRemaining: 10 }))).toBeNull();
  });

  it('notice a steady week, and what it could go to', () => {
    const nudge = nudgeFor(inputs({ lastWeek: Array(7).fill(Money.rands(40)) }));

    expect(nudge?.kind).toBe(NudgeKind.steadyWeek);
    // Seven days at R60 is R420; R280 spent; R140 ahead.
    expect(nudge?.message).toBe(
      "Seven days under your daily amount. You're R140,00 ahead — at month end that could go to Laptop."
    );
    expect(nudgeFor(inputs({ lastWeek: [...Array(6).fill(Money.rands(40)), Money.rands(61)] }))).toBeNull();
  });

  it('do not praise a week of nothing logged, which may be a week of not using the app', () => {
    expect(nudgeFor(inputs({ lastWeek: Array(7).fill(Money.zero) }))).toBeNull();
  });

  it('notice money that will carry, near payday, and offer to save it', () => {
    const nudge = nudgeFor(inputs({ daysRemaining: 3 }));

    expect(nudge?.kind).toBe(NudgeKind.spareNearPayday);
    // R900 + R400 left, both carrying over.
    expect(nudge?.title).toBe('3 days to payday, R1 300,00 to spare');
    expect(nudge?.message).toMatch(/sweep into Laptop instead\.$/);
  });

  it('count only what will carry near payday', () => {
    const sweeping = calm.map((p) => p.copyWith({ rolloverPolicy: RolloverPolicy.sweepToSavings }));
    expect(nudgeFor(inputs({ pockets: sweeping, daysRemaining: 2 }))).toBeNull();
  });

  it('say "a savings goal" when there is none to name', () => {
    expect(nudgeFor(inputs({ daysRemaining: 1, goalName: null }))?.message).toMatch(/a savings goal instead\.$/);
  });

  it('stay away for the day once put away, and let the next one through', () => {
    const fast = PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(455).build();
    const both = inputs({ pockets: [calm[0], fast], daysRemaining: 20, lastWeek: Array(7).fill(Money.rands(40)) });

    expect(nudgeFor(both)?.kind).toBe(NudgeKind.aheadOfMonth);
    expect(nudgeFor({ ...both, dismissed: new Set([NudgeKind.aheadOfMonth]) })?.kind).toBe(NudgeKind.steadyWeek);
  });

  it('never shame: no nudge says "overspent", "careful" or "should"', () => {
    const fast = PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(455).build();
    const said = [
      nudgeFor(inputs({ pockets: [calm[0], fast], daysRemaining: 18 })),
      nudgeFor(inputs({ lastWeek: Array(7).fill(Money.rands(40)) })),
      nudgeFor(inputs({ daysRemaining: 3 })),
    ].map((n) => `${n?.title} ${n?.message}`);

    for (const text of said) expect(text).not.toMatch(/overspen|careful|should|too much|warning/i);
  });
});
