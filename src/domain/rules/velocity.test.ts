import { describe, it, expect } from 'vitest';
import { AllowancePeriod } from '../dates';
import { Money } from '../money';
import { PocketBuilder, mockupMonth } from '../testing/pocketFixtures';
import { allowanceRemainingOf, calculateVelocity, dailyBudgetFor, perDayUntilPayday } from './velocity';

/** T-40 .. T-49 — spend velocity (Step 6). */

// 5 September 2025 is a Friday; the period runs to 2 October, 28 days.
const period = new AllowancePeriod(new Date(2025, 8, 5), new Date(2025, 9, 2));

it('T-40 allowance remaining is the sum of every pocket remaining', () => {
  // The mockup month: R6 400 allocated, R5 180 spent, R1 220 left.
  expect(allowanceRemainingOf(mockupMonth())).toEqual(Money.rands(1220));
});

it('T-41 the daily budget divides by real days, never by 30', () => {
  const snapshot = calculateVelocity({
    pockets: mockupMonth(),
    period,
    asOf: new Date(2025, 8, 20),
  });

  // 20 September to 2 October, both counted, is 13 days; payday is Friday 3
  // October. (12 until 2026-09-30, when today was not counted.)
  expect(snapshot.daysRemaining).toBe(13);
  expect(snapshot.dailyBudget).toEqual(Money.rands(1220).dividedBy(13));
  // A 30-day assumption would have understated this by R81 a day.
  expect(snapshot.dailyBudget).not.toEqual(Money.rands(1220).dividedBy(30));
});

it('T-42 the burn rate divides by days elapsed, inclusive of today', () => {
  const snapshot = calculateVelocity({
    pockets: mockupMonth(),
    period,
    asOf: new Date(2025, 8, 20),
  });

  expect(snapshot.daysElapsed).toBe(16);
  expect(snapshot.spentSoFar).toEqual(Money.rands(5180));
  expect(snapshot.burnRate).toEqual(Money.rands(5180).dividedBy(16));
});

it('T-43 projected shortfall goes negative when the money runs out early', () => {
  // Burning R323,75 a day with R1 220 left and 13 days to go: the projection
  // is R4 208,75 of spend against R1 220 of money.
  const snapshot = calculateVelocity({
    pockets: mockupMonth(),
    period,
    asOf: new Date(2025, 8, 20),
  });

  expect(snapshot.willRunShort).toBe(true);
  expect(snapshot.projectedShortfall.isNegative).toBe(true);
  expect(snapshot.projectedShortfall).toEqual(
    snapshot.allowanceRemaining.subtract(snapshot.projectedSpend)
  );
});

it('T-44 a student spending under budget shows a positive shortfall', () => {
  const frugal = [
    PocketBuilder.named('Groceries').allocatedRands(1400).spentRands(200).build(),
    PocketBuilder.named('Transport').allocatedRands(600).spentRands(100).build(),
    PocketBuilder.named('Data').allocatedRands(350).spentRands(50).build(),
  ];

  const snapshot = calculateVelocity({
    pockets: frugal,
    period,
    asOf: new Date(2025, 8, 20),
  });

  expect(snapshot.willRunShort).toBe(false);
  expect(snapshot.projectedShortfall.isNegative).toBe(false);
});

it('T-45 the last day of a period divides by one, not zero', () => {
  const snapshot = calculateVelocity({
    pockets: mockupMonth(),
    period,
    asOf: new Date(2025, 9, 2),
  });

  expect(snapshot.daysRemaining).toBe(1);
  expect(snapshot.dailyBudget).toEqual(Money.rands(1220));
  expect(Number.isFinite(snapshot.dailyBudget.cents)).toBe(true);
});

it('T-46 the first day of a period divides by one, not zero', () => {
  const snapshot = calculateVelocity({
    pockets: mockupMonth(),
    period,
    asOf: new Date(2025, 8, 5),
  });

  expect(snapshot.daysElapsed).toBe(1);
  expect(snapshot.burnRate).toEqual(Money.rands(5180));
});

it('T-47 a period with nothing spent has a zero burn rate', () => {
  const untouched = [
    PocketBuilder.named('Groceries').allocatedRands(1400).build(),
    PocketBuilder.named('Transport').allocatedRands(600).build(),
    PocketBuilder.named('Data').allocatedRands(350).build(),
  ];

  const snapshot = calculateVelocity({
    pockets: untouched,
    period,
    asOf: new Date(2025, 8, 5),
  });

  expect(snapshot.burnRate).toEqual(Money.zero);
  expect(snapshot.willRunShort).toBe(false);
  expect(snapshot.runsOutOn(period, new Date(2025, 8, 5))).toBeNull();
});

it('T-48 the run-out date is projected from the burn rate', () => {
  const snapshot = calculateVelocity({
    pockets: mockupMonth(),
    period,
    asOf: new Date(2025, 8, 20),
  });

  const runsOut = snapshot.runsOutOn(period, new Date(2025, 8, 20));
  expect(runsOut).not.toBeNull();
  // R1 220 left at R323,75 a day is three more days.
  expect(runsOut).toEqual(new Date(2025, 8, 23));
  expect(runsOut!.getTime()).toBeLessThan(period.end.getTime());
});

it('T-49 an empty pocket list is a zero snapshot, not a crash', () => {
  const snapshot = calculateVelocity({
    pockets: [],
    period,
    asOf: new Date(2025, 8, 20),
  });

  expect(snapshot.allowanceRemaining).toEqual(Money.zero);
  expect(snapshot.dailyBudget).toEqual(Money.zero);
  expect(snapshot.burnRate).toEqual(Money.zero);
  expect(snapshot.projectedShortfall).toEqual(Money.zero);
});

it('T-45a R700 over 14 days is R50,00 a day from the first day to the last', () => {
  // Fourteen days to payday counting today: 19 September to 2 October, and
  // payday is Friday 3 October. R50 is spent each day.
  for (let spentDays = 0; spentDays < 14; spentDays++) {
    const today = new Date(2025, 8, 19 + spentDays);
    const pockets = [PocketBuilder.named('Everything').allocatedRands(700).spentRands(50 * spentDays).build()];
    const snapshot = calculateVelocity({ pockets, period, asOf: today });

    expect(snapshot.daysRemaining).toBe(14 - spentDays);
    expect(snapshot.dailyBudget).toEqual(Money.rands(50));
    expect(perDayUntilPayday(snapshot.allowanceRemaining, snapshot.daysRemaining)).toEqual(Money.rands(50));
  }
  // The last day: one day left, so the whole balance is that day's.
  const lastDay = calculateVelocity({
    pockets: [PocketBuilder.named('Everything').allocatedRands(700).spentRands(650).build()],
    period,
    asOf: new Date(2025, 9, 2),
  });
  expect(lastDay.daysRemaining).toBe(1);
  expect(lastDay.dailyBudget).toEqual(lastDay.allowanceRemaining);
});

describe('perDayUntilPayday (the hero\'s Per day, §7.1)', () => {
  it('divides what is left by the days to payday', () => {
    expect(perDayUntilPayday(new Money(300000), 12).cents).toBe(25000);
  });

  it('floors the cents where dailyBudgetFor rounds them', () => {
    // R1 000,01 over 3 days is 333,3366… a day.
    expect(perDayUntilPayday(new Money(100001), 3).cents).toBe(33333);
    expect(dailyBudgetFor(new Money(100001), 3).cents).toBe(33334);
  });

  it('never says more is there than is, over a whole range', () => {
    for (let cents = 0; cents <= 5000; cents += 7) {
      for (const days of [1, 2, 3, 7, 12, 28, 35]) {
        const perDay = perDayUntilPayday(new Money(cents), days).cents;
        expect(perDay * days).toBeLessThanOrEqual(cents);
        expect((perDay + 1) * days).toBeGreaterThan(cents);
      }
    }
  });

  it('is nothing a day when nothing is left, and never a debt a day', () => {
    expect(perDayUntilPayday(Money.zero, 9).cents).toBe(0);
    expect(perDayUntilPayday(new Money(-12040), 9).cents).toBe(0);
  });
});
