import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { eq } from 'drizzle-orm';

import { Money } from '../domain/money';
import { PreferenceType } from '../domain/models/enums';
import { userPreference } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

const { writeOnboarding } = await import('./onboarding');
const { recordSpend } = await import('./ledger');
const { currentAllowanceFor, pocketsIn } = await import('./pockets');
const { favouritesFor, purchaseAffinityFor, setFavourite } = await import('./preferences');
const { outboxCounts, pendingDeletions, pendingRows } = await import('./syncOutbox');

const USER_ID = 'user-naledi';
const NOW = new Date(2025, 8, 20, 14, 30);

let db: Database;
let close: () => void;

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
  writeOnboarding(db, {
    userId: USER_ID,
    displayName: 'Naledi',
    pinHash: 'hash',
    biometricEnabled: false,
    pockets: [
      { name: 'Groceries', iconKey: 'shopping-basket', colourIndex: 0, essential: true },
      { name: 'Transport', iconKey: 'bus', colourIndex: 3, essential: true },
      { name: 'Data', iconKey: 'signal', colourIndex: 1, essential: false },
    ],
    amount: Money.rands(3000),
    answers: { where: 'res', food: 'cook' },
    asOf: NOW,
  });
});

afterEach(() => close());

describe('onboarding answers (FR14)', () => {
  it('are kept as QUESTIONNAIRE rows, and queued for the server', () => {
    const rows = db
      .select({ key: userPreference.prefKey, value: userPreference.prefValue })
      .from(userPreference)
      .where(eq(userPreference.prefType, PreferenceType.questionnaire))
      .all();

    expect(rows).toEqual(expect.arrayContaining([{ key: 'where', value: 'res' }, { key: 'food', value: 'cook' }]));
    expect(pendingRows(db, USER_ID).get('user_preference')).toHaveLength(2);
  });
});

describe('favourites', () => {
  it('turn on and off, and an un-favourite is sent to the server as a delete', () => {
    setFavourite(db, { userId: USER_ID, type: PreferenceType.store, key: 'ret-shoprite-berea', on: true });
    setFavourite(db, { userId: USER_ID, type: PreferenceType.category, key: 'Staples', on: true });
    // A second tap on the same favourite is not a second row.
    setFavourite(db, { userId: USER_ID, type: PreferenceType.store, key: 'ret-shoprite-berea', on: true });

    expect(favouritesFor(db, USER_ID)).toEqual({
      retailerIds: new Set(['ret-shoprite-berea']),
      categories: new Set(['Staples']),
    });

    setFavourite(db, { userId: USER_ID, type: PreferenceType.store, key: 'ret-shoprite-berea', on: false });

    expect(favouritesFor(db, USER_ID).retailerIds.size).toBe(0);
    expect(pendingDeletions(db, USER_ID).map((d) => d.table)).toEqual(['user_preference']);
    expect(outboxCounts(db, USER_ID).deletions).toBe(1);
  });
});

describe('purchaseAffinityFor', () => {
  it('is favourite shops and aisles plus the brands and shops actually bought from', () => {
    setFavourite(db, { userId: USER_ID, type: PreferenceType.category, key: 'Dairy', on: true });
    const groceries = pocketsIn(db, currentAllowanceFor(db, USER_ID, NOW)!.allowanceId)[0];
    recordSpend(db, {
      transactionId: 'spend-bread',
      pocketId: groceries.pocketId!,
      amount: Money.rands(20),
      occurredAt: NOW,
      productId: 'prd-white-bread-loaf-700g',
      retailerId: 'ret-boxer-superstores-cbd',
    });

    const affinity = purchaseAffinityFor(db, USER_ID);

    expect(affinity.categories).toEqual(new Set(['Dairy']));
    expect(affinity.retailerIds).toEqual(new Set(['ret-boxer-superstores-cbd']));
    expect(affinity.brands).toEqual(new Set(['Albany']));
  });

  it('is empty for a student with no favourites and no catalogue buys', () => {
    expect(purchaseAffinityFor(db, USER_ID).isEmpty).toBe(true);
  });
});
