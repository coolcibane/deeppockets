import { describe, expect, it } from 'vitest';

import { AllowancePeriod } from '../../domain/dates';
import { Money } from '../../domain/money';
import { Pocket } from '../../domain/models/pocket';
import { parseReceiptReply, type ReceiptReading } from '../../lib/receiptSchema';
import {
  canLogDraft,
  draftFrom,
  draftTotal,
  occurredAtFor,
  perPocket,
  problemsWith,
  receiptLinesFor,
  reviewModeFor,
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
    expect(canLogDraft(draft, POCKETS)).toBe(false);
  });

  it('refuses a locked pocket, as Log spend would, naming what is at risk', () => {
    const draft = draftFrom(reading(), 'groceries');
    const problems = problemsWith(draft, TRANSPORT_LOW);
    expect(problems.locked.map((l) => l.name)).toEqual(['Groceries']);
    expect(problems.atRisk).toEqual(['Transport']);
    expect(canLogDraft(draft, TRANSPORT_LOW)).toBe(false);
    expect(canLogDraft(draft, POCKETS)).toBe(true);
  });

  it('refuses a share more than its pocket holds, essential or not', () => {
    // R95,97 against Transport's R20.
    const draft = draftFrom(reading(), 'transport');
    expect(problemsWith(draft, TRANSPORT_LOW).short.map((l) => l.name)).toEqual(['Transport']);
    expect(canLogDraft(draft, TRANSPORT_LOW)).toBe(false);
  });

  it('writes lines against this month’s pocket rows, with the shop in the description', () => {
    const lines = receiptLinesFor(draftFrom(reading(), 'groceries'), POCKETS);
    expect(lines.map((l) => [l.pocketId, l.amount.cents, l.description])).toEqual([
      ['pocket-groceries', 1999, 'Checkers Berea · White bread 700g'],
      ['pocket-groceries', 7598, 'Checkers Berea · 2 × Amasi 2L'],
    ]);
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
