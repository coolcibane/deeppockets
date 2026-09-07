import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { PocketHealth } from '../models/pocketHealth';
import { PocketBuilder, mockupMonth } from '../testing/pocketFixtures';
import {
  baseOf,
  calculatePocket,
  fractionOf,
  healthOf,
  isLocked,
  remainingIn,
} from './pocketCalculations';

/** T-26 .. T-39 — the pocket calculations (Step 6, FR-05). */

describe('remaining and fraction', () => {
  it('T-26 remaining is allocated plus carried in, less spent', () => {
    const pocket = PocketBuilder.named('Groceries')
      .allocatedRands(1400)
      .carriedInRands(120)
      .spentRands(880)
      .build();

    expect(remainingIn(pocket)).toEqual(Money.rands(640));
    expect(baseOf(pocket)).toEqual(Money.rands(1520));
  });

  it('T-27 carried-in money counts towards the fraction', () => {
    // Without the carry-in this pocket would read as 10% left and lock; with
    // it, it is comfortably normal. The base has to include both.
    const pocket = PocketBuilder.named('Data')
      .essential()
      .allocatedRands(100)
      .carriedInRands(300)
      .spentRands(90)
      .build();

    expect(fractionOf(pocket)).toBeCloseTo(0.775, 4);
    expect(healthOf(pocket)).toBe(PocketHealth.normal);
  });
});

describe('FR-05 thresholds', () => {
  it('T-28 exactly 25% remaining is NORMAL, not MODERATE', () => {
    // The boundary is strictly less-than. This is the case a marker checks.
    const pocket = PocketBuilder.named('Transport')
      .allocatedRands(600)
      .withFractionRemaining(0.25)
      .build();

    expect(fractionOf(pocket)).toBe(0.25);
    expect(healthOf(pocket)).toBe(PocketHealth.normal);
  });

  it('T-29 a hair under 25% is MODERATE', () => {
    const pocket = PocketBuilder.named('Transport')
      .allocatedRands(600)
      .spent(Money.rands(600).subtract(new Money(14999))) // R149,99 left of R600
      .build();

    expect(fractionOf(pocket)).toBeLessThan(0.25);
    expect(healthOf(pocket)).toBe(PocketHealth.moderate);
  });

  it('T-30 exactly 10% remaining is MODERATE, not ACUTE', () => {
    const pocket = PocketBuilder.named('Data')
      .allocatedRands(350)
      .withFractionRemaining(0.1)
      .build();

    expect(fractionOf(pocket)).toBe(0.1);
    expect(healthOf(pocket)).toBe(PocketHealth.moderate);
  });

  it('T-31 a hair under 10% is ACUTE', () => {
    const pocket = PocketBuilder.named('Data')
      .allocatedRands(350)
      .spent(Money.rands(350).subtract(new Money(3499))) // R34,99 left of R350
      .build();

    expect(fractionOf(pocket)).toBeLessThan(0.1);
    expect(healthOf(pocket)).toBe(PocketHealth.acute);
  });

  it('T-32 exactly nothing left is SETTLED', () => {
    const pocket = PocketBuilder.named('Rent')
      .allocatedRands(2800)
      .spentRands(2800)
      .build();

    expect(fractionOf(pocket)).toBe(0);
    expect(healthOf(pocket)).toBe(PocketHealth.settled);
  });
});

describe('guards', () => {
  it('T-33 a zero-allocation pocket is SETTLED, not a division by zero', () => {
    const pocket = PocketBuilder.named('Social').build();

    expect(baseOf(pocket)).toEqual(Money.zero);
    expect(fractionOf(pocket)).toBe(0);
    expect(Number.isNaN(fractionOf(pocket))).toBe(false);
    expect(healthOf(pocket)).toBe(PocketHealth.settled);
  });

  it('T-34 a zero-allocation essential pocket does not lock', () => {
    // A pocket the student has not funded yet must not refuse spend — it is
    // unconfigured, not in trouble.
    const pocket = PocketBuilder.named('Health').essential().build();

    expect(isLocked(pocket)).toBe(false);
  });

  it('T-35 an overspent pocket goes negative and is SETTLED', () => {
    const pocket = PocketBuilder.named('Takeaways')
      .allocatedRands(500)
      .spentRands(640)
      .build();

    const calculation = calculatePocket(pocket);
    expect(calculation.remaining).toEqual(Money.rands(-140));
    expect(calculation.remaining.isNegative).toBe(true);
    expect(calculation.fraction).toBeLessThan(0);
    expect(calculation.health).toBe(PocketHealth.settled);
    expect(calculation.isOverspent).toBe(true);
    // The bar fills rather than running off the end of the row.
    expect(calculation.spentFraction).toBe(1);
  });
});

describe('the isolation rule', () => {
  it('T-36 an essential pocket in the acute state is locked', () => {
    const pocket = PocketBuilder.named('Data & airtime')
      .essential()
      .allocatedRands(350)
      .spentRands(350)
      .build();

    // At its limit: settled, not acute — and settled essential pockets lock
    // through the acute band on the way down. Check the acute band directly.
    const acute = PocketBuilder.named('Data & airtime')
      .essential()
      .allocatedRands(350)
      .spent(Money.rands(350).subtract(new Money(2000))) // R20 left of R350
      .build();

    expect(healthOf(acute)).toBe(PocketHealth.acute);
    expect(isLocked(acute)).toBe(true);
    expect(healthOf(pocket)).toBe(PocketHealth.settled);
  });

  it('T-37 a non-essential pocket is never locked, however deep in the red', () => {
    const pocket = PocketBuilder.named('Takeaways & fun')
      .allocatedRands(500)
      .spentRands(2000)
      .build();

    expect(isLocked(pocket)).toBe(false);
  });

  it('T-38 essential is per template, including on an invented pocket', () => {
    // The student decided their stokvel contribution is essential. Nothing
    // about the pocket came from the catalogue.
    const invented = PocketBuilder.named('Stokvel', { templateId: 'tpl-custom' })
      .essential()
      .allocatedRands(400)
      .spent(Money.rands(400).subtract(new Money(1000)))
      .build();

    expect(healthOf(invented)).toBe(PocketHealth.acute);
    expect(isLocked(invented)).toBe(true);
  });
});

describe('the mockup month', () => {
  it('T-39 reproduces the states shown in the approved design', () => {
    const pockets = new Map(mockupMonth().map((p) => [p.name, p]));

    expect(healthOf(pockets.get('Rent & res')!)).toBe(PocketHealth.settled);
    expect(healthOf(pockets.get('Groceries')!)).toBe(PocketHealth.normal);
    expect(healthOf(pockets.get('Transport')!)).toBe(PocketHealth.moderate);
    expect(healthOf(pockets.get('Data & airtime')!)).toBe(PocketHealth.settled);
    expect(healthOf(pockets.get('Printing & books')!)).toBe(PocketHealth.normal);
    expect(healthOf(pockets.get('Toiletries')!)).toBe(PocketHealth.normal);
    expect(healthOf(pockets.get('Takeaways & fun')!)).toBe(PocketHealth.normal);
  });
});
