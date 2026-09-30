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
  daysRemaining: 14,
  spentByDay: [],
  goalName: 'Laptop',
  dismissed: new Set(),
  ...over,
});

/**
 * A fourteen-day month, 5 to 18 September, with R700 in one pocket: on its
 * first day there are fourteen days to payday, counting that day, so the
 * daily amount is R50,00 — figures a person can check by hand. Seven days in,
 * "today" is the 12th, with seven days left: the 12th to the 18th.
 */
const shortMonth = new AllowancePeriod(new Date(2025, 8, 5), new Date(2025, 8, 18));
const R700 = [PocketBuilder.named('Everything').allocatedRands(700).spentRands(70).build()];
const week = (inputsOver: Partial<NudgeInputs>) =>
  nudgeFor(inputs({ pockets: R700, period: shortMonth, daysRemaining: 7, ...inputsOver }));

describe('FR13 nudges', () => {
  it('say nothing about a month with nothing worth saying', () => {
    expect(nudgeFor(inputs())).toBeNull();
  });

  it('notice a pocket ahead of the month while more than half of it is left', () => {
    const fast = PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(455).build();
    const nudge = nudgeFor(inputs({ pockets: [calm[0], fast], daysRemaining: 18 }));

    expect(nudge?.kind).toBe(NudgeKind.aheadOfMonth);
    expect(nudge?.title).toBe('Takeaways is ahead of the month');
    expect(nudge?.message).toBe('R45,00 left with 18 days to go. You can move money between pockets any time.');
    expect(nudge?.action).toBe('adjustSplit');
    // Past the middle of the month, a low pocket is ordinary.
    expect(nudgeFor(inputs({ pockets: [calm[0], fast], daysRemaining: 10 }))).toBeNull();
  });

  it('notice a steady week, with what is spare against the week’s plan', () => {
    // R10 a day for seven days. The week started at R50,00 a day, so the
    // plan was R350,00; R70,00 was spent; R280,00 is spare.
    const nudge = week({ spentByDay: Array(7).fill(Money.rands(10)) });

    expect(nudge?.kind).toBe(NudgeKind.steadyWeek);
    expect(nudge?.title).toBe('A steady week');
    expect(nudge?.message).toBe(
      "Seven days under your daily amount. That's R280,00 spare — at month end it could go to Laptop."
    );
    expect(nudge?.action).toBe('goals');
  });

  it('holds each day to its own daily amount, not today’s', () => {
    // R60 on the first day, when the day's amount was R50,00, then R1 a day.
    // Against today's amount (R634,00 over seven days, about R90,57) every
    // day would pass; against its own, the first day did not.
    expect(week({ spentByDay: [Money.rands(60), ...Array(6).fill(Money.rands(1))] })).toBeNull();
    // R50 exactly on the first day is under — the bar is "at most".
    expect(week({ spentByDay: [Money.rands(50), ...Array(6).fill(Money.rands(1))] })?.kind).toBe(
      NudgeKind.steadyWeek
    );
  });

  it('never keeps score: no "ahead", and a week spent exactly to plan says nothing', () => {
    const said = week({ spentByDay: Array(7).fill(Money.rands(10)) })!.message;
    expect(said).not.toMatch(/ahead|behind/i);
    // R50 every day is exactly each day's own amount: nothing spare, no nudge.
    expect(week({ spentByDay: Array(7).fill(Money.rands(50)) })).toBeNull();
  });

  it('do not praise a week of nothing logged, which may be a week of not using the app', () => {
    expect(week({ spentByDay: Array(7).fill(Money.zero) })).toBeNull();
  });

  it('wait until the month has seven whole days behind it', () => {
    expect(week({ spentByDay: Array(6).fill(Money.rands(10)) })).toBeNull();
  });

  it('notice money that will carry, near payday, and offer to save it', () => {
    const nudge = nudgeFor(inputs({ daysRemaining: 3 }));

    expect(nudge?.kind).toBe(NudgeKind.spareNearPayday);
    // R900 + R400 left, both carrying over.
    expect(nudge?.title).toBe('3 days to payday, R1 300,00 to spare');
    expect(nudge?.message).toBe(
      "Whatever is left carries into next month. If you'd rather save it, a pocket can sweep into Laptop instead."
    );
    expect(nudge?.action).toBe('pocketSettings');
  });

  it('count only what will carry near payday', () => {
    const sweeping = calm.map((p) => p.copyWith({ rolloverPolicy: RolloverPolicy.sweepToSavings }));
    expect(nudgeFor(inputs({ pockets: sweeping, daysRemaining: 2 }))).toBeNull();
  });

  it('say "a savings goal" when there is none to name', () => {
    expect(nudgeFor(inputs({ daysRemaining: 1, goalName: null }))?.message).toMatch(/a savings goal instead\.$/);
    expect(week({ spentByDay: Array(7).fill(Money.rands(10)), goalName: null })?.message).toMatch(
      /could go to a savings goal\.$/
    );
  });

  it('stay away for the day once put away, and let the next one through', () => {
    const fast = PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(455).build();
    const early = inputs({ pockets: [calm[0], fast], daysRemaining: 20, spentByDay: Array(8).fill(Money.rands(10)) });
    expect(nudgeFor(early)?.kind).toBe(NudgeKind.aheadOfMonth);
    expect(nudgeFor({ ...early, dismissed: new Set([NudgeKind.aheadOfMonth]) })?.kind).toBe(NudgeKind.steadyWeek);
  });

  it('never shame: no nudge says "overspent", "careful", "should" or "too much"', () => {
    const fast = PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(455).build();
    const said = [
      nudgeFor(inputs({ pockets: [calm[0], fast], daysRemaining: 18 })),
      week({ spentByDay: Array(7).fill(Money.rands(10)) }),
      nudgeFor(inputs({ daysRemaining: 3 })),
    ].map((n) => `${n?.title} ${n?.message}`);

    for (const text of said) expect(text).not.toMatch(/overspen|careful|should|too much|warning/i);
  });
});
