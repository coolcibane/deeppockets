import { AllowancePeriod, periodDays } from '@/domain/dates';
import { Money } from '@/domain/money';
import { Pocket } from '@/domain/models/pocket';
import { formatMoney, pocketIdentity, type PocketIconName, type StatementEntry } from '@/theme';

/**
 * A domain pocket plus the glyph the row draws for it. Health, level, over and
 * unfunded are never set here: the row derives them, so every sample's state
 * is the one the rules would give it.
 */
export interface SamplePocket {
  id: string;
  pocket: Pocket;
  icon: PocketIconName;
  subLine?: string;
}

function sample({
  id,
  name,
  hue,
  icon,
  allocatedCents,
  spentCents,
  subLine,
}: {
  id: string;
  name: string;
  hue: number;
  icon: PocketIconName;
  allocatedCents: number;
  spentCents: number;
  subLine?: string;
}): SamplePocket {
  return {
    id,
    icon,
    subLine,
    pocket: new Pocket({
      pocketId: id,
      templateId: `tpl-${id}`,
      name,
      isEssential: false,
      colourIndex: hue,
      displayOrder: 0,
      allocated: new Money(allocatedCents),
      spent: new Money(spentCents),
    }),
  };
}

// Illustrative figures for the kitchen sink only.

/** R844,20 of R1 500 left — healthy. */
export const GROCERIES = sample({
  id: 'groceries',
  name: 'Groceries',
  ...pocketIdentity(0),
  allocatedCents: 150000,
  spentCents: 65580,
  subLine: `${formatMoney(150000)} budgeted · 9 days left`,
});

/** R210,50 of R1 000 left, 21% — caution. */
export const TRANSPORT = sample({
  id: 'transport',
  name: 'Transport',
  ...pocketIdentity(3),
  allocatedCents: 100000,
  spentCents: 78950,
  subLine: `${formatMoney(100000)} budgeted · 9 days left`,
});

/** R15,20 of R200 left, 8% — warning. */
export const DATA = sample({
  id: 'data',
  name: 'Data',
  ...pocketIdentity(5),
  allocatedCents: 20000,
  spentCents: 18480,
  subLine: `${formatMoney(20000)} budgeted`,
});

/** Every rand of R150 spent, nothing over — critical, neither over nor unfunded. */
export const AIRTIME = sample({
  id: 'airtime',
  name: 'Airtime',
  ...pocketIdentity(6),
  allocatedCents: 15000,
  spentCents: 15000,
  subLine: `${formatMoney(15000)} budgeted`,
});

/** R120,40 past its R2 500 — critical and over. */
export const KOTS = sample({
  id: 'kots',
  name: 'Kots',
  hue: 6,
  icon: 'house',
  allocatedCents: 250000,
  spentCents: 262040,
  subLine: `${formatMoney(250000)} budgeted`,
});

export const SAVINGS = sample({
  id: 'savings',
  name: 'Savings',
  hue: 8,
  icon: 'piggy-bank',
  allocatedCents: 200000,
  spentCents: 0,
  subLine: `Goal ${formatMoney(500000)}`,
});

/** Nothing allocated, nothing spent — unfunded. */
export const COFFEE = sample({
  id: 'coffee',
  name: 'Coffee',
  ...pocketIdentity(2),
  allocatedCents: 0,
  spentCents: 0,
});

export const TEXTBOOKS = sample({
  id: 'textbooks',
  name: 'Textbooks',
  ...pocketIdentity(9),
  allocatedCents: 75000,
  spentCents: 30000,
  subLine: `${formatMoney(75000)} budgeted`,
});

export const HOME_POCKETS = [GROCERIES, TRANSPORT, DATA, SAVINGS, TEXTBOOKS];

export const STATEMENT: StatementEntry[] = [
  { key: 'allowance', title: 'Allowance', detail: '25 Aug · paid in', amountCents: 300000 },
  { key: 'checkers', title: 'Checkers Hatfield', detail: '26 Aug · Groceries', amountCents: 18460 },
  { key: 'gautrain', title: 'Gautrain', detail: '27 Aug · Transport', amountCents: 4600 },
];

/**
 * October 2026 (Friday the 2nd to Thursday 5 November) seen on the 28th: nine
 * days to payday counting today, as the sample hero says. Scaffolding for the
 * Per day meter.
 */
export const SAMPLE_DAYS = periodDays(new AllowancePeriod(new Date(2026, 9, 2), new Date(2026, 10, 5)), new Date(2026, 9, 28));
