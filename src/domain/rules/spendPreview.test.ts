import { describe, expect, it } from 'vitest';

import { AllowancePeriod, daysRemainingIn } from '../dates';
import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { PocketBuilder } from '../testing/pocketFixtures';
import { calculatePocket } from './pocketCalculations';
import { previewSpend } from './spendPreview';
import { allowanceRemainingOf, dailyBudgetFor, perDayUntilPayday } from './velocity';

// October 2026, seen on the 28th: nine days to payday, the 28th to 5 November counted.
const period = new AllowancePeriod(new Date(2026, 9, 2), new Date(2026, 10, 5));
const asOf = new Date(2026, 9, 28, 12, 0);

const pocket = (name: string, allocated: number, spent: number, essential = false) =>
  PocketBuilder.named(name).allocatedRands(allocated).spentRands(spent).essential(essential).build();

function month({
  groceries = [1000, 400] as [number, number],
  transport = [500, 0] as [number, number],
  social = [200, 80] as [number, number],
  takeaways = [300, 0] as [number, number],
} = {}): Pocket[] {
  return [
    pocket('Groceries', ...groceries, true),
    pocket('Transport', ...transport, true),
    pocket('Social', ...social),
    pocket('Takeaways', ...takeaways),
  ];
}

const named = (pockets: Pocket[], name: string) => pockets.find((entry) => entry.name === name)!;
const preview = (pockets: Pocket[], name: string, rands: number) =>
  previewSpend({ pocket: named(pockets, name), amount: Money.rands(rands), allPockets: pockets, period, asOf });

describe('previewSpend (§7.27, §7.33)', () => {
  it('draws nothing for no amount, or no pocket', () => {
    const pockets = month();
    expect(previewSpend({ pocket: named(pockets, 'Social'), amount: Money.zero, allPockets: pockets, period, asOf })).toBeNull();
    expect(previewSpend({ pocket: null, amount: Money.rands(20), allPockets: pockets, period, asOf })).toBeNull();
  });

  it('shows the pocket before and after, and nothing to warn about, for a spend that fits', () => {
    const result = preview(month(), 'Social', 80)!;
    expect(result.alert).toBeNull();
    expect(result.atRisk).toBeNull();
    expect(result.pocket.name).toBe('Social');
    expect(result.pocket.before.cents).toBe(12000);
    expect(result.pocket.after.cents).toBe(4000);
    expect(calculatePocket(result.pocket.afterPocket).remaining.cents).toBe(4000);
  });

  it('gives per day before and after with the hero\'s own floored rule', () => {
    const pockets = month();
    const days = daysRemainingIn(period, asOf);
    const result = preview(pockets, 'Social', 80)!;
    // R1 520,00 over 9 days is R168,888…: floored to R168,88, where dailyBudgetFor rounds to R168,89.
    expect(result.perDay.before.cents).toBe(16888);
    expect(dailyBudgetFor(allowanceRemainingOf(pockets), days).cents).toBe(16889);
    expect(result.perDay.before).toEqual(perDayUntilPayday(allowanceRemainingOf(pockets), days));
    expect(result.perDay.after.cents).toBe(Math.floor(144000 / days));
  });

  it('asks where the rest comes from, naming the shortfall, when the spend is more than the pocket has', () => {
    const result = preview(month(), 'Social', 200)!;
    expect(result.alert).toEqual({
      kind: 'transfer',
      pocketName: 'Social',
      shortfall: Money.rands(80),
      hasNoSources: false,
    });
    // The after figure stops at nothing; the alert carries the difference.
    expect(result.pocket.after.cents).toBe(0);
    // The transfer leaves the pocket at exactly nothing: spent out, not over.
    const after = calculatePocket(result.pocket.afterPocket);
    expect(after.spentOut).toBe(true);
    expect(after.over).toBe(false);
    // What the month loses is the spend; the transfer moves money, it does not spend it.
    expect(result.perDay.after.cents).toBe(Math.floor((152000 - 20000) / 9));
  });

  it('says when no other pocket can cover it', () => {
    // Everything else under a quarter, so no healthy pocket has surplus to give.
    const pockets = month({ groceries: [1000, 800], transport: [500, 400], takeaways: [300, 240] });
    expect(preview(pockets, 'Social', 200)!.alert).toMatchObject({ kind: 'transfer', hasNoSources: true });
  });

  it('asks for consent from a locked pocket, and names the essential pocket at risk', () => {
    const pockets = month({ groceries: [1000, 950] });
    const result = preview(pockets, 'Social', 50)!;
    expect(result.alert).toEqual({ kind: 'consent', pocketName: 'Social' });
    expect(result.atRisk).toEqual({ kind: 'one', name: 'Groceries', remaining: Money.rands(50) });
  });

  it('counts the essential pockets at risk when there are several, as Home does', () => {
    const pockets = month({ groceries: [1000, 950], transport: [500, 480] });
    expect(preview(pockets, 'Social', 20)!.atRisk).toEqual({ kind: 'several', count: 2 });
  });

  it('never names the pocket being spent from as the one at risk — its own row says it', () => {
    const pockets = month({ groceries: [1000, 950] });
    expect(preview(pockets, 'Groceries', 10)!.atRisk).toBeNull();
  });

  it('says which non-essential pockets would lock when a spend takes an essential one under a tenth', () => {
    const pockets = month({ groceries: [1000, 850] });
    const result = preview(pockets, 'Groceries', 80)!;
    expect(result.alert).toEqual({
      kind: 'wouldLock',
      lockCount: 2,
      essentialName: 'Groceries',
      essentialLeft: Money.rands(70),
    });
  });

  it('counts one pocket as one', () => {
    const pockets = month({ groceries: [1000, 850] }).filter((entry) => entry.name !== 'Takeaways');
    expect(preview(pockets, 'Groceries', 80)!.alert).toMatchObject({ kind: 'wouldLock', lockCount: 1 });
  });

  it('says nothing would lock when they are locked already', () => {
    const pockets = month({ groceries: [1000, 850], transport: [500, 480] });
    expect(preview(pockets, 'Groceries', 80)!.alert).toBeNull();
  });

  it('gives the override, not the lock, when a spend needs a transfer and would lock too', () => {
    const pockets = month({ groceries: [1000, 850] });
    expect(preview(pockets, 'Groceries', 200)!.alert).toMatchObject({ kind: 'transfer', shortfall: Money.rands(50) });
  });

  it('never shows a figure below nothing for a pocket already over', () => {
    const result = preview(month({ social: [200, 250] }), 'Social', 10)!;
    expect(result.pocket.before.cents).toBe(0);
    expect(result.pocket.after.cents).toBe(0);
    expect(calculatePocket(result.pocket.afterPocket).over).toBe(true);
  });

  it('changes nothing it is given', () => {
    const pockets = month({ groceries: [1000, 850] });
    const before = pockets.map((entry) => [entry.allocated.cents, entry.spent.cents]);
    preview(pockets, 'Groceries', 200);
    preview(pockets, 'Social', 80);
    expect(pockets.map((entry) => [entry.allocated.cents, entry.spent.cents])).toEqual(before);
  });
});
