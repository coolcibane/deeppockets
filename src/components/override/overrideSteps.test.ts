import { describe, expect, it } from 'vitest';

import { AllowancePeriod } from '../../domain/dates';
import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { calculateVelocity } from '../../domain/rules/velocity';
import {
  OverrideKind,
  RequiresOverride,
  applyOverrideTransfer,
  authoriseSpend,
} from '../../domain/rules/spendAuthorisation';
import {
  OverrideStep,
  UNSTARTED,
  acknowledgeCost,
  askForPin,
  backFromPin,
  backToCost,
  canOverride,
  chooseSource,
  confirmPin,
  monthAfter,
  monthAfterShares,
  readyForPin,
} from './overrideSteps';

function pocket(
  templateId: string,
  name: string,
  { allocated = 0, carriedIn = 0, spent = 0, essential = false, order = 0 } = {}
): Pocket {
  return new Pocket({
    templateId,
    name,
    isEssential: essential,
    colourIndex: 0,
    displayOrder: order,
    allocated: Money.rands(allocated),
    carriedIn: Money.rands(carriedIn),
    spent: Money.rands(spent),
  });
}

/**
 * Essential and at 5%: under a tenth, so it locks the two non-essential
 * pockets beside it (FR5), and has R100 for a R300 spend (FR3).
 */
const GROCERIES = pocket('tpl-groceries', 'Groceries', {
  allocated: 2000,
  spent: 1900,
  essential: true,
  order: 0,
});
const SOCIAL = pocket('tpl-social', 'Social', { allocated: 900, spent: 100, order: 1 });
const LAUNDRY = pocket('tpl-laundry', 'Laundry', { allocated: 400, spent: 50, order: 2 });

const POCKETS = [GROCERIES, SOCIAL, LAUNDRY];
const SPEND = Money.rands(300);

/** R300 from Groceries, which has R100: a transfer of the R200 shortfall. */
const SHORT = authoriseSpend({ pocket: GROCERIES, amount: SPEND, allPockets: POCKETS }) as RequiresOverride;
const TRANSFER = { kind: OverrideKind.transfer, sources: SHORT.sources, transferAmount: SHORT.shortfall };

/** R50 from Social, which has it but is locked while Groceries is low: consent. */
const LOCKED = authoriseSpend({ pocket: SOCIAL, amount: Money.rands(50), allPockets: POCKETS }) as RequiresOverride;
const CONSENT = { kind: OverrideKind.consent, sources: [], transferAmount: Money.zero };

describe('the two refusals this gate exists for', () => {
  it('a spend past what the pocket holds is a transfer of the shortfall', () => {
    expect(SHORT).toBeInstanceOf(RequiresOverride);
    expect(SHORT.overrideKind).toBe(OverrideKind.transfer);
    expect(SHORT.shortfall).toEqual(Money.rands(200));
    expect(SHORT.hasNoSources).toBe(false);
  });

  it('offers the richest pocket first', () => {
    expect(SHORT.sources.map((source) => source.name)).toEqual(['Social', 'Laundry']);
    expect(SHORT.sources[0].surplus).toEqual(Money.rands(800));
  });

  it('a locked pocket with the money is consent, naming the pocket at risk', () => {
    expect(LOCKED.overrideKind).toBe(OverrideKind.consent);
    expect(LOCKED.atRisk.map((entry) => entry.name)).toEqual(['Groceries']);
    expect(LOCKED.sources).toEqual([]);
  });
});

describe('the two steps, in order — transfer', () => {
  it('opens on the cost, with nothing acknowledged', () => {
    expect(UNSTARTED.step).toBe(OverrideStep.cost);
    expect(UNSTARTED.acknowledgedAt).toBeNull();
    expect(UNSTARTED.sourceTemplateId).toBeNull();
  });

  it('will not confirm from step one, however complete it looks', () => {
    // The shape of a finished gate, without the acknowledgement that earns it.
    const forged = {
      step: OverrideStep.pin,
      sourceTemplateId: 'tpl-social',
      acknowledgedAt: null,
      pinConfirmedAt: new Date(),
    };

    expect(canOverride(forged, TRANSFER)).toBe(false);
  });

  it('refuses a source chosen before the cost was seen', () => {
    expect(() => chooseSource(UNSTARTED, 'tpl-social')).toThrow();
  });

  it('reaches step two only through the cost', () => {
    const seen = acknowledgeCost(UNSTARTED, OverrideKind.transfer);

    expect(seen.step).toBe(OverrideStep.source);
    expect(seen.acknowledgedAt).not.toBeNull();
    expect(readyForPin(seen, TRANSFER)).toBe(false);

    const chosen = chooseSource(seen, 'tpl-social');
    expect(readyForPin(chosen, TRANSFER)).toBe(true);
    // Both steps done is not yet an override: the PIN is last (BR-05).
    expect(canOverride(chosen, TRANSFER)).toBe(false);
  });

  it('starts over when the student backs out', () => {
    const chosen = chooseSource(acknowledgeCost(UNSTARTED, OverrideKind.transfer), 'tpl-social');

    expect(canOverride(backToCost(), TRANSFER)).toBe(false);
    expect(backToCost().sourceTemplateId).toBeNull();
    expect(backToCost().acknowledgedAt).toBeNull();
    // And the one that was in progress is untouched — nothing mutates.
    expect(chosen.sourceTemplateId).toBe('tpl-social');
  });
});

describe('the two steps, in order — consent', () => {
  it('goes from the cost to a confirmation, with no source to choose', () => {
    const seen = acknowledgeCost(UNSTARTED, OverrideKind.consent);

    expect(seen.step).toBe(OverrideStep.confirm);
    expect(readyForPin(seen, CONSENT)).toBe(true);
    expect(() => chooseSource(seen, 'tpl-laundry')).toThrow();
  });

  it('will not reach the PIN without the cost having been seen', () => {
    const forged = { step: OverrideStep.confirm, sourceTemplateId: null, acknowledgedAt: null, pinConfirmedAt: null };

    expect(readyForPin(forged, CONSENT)).toBe(false);
    expect(() => askForPin(forged, CONSENT)).toThrow();
  });

  it('is not a transfer: a consent confirmation does not earn a transfer', () => {
    const seen = acknowledgeCost(UNSTARTED, OverrideKind.consent);

    expect(readyForPin(seen, TRANSFER)).toBe(false);
  });
});

describe('the PIN, last (BR-05)', () => {
  const consentAtPin = askForPin(acknowledgeCost(UNSTARTED, OverrideKind.consent), CONSENT);
  const transferAtPin = askForPin(
    chooseSource(acknowledgeCost(UNSTARTED, OverrideKind.transfer), 'tpl-social'),
    TRANSFER
  );

  it('is asked for only once both steps are done', () => {
    expect(() => askForPin(acknowledgeCost(UNSTARTED, OverrideKind.transfer), TRANSFER)).toThrow();
    expect(consentAtPin.step).toBe(OverrideStep.pin);
    expect(transferAtPin.step).toBe(OverrideStep.pin);
  });

  it('earns the override only once confirmed, for either kind', () => {
    expect(canOverride(consentAtPin, CONSENT)).toBe(false);
    expect(canOverride(confirmPin(consentAtPin), CONSENT)).toBe(true);
    expect(canOverride(transferAtPin, TRANSFER)).toBe(false);
    expect(canOverride(confirmPin(transferAtPin), TRANSFER)).toBe(true);
  });

  it('cannot be confirmed before the PIN step', () => {
    expect(() => confirmPin(acknowledgeCost(UNSTARTED, OverrideKind.consent))).toThrow();
  });

  it('going back from the PIN keeps the choice and forgets the PIN', () => {
    const back = backFromPin(confirmPin(transferAtPin), OverrideKind.transfer);

    expect(back.step).toBe(OverrideStep.source);
    expect(back.sourceTemplateId).toBe('tpl-social');
    expect(back.pinConfirmedAt).toBeNull();
    expect(canOverride(back, TRANSFER)).toBe(false);
  });
});

describe('the source has to be able to cover the shortfall', () => {
  const ready = acknowledgeCost(UNSTARTED, OverrideKind.transfer);

  it('accepts a pocket with exactly enough', () => {
    // Laundry has R350 spare.
    const chosen = chooseSource(ready, 'tpl-laundry');

    expect(readyForPin(chosen, { ...TRANSFER, transferAmount: Money.rands(350) })).toBe(true);
    expect(readyForPin(chosen, { ...TRANSFER, transferAmount: Money.rands(351) })).toBe(false);
  });

  it('refuses a pocket that is not on offer', () => {
    // The short pocket cannot fund itself, so it is not among the sources.
    const chosen = chooseSource(ready, 'tpl-groceries');

    expect(readyForPin(chosen, TRANSFER)).toBe(false);
  });

  it('refuses a transfer of nothing', () => {
    const chosen = chooseSource(ready, 'tpl-social');

    expect(readyForPin(chosen, { ...TRANSFER, transferAmount: Money.zero })).toBe(false);
  });
});

describe('what the spend costs the rest of the month', () => {
  // A 28-day period, measured halfway through, so the days are real.
  const period = new AllowancePeriod(new Date(2025, 8, 5), new Date(2025, 9, 2));
  const asOf = new Date(2025, 8, 19);

  it('is measured with the same rule Home uses', () => {
    const after = monthAfter({
      pocket: GROCERIES,
      amount: SPEND,
      allPockets: POCKETS,
      period,
      asOf,
    });

    // R1 250 left across the three pockets, less the R300 spend.
    expect(after.remaining).toEqual(Money.rands(950));
    expect(after.daysRemaining).toBeGreaterThan(0);
    expect(after.perDay).toEqual(after.remaining.dividedBy(after.daysRemaining));
  });

  it('says how much per day the spend costs', () => {
    const before = calculateVelocity({ pockets: POCKETS, period, asOf });
    const after = monthAfter({
      pocket: GROCERIES,
      amount: SPEND,
      allPockets: POCKETS,
      period,
      asOf,
    });

    // The difference between the two per-day figures, and not R300 divided by
    // the days left. Those are a cent apart here — 2307 against 2308 — because
    // each per-day figure is rounded before the subtraction. The subtraction
    // is the one to keep: the student is shown `perDay`, and a "less a day"
    // line that does not take their previous figure to their new one is a line
    // they can catch the app out on with a calculator.
    expect(after.perDayLost).toEqual(before.dailyBudget.subtract(after.perDay));
    expect(after.perDayLost.isPositive).toBe(true);
  });

  it('counts the spend and not the transfer', () => {
    // An override moves allocation between pockets, which leaves the period's
    // total untouched. What the month loses is the spend alone — reporting
    // the transfer as well would say the month lost R600.
    const moved = applyOverrideTransfer({ from: SOCIAL, to: GROCERIES, amount: SPEND });
    const afterTransfer = monthAfter({
      pocket: GROCERIES,
      amount: SPEND,
      allPockets: [moved.to, moved.from, LAUNDRY],
      period,
      asOf,
    });
    const afterPlain = monthAfter({
      pocket: GROCERIES,
      amount: SPEND,
      allPockets: POCKETS,
      period,
      asOf,
    });

    expect(afterTransfer.remaining).toEqual(afterPlain.remaining);
  });

  it('leaves the pockets it was handed alone', () => {
    monthAfter({ pocket: GROCERIES, amount: SPEND, allPockets: POCKETS, period, asOf });

    expect(GROCERIES.spent).toEqual(Money.rands(1900));
  });

  it('measures a whole receipt when several pockets spend at once', () => {
    const receipt = monthAfterShares({
      shares: new Map([
        [GROCERIES.templateId, SPEND],
        [LAUNDRY.templateId, Money.rands(100)],
      ]),
      allPockets: POCKETS,
      period,
      asOf,
    });

    // R1 250 left across the three pockets, less the R300 and the R100 landing together.
    expect(receipt.remaining).toEqual(Money.rands(850));
    // One pocket's share is exactly the single spend the gate has always measured.
    expect(
      monthAfterShares({ shares: new Map([[GROCERIES.templateId, SPEND]]), allPockets: POCKETS, period, asOf })
    ).toEqual(monthAfter({ pocket: GROCERIES, amount: SPEND, allPockets: POCKETS, period, asOf }));
  });
});

describe('the write the second step earns', () => {
  it('moves allocation, not spend', () => {
    const { from, to } = applyOverrideTransfer({
      from: SOCIAL,
      to: GROCERIES,
      amount: SHORT.shortfall,
    });

    expect(from.allocated).toEqual(Money.rands(700));
    expect(to.allocated).toEqual(Money.rands(2200));
    // The ledger stays a record of what was bought; the budget stays a record
    // of what was planned.
    expect(from.spent).toEqual(SOCIAL.spent);
    expect(to.spent).toEqual(GROCERIES.spent);
  });

  it('makes the spend fit: the shortfall is exactly what was missing', () => {
    const { from, to } = applyOverrideTransfer({
      from: SOCIAL,
      to: GROCERIES,
      amount: SHORT.shortfall,
    });

    // Groceries now holds R300, and essentials are never locked.
    expect(
      authoriseSpend({
        pocket: to,
        amount: SPEND,
        allPockets: [to, from, LAUNDRY],
      }).isPermitted
    ).toBe(true);
  });

  it('is what overrideConfirmed is for, and only at the end', () => {
    expect(
      authoriseSpend({
        pocket: GROCERIES,
        amount: SPEND,
        allPockets: POCKETS,
        overrideConfirmed: true,
      }).wasOverride
    ).toBe(true);
  });
});

describe('when nothing can fund it', () => {
  it('says so rather than showing an empty picker', () => {
    // One pocket short, and nothing else with anything spare.
    const alone = [GROCERIES, pocket('tpl-broke', 'Airtime', { allocated: 100, spent: 100 })];
    const answer = authoriseSpend({
      pocket: GROCERIES,
      amount: SPEND,
      allPockets: alone,
    }) as RequiresOverride;

    expect(answer.hasNoSources).toBe(true);
    expect(
      readyForPin(chooseSource(acknowledgeCost(UNSTARTED, OverrideKind.transfer), 'tpl-broke'), {
        kind: OverrideKind.transfer,
        sources: answer.sources,
        transferAmount: answer.shortfall,
      })
    ).toBe(false);
  });
});
