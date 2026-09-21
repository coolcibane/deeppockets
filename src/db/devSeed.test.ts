import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// `client.ts` reaches for expo-sqlite and expo-crypto, neither of which loads
// under Node. Only `newId` is used from it here, and a counter is a better id
// for a test anyway: the rows it writes are then the same on every run.
let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `seeded-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

const { clearDemoData, seedDemoMonth } = await import('./devSeed');
const { currentAllowanceFor, pocketsIn } = await import('./pockets');
const { ledgerSpendFor, storedSpendFor } = await import('./ledger');
const { mockupMonth } = await import('../domain/testing/pocketFixtures');
const { calculateTotal } = await import('../domain/rules/pocketCalculations');
const { createTestDatabase } = await import('./testing/nodeSqliteClient');
type Database = import('./types').Database;

/**
 * The dev seeder is how Home is looked at on a handset before onboarding
 * exists, so a seeder that throws is a phase nobody can review. It also has to
 * write a month the *rules* accept, not just one SQLite accepts.
 */

let db: Database;
let close: () => void;
const USER_ID = 'user-under-test';

beforeEach(() => {
  nextId = 0;
  const created = createTestDatabase();
  db = created.db;
  close = created.close;
});

afterEach(() => close());

describe('seedDemoMonth', () => {
  it('writes a month the read layer can find', () => {
    seedDemoMonth(db, USER_ID, 'Naledi');

    const allowance = currentAllowanceFor(db, USER_ID, new Date());
    expect(allowance).not.toBeNull();
    expect(allowance!.period.contains(new Date())).toBe(true);

    const pockets = pocketsIn(db, allowance!.allowanceId);
    expect(pockets.map((p) => p.name)).toEqual(mockupMonth().map((p) => p.name));
  });

  it('derives spent_amount from the ledger rather than writing it', () => {
    seedDemoMonth(db, USER_ID, 'Naledi');
    const allowance = currentAllowanceFor(db, USER_ID, new Date())!;

    for (const pocket of pocketsIn(db, allowance.allowanceId)) {
      const stored = storedSpendFor(db, pocket.pocketId!);
      // The invariant the whole ledger exists to protect.
      expect(stored, pocket.name).toEqual(ledgerSpendFor(db, pocket.pocketId!));
      expect(pocket.spent, pocket.name).toEqual(stored);
    }
  });

  it('reproduces the fixture month the rules were written against', () => {
    seedDemoMonth(db, USER_ID, 'Naledi');
    const allowance = currentAllowanceFor(db, USER_ID, new Date())!;
    const read = pocketsIn(db, allowance.allowanceId);

    // Same figures in, same health out — the seeded month and the in-memory
    // fixture must rank identically or the screens are being shown something
    // the tests never see.
    expect(calculateTotal(read).remaining).toEqual(calculateTotal(mockupMonth()).remaining);
    expect(read.map((p) => p.iconKey)).toEqual(mockupMonth().map((p) => p.iconKey));
    expect(read.map((p) => p.colourIndex)).toEqual(mockupMonth().map((p) => p.colourIndex));
  });

  it('is repeatable — seeding twice leaves one month, not two', () => {
    seedDemoMonth(db, USER_ID, 'Naledi');
    seedDemoMonth(db, USER_ID, 'Naledi');

    const allowance = currentAllowanceFor(db, USER_ID, new Date())!;
    expect(pocketsIn(db, allowance.allowanceId)).toHaveLength(mockupMonth().length);
  });
});

describe('clearDemoData', () => {
  it('takes the whole student with it, back to the empty state', () => {
    seedDemoMonth(db, USER_ID, 'Naledi');
    clearDemoData(db, USER_ID);

    expect(currentAllowanceFor(db, USER_ID, new Date())).toBeNull();
  });
});
