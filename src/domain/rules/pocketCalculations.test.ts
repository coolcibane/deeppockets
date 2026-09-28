import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { PocketHealth } from '../models/pocketHealth';
import { PocketBuilder, mockupMonth } from '../testing/pocketFixtures';
import {
  baseOf,
  calculatePocket,
  calculateTotal,
  fractionOf,
  essentialsAtRisk,
  healthOf,
  isLockedIn,
  isOver,
  isUnfunded,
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
    // it, it is comfortably healthy. The base has to include both.
    const pocket = PocketBuilder.named('Data')
      .essential()
      .allocatedRands(100)
      .carriedInRands(300)
      .spentRands(90)
      .build();

    expect(fractionOf(pocket)).toBeCloseTo(0.775, 4);
    expect(healthOf(pocket)).toBe(PocketHealth.healthy);
  });
});

describe('FR-05 thresholds', () => {
  it('T-28 exactly 25% remaining is HEALTHY, not CAUTION', () => {
    // The boundary is strictly less-than. This is the case a marker checks.
    const pocket = PocketBuilder.named('Transport')
      .allocatedRands(600)
      .withFractionRemaining(0.25)
      .build();

    expect(fractionOf(pocket)).toBe(0.25);
    expect(healthOf(pocket)).toBe(PocketHealth.healthy);
  });

  it('T-29 a hair under 25% is CAUTION', () => {
    const pocket = PocketBuilder.named('Transport')
      .allocatedRands(600)
      .spent(Money.rands(600).subtract(new Money(14999))) // R149,99 left of R600
      .build();

    expect(fractionOf(pocket)).toBeLessThan(0.25);
    expect(healthOf(pocket)).toBe(PocketHealth.caution);
  });

  it('T-30 exactly 10% remaining is CAUTION, not WARNING', () => {
    const pocket = PocketBuilder.named('Data')
      .allocatedRands(350)
      .withFractionRemaining(0.1)
      .build();

    expect(fractionOf(pocket)).toBe(0.1);
    expect(healthOf(pocket)).toBe(PocketHealth.caution);
  });

  it('T-31 a hair under 10% is WARNING', () => {
    const pocket = PocketBuilder.named('Data')
      .allocatedRands(350)
      .spent(Money.rands(350).subtract(new Money(3499))) // R34,99 left of R350
      .build();

    expect(fractionOf(pocket)).toBeLessThan(0.1);
    expect(healthOf(pocket)).toBe(PocketHealth.warning);
  });

  it('T-32 exactly nothing left is CRITICAL, and neither over nor unfunded', () => {
    const pocket = PocketBuilder.named('Rent')
      .allocatedRands(2800)
      .spentRands(2800)
      .build();

    expect(fractionOf(pocket)).toBe(0);
    expect(healthOf(pocket)).toBe(PocketHealth.critical);
    expect(isOver(pocket)).toBe(false);
    expect(isUnfunded(pocket)).toBe(false);
  });
});

describe('guards', () => {
  it('T-33 a zero-allocation pocket is UNFUNDED, not a division by zero', () => {
    const pocket = PocketBuilder.named('Social').build();

    expect(baseOf(pocket)).toEqual(Money.zero);
    expect(fractionOf(pocket)).toBe(0);
    expect(Number.isNaN(fractionOf(pocket))).toBe(false);
    expect(isUnfunded(pocket)).toBe(true);
    expect(isOver(pocket)).toBe(false);
    // Critical by the bands, because it holds nothing; `unfunded` is what a
    // screen reads first.
    expect(healthOf(pocket)).toBe(PocketHealth.critical);
  });

  it('T-34 an unfunded essential pocket is not at risk, so it locks nothing', () => {
    // A pocket the student has not funded yet is unconfigured, not in trouble:
    // it has no budget to be a tenth of.
    const pocket = PocketBuilder.named('Health').essential().build();
    const fun = PocketBuilder.named('Takeaways').allocatedRands(500).build();

    expect(essentialsAtRisk([pocket, fun])).toEqual([]);
    expect(isLockedIn(fun, [pocket, fun])).toBe(false);
  });

  it('T-35 an overspent pocket goes negative, is CRITICAL and is OVER', () => {
    const pocket = PocketBuilder.named('Takeaways')
      .allocatedRands(500)
      .spentRands(640)
      .build();

    const calculation = calculatePocket(pocket);
    expect(calculation.remaining).toEqual(Money.rands(-140));
    expect(calculation.remaining.isNegative).toBe(true);
    expect(calculation.fraction).toBeLessThan(0);
    expect(calculation.health).toBe(PocketHealth.critical);
    expect(calculation.over).toBe(true);
    expect(calculation.unfunded).toBe(false);
    expect(calculation.overspend).toEqual(Money.rands(140));
    // The bar fills rather than running off the end of the row.
    expect(calculation.spentFraction).toBe(1);
  });

  it('never funded, spent to zero and overspent are three different answers', () => {
    const unfunded = calculatePocket(PocketBuilder.named('Coffee').build());
    const spentOut = calculatePocket(
      PocketBuilder.named('Rent').allocatedRands(2800).spentRands(2800).build()
    );
    const over = calculatePocket(
      PocketBuilder.named('Takeaways').allocatedRands(500).spentRands(640).build()
    );

    expect([unfunded.unfunded, unfunded.over, unfunded.spentOut]).toEqual([true, false, false]);
    expect([spentOut.unfunded, spentOut.over, spentOut.spentOut]).toEqual([false, false, true]);
    expect([over.unfunded, over.over, over.spentOut]).toEqual([false, true, false]);

    // All three sit at zero, which is why `level` alone cannot tell a screen
    // what to draw and each state needs its own flag. The meter reads the
    // flags; see `Meter` and `decided.spentOutMeter`.
    for (const calculation of [unfunded, spentOut, over]) {
      expect(calculation.level).toBe(0);
      expect(calculation.health).toBe(PocketHealth.critical);
    }
  });

  it('a pocket with money left is not spent out, however little is left', () => {
    // One cent short of spent out. The flag is exact, not a threshold — the
    // meter fills only when there is genuinely nothing left.
    const calculation = calculatePocket(
      PocketBuilder.named('Data').allocatedRands(300).spent(new Money(29_999)).build()
    );

    expect(calculation.spentOut).toBe(false);
    expect(calculation.remaining).toEqual(new Money(1));
  });

  it('spending from a pocket that was never funded is over, not unfunded', () => {
    // The overspend is the fact worth showing; "nothing budgeted yet" would
    // hide it.
    const calculation = calculatePocket(
      PocketBuilder.named('Coffee').spentRands(35).build()
    );

    expect(calculation.over).toBe(true);
    expect(calculation.unfunded).toBe(false);
    expect(calculation.overspend).toEqual(Money.rands(35));
  });

  it('the meter level is the share left, clamped to 0..1', () => {
    const calculation = calculatePocket(
      PocketBuilder.named('Groceries').allocatedRands(1000).spentRands(250).build()
    );

    expect(calculation.level).toBe(0.75);
    expect(calculation.overspend).toEqual(Money.zero);
  });
});

describe('the isolation rule (FR5, as the deck states it)', () => {
  /** An essential pocket in the warning band: R20 left of R350. */
  const lowEssential = PocketBuilder.named('Data & airtime', { templateId: 'tpl-data' })
    .essential()
    .allocatedRands(350)
    .spent(Money.rands(350).subtract(new Money(2000)))
    .build();
  const healthyEssential = PocketBuilder.named('Groceries', { templateId: 'tpl-groc' })
    .essential()
    .allocatedRands(1400)
    .spentRands(880)
    .build();
  const takeaways = PocketBuilder.named('Takeaways & fun', { templateId: 'tpl-fun' })
    .allocatedRands(500)
    .spentRands(100)
    .build();

  it('T-36 an essential pocket under a tenth locks every non-essential pocket', () => {
    const month = [lowEssential, healthyEssential, takeaways];

    expect(healthOf(lowEssential)).toBe(PocketHealth.warning);
    expect(essentialsAtRisk(month).map((p) => p.name)).toEqual(['Data & airtime']);
    expect(isLockedIn(takeaways, month)).toBe(true);
  });

  it('T-37 essential pockets are never locked, including the one at risk', () => {
    const month = [lowEssential, healthyEssential, takeaways];

    expect(isLockedIn(lowEssential, month)).toBe(false);
    expect(isLockedIn(healthyEssential, month)).toBe(false);
  });

  it('T-38 spent out or over counts as under a tenth — the lock does not lift at zero', () => {
    const spentOut = PocketBuilder.named('Rent', { templateId: 'tpl-rent' })
      .essential()
      .allocatedRands(2800)
      .spentRands(2800)
      .build();
    const over = PocketBuilder.named('Transport', { templateId: 'tpl-trans' })
      .essential()
      .allocatedRands(600)
      .spentRands(650)
      .build();

    expect(healthOf(spentOut)).toBe(PocketHealth.critical);
    expect(isLockedIn(takeaways, [spentOut, takeaways])).toBe(true);
    expect(isLockedIn(takeaways, [over, takeaways])).toBe(true);
  });

  it('T-38a the lock lifts by itself once no essential pocket is under a tenth', () => {
    // Exactly a tenth is caution, not warning: the boundary is strict.
    const toppedUp = lowEssential.copyWith({ spent: Money.rands(315) });

    expect(isLockedIn(takeaways, [toppedUp, healthyEssential, takeaways])).toBe(false);
    expect(isLockedIn(takeaways, [healthyEssential, takeaways])).toBe(false);
  });

  it('T-38b a non-essential pocket deep in the red locks nothing', () => {
    const broke = PocketBuilder.named('Takeaways & fun', { templateId: 'tpl-fun' })
      .allocatedRands(500)
      .spentRands(2000)
      .build();
    const printing = PocketBuilder.named('Printing', { templateId: 'tpl-print' })
      .allocatedRands(450)
      .spentRands(150)
      .build();

    expect(essentialsAtRisk([healthyEssential, broke, printing])).toEqual([]);
    expect(isLockedIn(printing, [healthyEssential, broke, printing])).toBe(false);
  });

  it('T-38c essential is per template, including on an invented pocket', () => {
    // The student decided their stokvel contribution is essential. Nothing
    // about the pocket came from the catalogue.
    const invented = PocketBuilder.named('Stokvel', { templateId: 'tpl-custom' })
      .essential()
      .allocatedRands(400)
      .spent(Money.rands(400).subtract(new Money(1000)))
      .build();

    expect(healthOf(invented)).toBe(PocketHealth.warning);
    expect(isLockedIn(takeaways, [invented, takeaways])).toBe(true);
  });
});

describe('the mockup month', () => {
  it('T-39 reproduces the states shown in the approved design', () => {
    const pockets = new Map(mockupMonth().map((p) => [p.name, p]));

    expect(healthOf(pockets.get('Rent & res')!)).toBe(PocketHealth.critical);
    expect(healthOf(pockets.get('Groceries')!)).toBe(PocketHealth.healthy);
    expect(healthOf(pockets.get('Transport')!)).toBe(PocketHealth.caution);
    expect(healthOf(pockets.get('Data & airtime')!)).toBe(PocketHealth.critical);
    expect(healthOf(pockets.get('Printing & books')!)).toBe(PocketHealth.healthy);
    expect(healthOf(pockets.get('Toiletries')!)).toBe(PocketHealth.healthy);
    expect(healthOf(pockets.get('Takeaways & fun')!)).toBe(PocketHealth.healthy);
  });
});

describe('calculateTotal — the period as a whole (§7.1 hero)', () => {
  it('sums the figures and ranks them by the same thresholds', () => {
    const total = calculateTotal([
      PocketBuilder.named('Rent').allocatedRands(2800).spentRands(2800).build(),
      PocketBuilder.named('Groceries').allocatedRands(1400).spentRands(880).build(),
      PocketBuilder.named('Transport').allocatedRands(600).carriedInRands(200).spentRands(465).build(),
    ]);

    // Base 5 000, spent 4 145, so 855 left — 17.1%, under a quarter.
    expect(total.base).toEqual(Money.rands(5000));
    expect(total.remaining).toEqual(Money.rands(855));
    expect(total.health).toBe(PocketHealth.caution);
    expect(total.over).toBe(false);
    expect(total.unfunded).toBe(false);
  });

  it('agrees with the rows beneath it at a boundary', () => {
    // Exactly a quarter left is healthy for a pocket (§2.4); it must be
    // healthy for the period too, or the hero and its rows would disagree.
    const pockets = [
      PocketBuilder.named('A').allocatedRands(1000).spentRands(750).build(),
      PocketBuilder.named('B').allocatedRands(1000).spentRands(750).build(),
    ];

    expect(pockets.map(healthOf)).toEqual([PocketHealth.healthy, PocketHealth.healthy]);
    expect(calculateTotal(pockets).health).toBe(PocketHealth.healthy);
  });

  it('is over when the period as a whole is, even if only one pocket is', () => {
    const total = calculateTotal([
      PocketBuilder.named('Fun').allocatedRands(100).spentRands(400).build(),
      PocketBuilder.named('Books').allocatedRands(200).spentRands(50).build(),
    ]);

    expect(total.over).toBe(true);
    expect(total.overspend).toEqual(Money.rands(150));
    expect(total.health).toBe(PocketHealth.critical);
  });

  it('is unfunded before anything has been allocated — the state onboarding leaves', () => {
    const total = calculateTotal([
      PocketBuilder.named('Rent').build(),
      PocketBuilder.named('Groceries').build(),
    ]);

    expect(total.unfunded).toBe(true);
    expect(total.level).toBe(0);
    expect(total.remaining).toEqual(Money.zero);
  });

  it('holds for a student with no pockets at all', () => {
    const total = calculateTotal([]);

    expect(total.unfunded).toBe(true);
    expect(total.base).toEqual(Money.zero);
    expect(total.over).toBe(false);
  });

  it('ranks a period in the warning band by the same threshold', () => {
    const total = calculateTotal([
      PocketBuilder.named('Data').essential().allocatedRands(350).spentRands(340).build(),
    ]);

    expect(total.health).toBe(PocketHealth.warning);
  });
});
