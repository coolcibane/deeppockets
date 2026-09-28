import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { PocketBuilder, mockupMonth } from '../testing/pocketFixtures';
import {
  OverrideKind,
  RequiresOverride,
  SpendPermitted,
  applyOverrideTransfer,
  authoriseSpend,
} from './spendAuthorisation';

/**
 * T-65 .. T-80 — the isolation rules (Step 6), as decided 2026-09-28: FR5's
 * lock on the non-essential pockets while an essential one is under a tenth,
 * and FR3's transfer for any spend past what its pocket holds.
 */

/** No essential pocket under a tenth, so nothing is locked. */
function calmMonth() {
  return [
    PocketBuilder.named('Groceries', { templateId: 'tpl-groc' })
      .essential()
      .allocatedRands(1400)
      .spentRands(880)
      .build(),
    PocketBuilder.named('Transport', { templateId: 'tpl-trans' })
      .essential()
      .allocatedRands(600)
      .spentRands(310)
      .build(),
    PocketBuilder.named('Printing & books', { templateId: 'tpl-print' })
      .allocatedRands(450)
      .spentRands(150)
      .build(),
    PocketBuilder.named('Toiletries', { templateId: 'tpl-toil' })
      .allocatedRands(300)
      .spentRands(208)
      .build(),
    PocketBuilder.named('Takeaways & fun', { templateId: 'tpl-fun' })
      .allocatedRands(500)
      .spentRands(327)
      .build(),
  ];
}

const named = (pockets: ReturnType<typeof calmMonth>, name: string) =>
  pockets.find((pocket) => pocket.name === name)!;

describe('permitted', () => {
  it('T-65 a spend inside its pocket, with no essential at risk, goes ahead', () => {
    const month = calmMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(50),
      allPockets: month,
    });

    expect(result).toBeInstanceOf(SpendPermitted);
    expect(result.isPermitted).toBe(true);
    expect(result.wasOverride).toBe(false);
  });

  it('T-66 a spend that exactly empties its pocket goes ahead', () => {
    const month = calmMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(173),
      allPockets: month,
    });

    expect(result).toBeInstanceOf(SpendPermitted);
  });

  it('T-67 essential pockets are never locked, even while another essential is at risk', () => {
    // The mockup month has Rent and Data spent out.
    const month = mockupMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Groceries'),
      amount: Money.rands(120),
      allPockets: month,
    });

    expect(result).toBeInstanceOf(SpendPermitted);
  });

  it('T-68 a confirmed override permits the spend and flags it', () => {
    const month = mockupMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(50),
      allPockets: month,
      overrideConfirmed: true,
    });

    expect(result).toBeInstanceOf(SpendPermitted);
    // The ledger row must carry was_override = 1.
    expect(result.wasOverride).toBe(true);
  });
});

describe('consent (FR5): a non-essential pocket locked by an essential one under a tenth', () => {
  it('T-69 needs the consent override, and nothing moves', () => {
    const month = mockupMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(50),
      allPockets: month,
    }) as RequiresOverride;

    expect(result).toBeInstanceOf(RequiresOverride);
    expect(result.isPermitted).toBe(false);
    expect(result.overrideKind).toBe(OverrideKind.consent);
    expect(result.shortfall).toEqual(Money.zero);
    expect(result.sources).toEqual([]);
    expect(result.hasNoSources).toBe(false);
  });

  it('T-70 names the pocket, its money, and the essential pockets at risk', () => {
    const month = mockupMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(50),
      allPockets: month,
    }) as RequiresOverride;

    expect(result.pocketName).toBe('Takeaways & fun');
    expect(result.remaining).toEqual(Money.rands(173));
    expect(result.atRisk.map((p) => [p.name, p.remaining.cents])).toEqual([
      ['Rent & res', 0],
      ['Data & airtime', 0],
    ]);
  });

  it('T-71 lifts once the essential pocket is topped up past a tenth', () => {
    const month = mockupMonth().map((pocket) =>
      pocket.isEssential && pocket.spent.gte(pocket.allocated)
        ? pocket.copyWith({ allocated: pocket.allocated.add(Money.rands(400)) })
        : pocket
    );
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(50),
      allPockets: month,
    });

    expect(result).toBeInstanceOf(SpendPermitted);
  });
});

describe('transfer (FR3): a spend past what its pocket holds, essential or not', () => {
  it('T-72 a non-essential pocket going over needs the transfer, for the shortfall', () => {
    const month = calmMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(200),
      allPockets: month,
    }) as RequiresOverride;

    expect(result.overrideKind).toBe(OverrideKind.transfer);
    // R200 wanted against R173 left.
    expect(result.shortfall).toEqual(Money.rands(27));
    expect(result.atRisk).toEqual([]);
  });

  it('T-73 an essential pocket going over needs the transfer too', () => {
    const month = calmMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Groceries'),
      amount: Money.rands(600),
      allPockets: month,
    }) as RequiresOverride;

    expect(result.overrideKind).toBe(OverrideKind.transfer);
    expect(result.shortfall).toEqual(Money.rands(80));
  });

  it('T-74 offers the healthy pockets with surplus, richest first, never itself', () => {
    const month = calmMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(200),
      allPockets: month,
    }) as RequiresOverride;

    // Groceries R520, Printing R300, Transport R290, Toiletries R92.
    expect(result.sources.map((s) => s.name)).toEqual([
      'Groceries',
      'Printing & books',
      'Transport',
      'Toiletries',
    ]);
    expect(result.sources.map((s) => s.templateId)).not.toContain('tpl-fun');
    expect(result.sources[0].surplus).toEqual(Money.rands(520));
  });

  it('T-75 a pocket that is itself struggling is not offered as a source', () => {
    const month = mockupMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(200),
      allPockets: month,
    }) as RequiresOverride;

    // Transport is in caution and Rent is spent to zero; taking money from
    // either just moves the problem.
    expect(result.sources.map((s) => s.name)).not.toContain('Transport');
    expect(result.sources.map((s) => s.name)).not.toContain('Rent & res');
  });

  it('T-76 a locked pocket going over takes the transfer, which still names what is at risk', () => {
    const month = mockupMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Takeaways & fun'),
      amount: Money.rands(200),
      allPockets: month,
    }) as RequiresOverride;

    expect(result.overrideKind).toBe(OverrideKind.transfer);
    expect(result.atRisk.map((p) => p.name)).toEqual(['Rent & res', 'Data & airtime']);
  });

  it('T-77 an essential pocket at risk spending past zero is not named as at risk to itself', () => {
    const month = mockupMonth();
    const result = authoriseSpend({
      pocket: named(month, 'Data & airtime'),
      amount: Money.rands(30),
      allPockets: month,
    }) as RequiresOverride;

    expect(result.overrideKind).toBe(OverrideKind.transfer);
    // Spent out, so the whole R30 is the shortfall.
    expect(result.shortfall).toEqual(Money.rands(30));
    expect(result.atRisk.map((p) => p.name)).toEqual(['Rent & res']);
  });

  it('T-78 a transfer with nowhere to take the money from says so', () => {
    const only = PocketBuilder.named('Data', { templateId: 'tpl-data' })
      .essential()
      .allocatedRands(350)
      .spentRands(340)
      .build();

    const result = authoriseSpend({
      pocket: only,
      amount: Money.rands(80),
      allPockets: [only],
    }) as RequiresOverride;

    expect(result.overrideKind).toBe(OverrideKind.transfer);
    expect(result.hasNoSources).toBe(true);
    expect(result.sources).toEqual([]);
  });
});

describe('applyOverrideTransfer', () => {
  it('T-79 moves allocation, not spend', () => {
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

  it('T-80 must move a positive amount', () => {
    const pockets = mockupMonth();
    expect(() =>
      applyOverrideTransfer({
        from: pockets[1],
        to: pockets[3],
        amount: Money.zero,
      })
    ).toThrow(RangeError);
  });
});
