import { describe, expect, it } from 'vitest';

import { Money } from '../../domain/money';
import { EntryMethod } from '../../domain/models/enums';
import {
  detailOf,
  overrideCountIn,
  spendLinesFrom,
  timeOf,
  totalOf,
  type LedgerRow,
} from './spendLines';

/** 19 September 2026, 13:42 local. */
const AFTERNOON = new Date(2026, 8, 19, 13, 42).getTime();
const MORNING = new Date(2026, 8, 19, 9, 5).getTime();
const YESTERDAY = new Date(2026, 8, 18, 17, 30).getTime();

function row(overrides: Partial<LedgerRow> = {}): LedgerRow {
  return {
    transactionId: 'txn-1',
    amountCents: Money.rands(120).cents,
    description: null,
    occurredAt: AFTERNOON,
    entryMethod: EntryMethod.manual,
    wasOverride: false,
    ...overrides,
  };
}

describe('what a line is called', () => {
  it('is the description when there is one', () => {
    const [line] = spendLinesFrom([row({ description: 'Checkers' })]);

    expect(line.title).toBe('Checkers');
  });

  it('falls back to the time when there is not', () => {
    // The fallback Log spend's optional description was chosen against.
    const [line] = spendLinesFrom([row({ description: null })]);

    expect(line.title).toBe('13:42');
  });

  it('treats a whitespace-only description as none', () => {
    const [line] = spendLinesFrom([row({ description: '   ' })]);

    expect(line.title).toBe('13:42');
  });

  it('trims what it shows', () => {
    const [line] = spendLinesFrom([row({ description: '  Shoprite  ' })]);

    expect(line.title).toBe('Shoprite');
  });
});

describe('the time', () => {
  it('pads to four digits on a 24-hour clock', () => {
    expect(timeOf(new Date(2026, 8, 19, 9, 5))).toBe('09:05');
    expect(timeOf(new Date(2026, 8, 19, 13, 42))).toBe('13:42');
    expect(timeOf(new Date(2026, 8, 19, 0, 0))).toBe('00:00');
    expect(timeOf(new Date(2026, 8, 19, 23, 59))).toBe('23:59');
  });
});

describe('the detail line', () => {
  it('says only the time for an ordinary spend', () => {
    // "Manual" on every row trains the eye to skip the column the other two
    // kinds live in.
    expect(detailOf(row(), new Date(AFTERNOON))).toBe('13:42');
  });

  it('names an override', () => {
    expect(detailOf(row({ wasOverride: true }), new Date(AFTERNOON))).toBe(
      '13:42 · Override'
    );
  });

  it('names a scanned line', () => {
    expect(
      detailOf(row({ entryMethod: EntryMethod.ocr }), new Date(AFTERNOON))
    ).toBe('13:42 · Scanned');
  });

  it('prefers override over scanned when a line is both', () => {
    const both = row({ wasOverride: true, entryMethod: EntryMethod.ocr });

    expect(detailOf(both, new Date(AFTERNOON))).toBe('13:42 · Override');
  });
});

describe('the order', () => {
  it('is newest first', () => {
    const lines = spendLinesFrom([
      row({ transactionId: 'txn-morning', occurredAt: MORNING }),
      row({ transactionId: 'txn-yesterday', occurredAt: YESTERDAY }),
      row({ transactionId: 'txn-afternoon', occurredAt: AFTERNOON }),
    ]);

    expect(lines.map((line) => line.transactionId)).toEqual([
      'txn-afternoon',
      'txn-morning',
      'txn-yesterday',
    ]);
  });

  it('is by when it was spent, not when it was entered', () => {
    // A spend entered today for something bought yesterday belongs yesterday.
    const lines = spendLinesFrom([
      row({ transactionId: 'txn-entered-second', occurredAt: YESTERDAY }),
      row({ transactionId: 'txn-entered-first', occurredAt: AFTERNOON }),
    ]);

    expect(lines[0].transactionId).toBe('txn-entered-first');
  });

  it('breaks a shared millisecond on the id, so it cannot reshuffle', () => {
    // A receipt writes several rows in one transaction.
    const rows = [
      row({ transactionId: 'txn-c', occurredAt: AFTERNOON }),
      row({ transactionId: 'txn-a', occurredAt: AFTERNOON }),
      row({ transactionId: 'txn-b', occurredAt: AFTERNOON }),
    ];

    const once = spendLinesFrom(rows).map((line) => line.transactionId);
    const again = spendLinesFrom([...rows].reverse()).map((line) => line.transactionId);

    expect(once).toEqual(['txn-a', 'txn-b', 'txn-c']);
    expect(again).toEqual(once);
  });

  it('leaves the rows it was handed alone', () => {
    const rows = [
      row({ transactionId: 'txn-old', occurredAt: YESTERDAY }),
      row({ transactionId: 'txn-new', occurredAt: AFTERNOON }),
    ];
    spendLinesFrom(rows);

    expect(rows[0].transactionId).toBe('txn-old');
  });
});

describe('the figures', () => {
  it('add up to what the pocket says it has spent', () => {
    const lines = spendLinesFrom([
      row({ transactionId: 'a', amountCents: Money.rands(120).cents }),
      row({ transactionId: 'b', amountCents: Money.rands(45).cents }),
      row({ transactionId: 'c', amountCents: new Money(1).cents }),
    ]);

    expect(totalOf(lines)).toEqual(new Money(Money.rands(165).cents + 1));
  });

  it('are zero for a pocket nothing has come out of', () => {
    expect(totalOf(spendLinesFrom([]))).toEqual(Money.zero);
  });

  it('count the overrides', () => {
    const lines = spendLinesFrom([
      row({ transactionId: 'a', wasOverride: true }),
      row({ transactionId: 'b' }),
      row({ transactionId: 'c', wasOverride: true }),
    ]);

    expect(overrideCountIn(lines)).toBe(2);
    expect(overrideCountIn(spendLinesFrom([]))).toBe(0);
  });
});
