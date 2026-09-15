import { formatMoney, pocketIdentity, type Health, type PocketIconName, type StatementEntry } from '@/theme';

export interface SamplePocket {
  id: string;
  name: string;
  hue: number;
  icon: PocketIconName;
  remainingCents: number;
  level: number;
  health: Health;
  subLine?: string;
}

// Illustrative figures for the kitchen sink only.
export const GROCERIES: SamplePocket = {
  id: 'groceries',
  name: 'Groceries',
  ...pocketIdentity(0),
  remainingCents: 84420,
  level: 0.56,
  health: 'healthy',
  subLine: `${formatMoney(150000)} budgeted · 9 days left`,
};

export const TRANSPORT: SamplePocket = {
  id: 'transport',
  name: 'Transport',
  ...pocketIdentity(3),
  remainingCents: 21050,
  level: 0.21,
  health: 'caution',
  subLine: `${formatMoney(100000)} budgeted · 9 days left`,
};

export const DATA: SamplePocket = {
  id: 'data',
  name: 'Data',
  ...pocketIdentity(5),
  remainingCents: 1520,
  level: 0.08,
  health: 'warning',
  subLine: `${formatMoney(20000)} budgeted`,
};

export const KOTS: SamplePocket = {
  id: 'kots',
  name: 'Kots',
  hue: 6,
  icon: 'house',
  remainingCents: 0,
  level: 1,
  health: 'critical',
  subLine: `${formatMoney(250000)} budgeted`,
};

export const SAVINGS: SamplePocket = {
  id: 'savings',
  name: 'Savings',
  hue: 8,
  icon: 'piggy-bank',
  remainingCents: 200000,
  level: 1,
  health: 'healthy',
  subLine: `Goal ${formatMoney(500000)}`,
};

export const COFFEE: SamplePocket = {
  id: 'coffee',
  name: 'Coffee',
  ...pocketIdentity(2),
  remainingCents: 0,
  level: 0,
  health: 'healthy',
};

export const TEXTBOOKS: SamplePocket = {
  id: 'textbooks',
  name: 'Textbooks',
  ...pocketIdentity(9),
  remainingCents: 45000,
  level: 0.6,
  health: 'healthy',
  subLine: `${formatMoney(75000)} budgeted`,
};

export const HOME_POCKETS = [GROCERIES, TRANSPORT, DATA, SAVINGS, TEXTBOOKS];

export const STATEMENT: StatementEntry[] = [
  { key: 'allowance', title: 'Allowance', detail: '25 Aug · paid in', amountCents: 300000 },
  { key: 'checkers', title: 'Checkers Hatfield', detail: '26 Aug · Groceries', amountCents: 18460 },
  { key: 'gautrain', title: 'Gautrain', detail: '27 Aug · Transport', amountCents: 4600 },
];
