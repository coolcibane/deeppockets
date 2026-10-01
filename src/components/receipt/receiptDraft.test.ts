import { describe, expect, it } from 'vitest';

import { AllowancePeriod } from '../../domain/dates';
import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { OverrideKind, applyOverrideTransfer } from '../../domain/rules/spendAuthorisation';
import { parseReceiptReply, type ReceiptReading } from '../../lib/receiptSchema';
import {
  allLinesIn,
  applyToAll,
  canLogDraft,
  defaultPocketFor,
  draftFrom,
  draftTotal,
  logPathFor,
  occurredAtFor,
  othersRefusedAfterTransfer,
  parseReceiptParam,
  perPocket,
  pocketBreakdown,
  problemsWith,
  receiptGateFor,
  receiptLinesFor,
  receiptParamFor,
  reviewModeFor,
  type LineDraft,
  type ReceiptDraft,
} from './receiptDraft';

const reading = (over: Partial<ReceiptReading> = {}): ReceiptReading => ({
  merchant: 'Checkers Berea',
  occurredOn: '2026-09-20',
  occurredTime: '18:40',
  lines: [
    { description: 'White bread 700g', quantity: 1, amountCents: 1999 },
    { description: 'Amasi 2L', quantity: 2, amountCents: 7598 },
  ],
  totalCents: 9597,
  confidence: 0.92,
  ...over,
});

const pocket = (name: string, templateId: string, over: Partial<ConstructorParameters<typeof Pocket>[0]> = {}) =>
  new Pocket({
    pocketId: `pocket-${templateId}`,
    templateId,
    name,
    isEssential: false,
    colourIndex: 0,
    displayOrder: 0,
    allocated: Money.rands(1000),
    ...over,
  });

const POCKETS = [
  pocket('Groceries', 'groceries'),
  pocket('Transport', 'transport', { isEssential: true, allocated: Money.rands(500), spent: Money.rands(100) }),
];

/** Transport essential with R20 of R500 left: under a tenth, so Groceries is locked (FR5). */
const TRANSPORT_LOW = [
  pocket('Groceries', 'groceries'),
  pocket('Transport', 'transport', { isEssential: true, allocated: Money.rands(500), spent: Money.rands(480) }),
];

const line = (key: string, amountCents: number, templateId: string | null): LineDraft => ({
  key,
  description: key,
  amountCents,
  templateId,
});

/** The Checkers slip, with its lines replaced. */
const withLines = (lines: LineDraft[]): ReceiptDraft => ({ ...draftFrom(reading(), null), lines });

describe('parseReceiptReply', () => {
  it('takes a well-formed reply and refuses anything else', () => {
    expect(parseReceiptReply(reading())).not.toBeNull();
    expect(parseReceiptReply({ ...reading(), lines: [] })).toBeNull();
    expect(parseReceiptReply({ ...reading(), confidence: 1.2 })).toBeNull();
    expect(parseReceiptReply({ ...reading(), occurredTime: '25:00' })).toBeNull();
    expect(parseReceiptReply('nope')).toBeNull();
  });
});

describe('reviewModeFor (FR-04)', () => {
  it('confirms a clear reading that adds up', () => {
    expect(reviewModeFor(reading())).toEqual({ kind: 'confirm' });
  });

  it('shows the manual form below 0.80', () => {
    expect(reviewModeFor(reading({ confidence: 0.79 }))).toEqual({ kind: 'manual', why: 'unclear' });
    expect(reviewModeFor(reading({ confidence: 0.8 })).kind).toBe('confirm');
  });

  it('shows it too when the lines do not add up to the printed total, however sure the model was', () => {
    expect(reviewModeFor(reading({ totalCents: 9600, confidence: 0.99 }))).toEqual({
      kind: 'manual',
      why: 'doesNotAddUp',
    });
  });

  it('confirms when no total was printed to check against', () => {
    expect(reviewModeFor(reading({ totalCents: null })).kind).toBe('confirm');
  });
});

describe('the draft', () => {
  it('names a line’s quantity, and totals what was read', () => {
    const draft = draftFrom(reading(), 'groceries');
    expect(draft.lines.map((l) => l.description)).toEqual(['White bread 700g', '2 × Amasi 2L']);
    expect(draftTotal(draft).cents).toBe(9597);
    expect(perPocket(draft).get('groceries')?.cents).toBe(9597);
  });

  it('cannot be logged with a line that has no pocket', () => {
    const draft = draftFrom(reading(), null);
    expect(problemsWith(draft, POCKETS).unassigned).toBe(2);
    expect(logPathFor(draft, POCKETS)).toEqual({ kind: 'blocked', why: 'incomplete' });
    expect(canLogDraft(draft, POCKETS)).toBe(false);
  });

  it('writes lines against this month’s pocket rows, with the shop in the description', () => {
    const lines = receiptLinesFor(draftFrom(reading(), 'groceries'), POCKETS);
    expect(lines.map((l) => [l.pocketId, l.amount.cents, l.description])).toEqual([
      ['pocket-groceries', 1999, 'Checkers Berea · White bread 700g'],
      ['pocket-groceries', 7598, 'Checkers Berea · 2 × Amasi 2L'],
    ]);
  });
});

describe('the spend gate, per pocket', () => {
  it('sends a locked pocket’s share to the gate for the student’s OK (FR5), naming what is at risk', () => {
    const draft = draftFrom(reading(), 'groceries');
    const problems = problemsWith(draft, TRANSPORT_LOW);
    expect(problems.locked.map((share) => share.name)).toEqual(['Groceries']);
    expect(problems.locked[0].authorisation.overrideKind).toBe(OverrideKind.consent);
    expect(problems.atRisk).toEqual(['Transport']);
    expect(logPathFor(draft, TRANSPORT_LOW)).toEqual({ kind: 'gate', templateId: 'groceries' });
    expect(logPathFor(draft, POCKETS)).toEqual({ kind: 'direct' });
  });

  it('sends a share more than its pocket holds to the gate for a transfer (FR3), essential or not', () => {
    // R95,97 against Transport's R20.
    const draft = draftFrom(reading(), 'transport');
    const [share] = problemsWith(draft, TRANSPORT_LOW).short;
    expect(share.name).toBe('Transport');
    expect(share.authorisation.overrideKind).toBe(OverrideKind.transfer);
    expect(logPathFor(draft, TRANSPORT_LOW)).toEqual({ kind: 'gate', templateId: 'transport' });
  });

  it('checks what a pocket’s lines come to together, so two small lines cannot pass a limit', () => {
    // Groceries has R50 left: one R30 line fits, two do not.
    const pockets = [
      pocket('Groceries', 'groceries', { allocated: Money.rands(100), spent: Money.rands(50) }),
      pocket('Transport', 'transport'),
    ];
    expect(logPathFor(withLines([line('bread', 3000, 'groceries')]), pockets)).toEqual({ kind: 'direct' });

    const both = withLines([line('bread', 3000, 'groceries'), line('milk', 3000, 'groceries')]);
    const [share] = problemsWith(both, pockets).short;
    expect(share.amount).toEqual(Money.rands(60));
    expect(share.authorisation.shortfall).toEqual(Money.rands(10));
    expect(logPathFor(both, pockets)).toEqual({ kind: 'gate', templateId: 'groceries' });
  });

  it('checks each share after the receipt’s other lines, so an essential line can lock one on the same slip', () => {
    // Transport, essential, has R100 of R500 — a fifth, so nothing is locked yet.
    const pockets = [
      pocket('Groceries', 'groceries'),
      pocket('Transport', 'transport', { isEssential: true, allocated: Money.rands(500), spent: Money.rands(400) }),
    ];
    // On its own, the bread goes straight in.
    expect(logPathFor(withLines([line('bread', 5000, 'groceries')]), pockets)).toEqual({ kind: 'direct' });

    // A R60 taxi on the same slip leaves Transport R40, under a tenth, which locks Groceries.
    const draft = withLines([line('taxi', 6000, 'transport'), line('bread', 5000, 'groceries')]);
    const problems = problemsWith(draft, pockets);
    expect(problems.short).toEqual([]);
    expect(problems.locked.map((share) => share.name)).toEqual(['Groceries']);
    expect(problems.atRisk).toEqual(['Transport']);
  });

  it('offers a transfer’s sources only what they keep after their own lines on the receipt', () => {
    const pockets = [
      pocket('Takeaways', 'takeaways', { allocated: Money.rands(100) }),
      pocket('Savings', 'savings', { allocated: Money.rands(1000), spent: Money.rands(500) }),
      pocket('Groceries', 'groceries'),
    ];
    // R150 of takeaways is R50 more than Takeaways has; R200 of the same slip is from Savings.
    const draft = withLines([line('pizza', 15000, 'takeaways'), line('gift', 20000, 'savings')]);
    const [share] = problemsWith(draft, pockets).short;
    expect(share.name).toBe('Takeaways');
    expect(share.authorisation.sources.map((source) => [source.name, source.surplus.cents])).toEqual([
      ['Groceries', 100000],
      ['Savings', 30000],
    ]);
  });

  it('waits when more than one pocket needs the override: one decision, one PIN', () => {
    // Transport is short, and Groceries is locked because Transport is under a tenth.
    const draft = withLines([line('taxi', 9597, 'transport'), line('bread', 1999, 'groceries')]);
    expect(logPathFor(draft, TRANSPORT_LOW)).toEqual({ kind: 'blocked', why: 'severalOverrides' });
    expect(canLogDraft(draft, TRANSPORT_LOW)).toBe(false);
  });
});

describe('Apply to all', () => {
  it('moves every line into one pocket, and shows selected only while every line is there', () => {
    const draft = applyToAll(draftFrom(reading(), null), 'transport');
    expect(draft.lines.map((l) => l.templateId)).toEqual(['transport', 'transport']);
    expect(allLinesIn(draft, 'transport')).toBe(true);
    expect([...perPocket(draft).keys()]).toEqual(['transport']);

    const split = { ...draft, lines: [draft.lines[0], { ...draft.lines[1], templateId: 'groceries' }] };
    expect(allLinesIn(split, 'transport')).toBe(false);
    expect(allLinesIn({ lines: [] }, 'transport')).toBe(false);
  });
});

describe('the pocket every line starts in', () => {
  it('is the one Log spend had chosen', () => {
    expect(defaultPocketFor(POCKETS, 'transport')).toBe('transport');
  });

  it('is none between two pockets when Log spend had none, or one that is not this month’s', () => {
    expect(defaultPocketFor(POCKETS, null)).toBeNull();
    expect(defaultPocketFor(POCKETS, 'retired')).toBeNull();
  });

  it('is the only pocket when there is only one', () => {
    expect(defaultPocketFor([POCKETS[0]], null)).toBe('groceries');
  });
});

describe('the split before it is logged', () => {
  it('names each pocket’s share in the pockets’ order, then what has no pocket yet', () => {
    const draft = withLines([line('soap', 3200, 'transport'), line('bread', 2400, 'groceries'), line('what', 500, null)]);
    expect(pocketBreakdown(draft, POCKETS)).toBe(
      `Groceries ${Money.rands(24).format()} · Transport ${Money.rands(32).format()} · No pocket ${Money.rands(5).format()}`
    );
  });

  it('is nothing with no lines to split', () => {
    expect(pocketBreakdown({ lines: [] }, POCKETS)).toBeNull();
  });
});

describe('a receipt handed to the override gate', () => {
  it('survives the trip as a route param', () => {
    const draft = draftFrom(reading(), 'groceries');
    const at = new Date(2026, 8, 20, 18, 40);
    expect(parseReceiptParam(receiptParamFor(draft, at))).toEqual({
      merchant: 'Checkers Berea',
      confidence: 0.92,
      occurredAtMs: at.getTime(),
      lines: draft.lines,
    });
  });

  it('is nothing unless it is a whole receipt with every line in a pocket', () => {
    expect(parseReceiptParam(undefined)).toBeNull();
    expect(parseReceiptParam('not json')).toBeNull();
    expect(parseReceiptParam(receiptParamFor(draftFrom(reading(), null), new Date()))).toBeNull();
    expect(parseReceiptParam(JSON.stringify({ merchant: null, confidence: 0.9, occurredAtMs: 0, lines: [] }))).toBeNull();
  });

  it('finds the one pocket to take through, or says there is none or too many', () => {
    expect(receiptGateFor(draftFrom(reading(), 'groceries'), POCKETS)).toEqual({ kind: 'none' });
    const one = receiptGateFor(draftFrom(reading(), 'groceries'), TRANSPORT_LOW);
    expect(one.kind === 'one' ? one.share.templateId : null).toBe('groceries');
    const several = withLines([line('taxi', 9597, 'transport'), line('bread', 1999, 'groceries')]);
    expect(receiptGateFor(several, TRANSPORT_LOW)).toEqual({ kind: 'several' });
  });

  it('marks only the overridden pocket’s lines with the reason', () => {
    const draft = withLines([line('bread', 1999, 'groceries'), line('taxi', 1500, 'transport')]);
    const lines = receiptLinesFor(draft, POCKETS, { templateId: 'transport', reason: 'Moved R10,00 from Groceries' });
    expect(lines.map((l) => [l.pocketId, l.overrideReason])).toEqual([
      ['pocket-groceries', null],
      ['pocket-transport', 'Moved R10,00 from Groceries'],
    ]);
  });

  it('will not land the other lines when the transfer itself would lock them', () => {
    // Groceries, essential, has R270 of R1 000: healthy, so it is offered as a source.
    const pockets = [
      pocket('Groceries', 'groceries', { isEssential: true, spent: Money.rands(730) }),
      pocket('Takeaways', 'takeaways', { allocated: Money.rands(100) }),
      pocket('Books', 'books', { allocated: Money.rands(500) }),
    ];
    // R300 of takeaways is R200 more than Takeaways has; R20 of pens beside it.
    const draft = withLines([line('pizza', 30000, 'takeaways'), line('pens', 2000, 'books')]);
    const found = receiptGateFor(draft, pockets);
    expect(found.kind === 'one' ? found.share.templateId : null).toBe('takeaways');

    // Taking the R200 from Groceries leaves it R70 of R800, under a tenth: Books would be locked.
    const fromGroceries = applyOverrideTransfer({ from: pockets[0], to: pockets[1], amount: Money.rands(200) });
    expect(
      othersRefusedAfterTransfer(draft, [fromGroceries.from, fromGroceries.to, pockets[2]], 'takeaways').map(
        (share) => share.name
      )
    ).toEqual(['Books']);

    // Taking it from Books, which stays healthy, locks nothing.
    const fromBooks = applyOverrideTransfer({ from: pockets[2], to: pockets[1], amount: Money.rands(200) });
    expect(othersRefusedAfterTransfer(draft, [pockets[0], fromBooks.to, fromBooks.from], 'takeaways')).toEqual([]);
  });
});

describe('occurredAtFor', () => {
  const period = new AllowancePeriod(new Date(2026, 8, 4), new Date(2026, 9, 1));
  const now = new Date(2026, 8, 22, 9, 0);

  it('uses the slip’s own date and time when both are printed and in this period', () => {
    expect(occurredAtFor(draftFrom(reading(), null), period, now)).toEqual(new Date(2026, 8, 20, 18, 40));
  });

  it('falls back to now without a time, outside the period, or in the future', () => {
    expect(occurredAtFor(draftFrom(reading({ occurredTime: null }), null), period, now)).toBe(now);
    expect(occurredAtFor(draftFrom(reading({ occurredOn: '2026-08-30' }), null), period, now)).toBe(now);
    expect(occurredAtFor(draftFrom(reading({ occurredOn: '2026-09-23' }), null), period, now)).toBe(now);
  });
});
