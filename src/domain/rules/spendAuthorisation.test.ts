import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { PocketBuilder, mockupMonth } from '../testing/pocketFixtures';
import {
  RequiresOverride,
  SpendPermitted,
  SpendPermittedWithWarning,
  applyOverrideTransfer,
  authoriseSpend,
} from './spendAuthorisation';

/** T-65 .. T-77 — the isolation rule (Step 6). */

/** An essential pocket in the warning band: R20 left of R350. */
const lockedPocket = PocketBuilder.named('Data & airtime', {
  templateId: 'tpl-data',
})
  .essential()
  .allocatedRands(350)
  .spent(Money.rands(350).subtract(new Money(2000)))
  .build();

const healthyPocket = PocketBuilder.named('Groceries', {
  templateId: 'tpl-groc',
})
  .essential()
  .allocatedRands(1400)
  .spentRands(880)
  .build();

it('T-65 a spend against an unlocked pocket is permitted', () => {
  const result = authoriseSpend({
    pocket: healthyPocket,
    amount: Money.rands(120),
    allPockets: mockupMonth(),
  });

  expect(result).toBeInstanceOf(SpendPermitted);
  expect(result.isPermitted).toBe(true);
  expect(result.wasOverride).toBe(false);
});

it('T-66 a spend against a locked pocket requires an override', () => {
  const result = authoriseSpend({
    pocket: lockedPocket,
    amount: Money.rands(80),
    allPockets: mockupMonth(),
  });

  expect(result).toBeInstanceOf(RequiresOverride);
  expect(result.isPermitted).toBe(false);
});

it('T-67 the refusal carries the pocket name and the shortfall', () => {
  const result = authoriseSpend({
    pocket: lockedPocket,
    amount: Money.rands(80),
    allPockets: mockupMonth(),
  }) as RequiresOverride;

  expect(result.pocketName).toBe('Data & airtime');
  expect(result.remaining).toEqual(Money.rands(20));
  // R80 wanted against R20 left.
  expect(result.shortfall).toEqual(Money.rands(60));
});

it('T-68 a shortfall is never negative when the pocket can cover the line', () => {
  // The lock is about the state of the pocket, not only about this purchase.
  const result = authoriseSpend({
    pocket: lockedPocket,
    amount: Money.rands(5),
    allPockets: mockupMonth(),
  }) as RequiresOverride;

  expect(result.shortfall).toEqual(Money.zero);
  expect(result.shortfall.isNegative).toBe(false);
});

it('T-69 the refusal offers the pockets with surplus, richest first', () => {
  const result = authoriseSpend({
    pocket: lockedPocket,
    amount: Money.rands(80),
    allPockets: mockupMonth(),
  }) as RequiresOverride;

  expect(result.hasNoSources).toBe(false);
  // Groceries R520, Printing R300, Takeaways R173, Toiletries R92.
  expect(result.sources.map((s) => s.name)).toEqual([
    'Groceries',
    'Printing & books',
    'Takeaways & fun',
    'Toiletries',
  ]);
  expect(result.sources[0].surplus).toEqual(Money.rands(520));
});

it('T-70 a pocket that is itself struggling is not offered as a source', () => {
  const result = authoriseSpend({
    pocket: lockedPocket,
    amount: Money.rands(80),
    allPockets: mockupMonth(),
  }) as RequiresOverride;

  // Transport is in caution and Rent is spent to zero; taking money from either just
  // moves the problem.
  expect(result.sources.map((s) => s.name)).not.toContain('Transport');
  expect(result.sources.map((s) => s.name)).not.toContain('Rent & res');
});

it('T-71 the pocket being spent from is never offered as its own source', () => {
  const result = authoriseSpend({
    pocket: healthyPocket,
    amount: Money.rands(2000),
    allPockets: mockupMonth(),
  });
  // Healthy pocket, so this warns rather than refusing — check the source
  // list on the locked path instead.
  expect(result).toBeInstanceOf(SpendPermittedWithWarning);

  const refused = authoriseSpend({
    pocket: lockedPocket,
    amount: Money.rands(80),
    allPockets: mockupMonth(),
  }) as RequiresOverride;
  expect(refused.sources.map((s) => s.templateId)).not.toContain('tpl-data');
});

it('T-72 a confirmed override permits the spend and flags it', () => {
  const result = authoriseSpend({
    pocket: lockedPocket,
    amount: Money.rands(80),
    allPockets: mockupMonth(),
    overrideConfirmed: true,
  });

  expect(result).toBeInstanceOf(SpendPermitted);
  // The ledger row must carry was_override = 1.
  expect(result.wasOverride).toBe(true);
});

it('T-73 overspending a non-essential pocket warns but does not block', () => {
  const fun = PocketBuilder.named('Takeaways & fun')
    .allocatedRands(500)
    .spentRands(480)
    .build();

  const result = authoriseSpend({
    pocket: fun,
    amount: Money.rands(60),
    allPockets: mockupMonth(),
  });

  expect(result).toBeInstanceOf(SpendPermittedWithWarning);
  expect(result.isPermitted).toBe(true);
  expect(result.wasOverride).toBe(false);
  expect((result as SpendPermittedWithWarning).overspend).toEqual(
    Money.rands(40)
  );
  expect((result as SpendPermittedWithWarning).pocketName).toBe(
    'Takeaways & fun'
  );
});

it('T-74 a spend that exactly empties a pocket does not warn', () => {
  const fun = PocketBuilder.named('Takeaways & fun')
    .allocatedRands(500)
    .spentRands(480)
    .build();

  const result = authoriseSpend({
    pocket: fun,
    amount: Money.rands(20),
    allPockets: mockupMonth(),
  });

  expect(result).toBeInstanceOf(SpendPermitted);
});

it('T-75 a refusal with nowhere to take the money from says so', () => {
  const onlyPocket = PocketBuilder.named('Data', { templateId: 'tpl-data' })
    .essential()
    .allocatedRands(350)
    .spent(Money.rands(350).subtract(new Money(2000)))
    .build();

  const result = authoriseSpend({
    pocket: onlyPocket,
    amount: Money.rands(80),
    allPockets: [onlyPocket],
  }) as RequiresOverride;

  expect(result.hasNoSources).toBe(true);
  expect(result.sources).toEqual([]);
});

it('T-76 the override transfer moves allocation, not spend', () => {
  const from = PocketBuilder.named('Takeaways & fun')
    .allocatedRands(500)
    .spentRands(327)
    .build();
  const to = PocketBuilder.named('Data & airtime')
    .essential()
    .allocatedRands(350)
    .spentRands(330)
    .build();

  const moved = applyOverrideTransfer({ from, to, amount: Money.rands(80) });

  expect(moved.from.allocated).toEqual(Money.rands(420));
  expect(moved.to.allocated).toEqual(Money.rands(430));
  // The ledger is untouched: what was bought did not change.
  expect(moved.from.spent).toEqual(from.spent);
  expect(moved.to.spent).toEqual(to.spent);
  // And the money is conserved.
  expect(moved.from.allocated.add(moved.to.allocated)).toEqual(
    from.allocated.add(to.allocated)
  );
});

it('T-77 an override must move a positive amount', () => {
  const pockets = mockupMonth();
  expect(() =>
    applyOverrideTransfer({
      from: pockets[1],
      to: pockets[3],
      amount: Money.zero,
    })
  ).toThrow(RangeError);
});
