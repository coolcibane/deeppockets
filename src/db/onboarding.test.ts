import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let nextId = 0;
vi.mock('./client', () => ({
  newId: () => `generated-${(nextId += 1)}`,
  DATABASE_NAME: 'test.db',
}));

import { Money } from '../domain/money';
import { PocketHealth } from '../domain/models/pocketHealth';
import {
  AnswerKey,
  POCKET_CATALOGUE,
  defaultSelection,
  suggestionsFor,
} from '../domain/models/pocketCatalogue';
import { MAXIMUM_POCKETS, MINIMUM_POCKETS } from '../domain/rules/allocation';
import { calculatePocket, calculateTotal } from '../domain/rules/pocketCalculations';
import { activeTemplatesFor, currentAllowanceFor, pocketsIn } from './pockets';
import { appUser, budgetPocket, userPocketTemplate } from './schema';
import { createTestDatabase } from './testing/nodeSqliteClient';
import type { Database } from './types';

const { writeOnboarding } = await import('./onboarding');

/**
 * What a student has on their phone the moment onboarding finishes.
 *
 * The assertions go through `pockets.ts` and the domain rules rather than
 * through columns, because the thing that was broken was never "did a row
 * land" — it was that a published build opened empty. What matters is that
 * Home, reading the ordinary way, finds a funded month.
 */

let db: Database;
let close: () => void;

const NOW = new Date(2025, 8, 20, 9, 0);

const DRAFT = {
  userId: 'user-naledi',
  displayName: 'Naledi',
  pinHash: 'sha256-of-a-pin',
  biometricEnabled: true,
  pockets: [
    { name: 'Groceries', iconKey: 'shopping-basket', colourIndex: 0, essential: true },
    { name: 'Transport', iconKey: 'bus', colourIndex: 3, essential: true },
    { name: 'Data & airtime', iconKey: 'signal', colourIndex: 5, essential: true },
    { name: 'Savings', iconKey: 'piggy-bank', colourIndex: 6, essential: false },
  ],
  amount: Money.rands(3000),
  asOf: NOW,
};

beforeEach(() => {
  nextId = 0;
  ({ db, close } = createTestDatabase());
});

afterEach(() => close());

describe('writeOnboarding', () => {
  it('lands the student on a Home with money on it', () => {
    writeOnboarding(db, DRAFT);

    const allowance = currentAllowanceFor(db, DRAFT.userId, NOW);
    expect(allowance).not.toBeNull();
    expect(allowance!.amount).toEqual(Money.rands(3000));

    const pockets = pocketsIn(db, allowance!.allowanceId);
    expect(pockets).toHaveLength(4);

    // The hero, drawn exactly as Home draws it.
    const total = calculateTotal(pockets);
    expect(total.unfunded).toBe(false);
    expect(total.over).toBe(false);
    expect(total.health).toBe(PocketHealth.healthy);
    expect(total.remaining).toEqual(Money.rands(3000));
  });

  it('funds every pocket, so none opens reading as never funded', () => {
    writeOnboarding(db, DRAFT);
    const allowance = currentAllowanceFor(db, DRAFT.userId, NOW)!;

    for (const pocket of pocketsIn(db, allowance.allowanceId)) {
      const calculation = calculatePocket(pocket);
      expect(calculation.unfunded, pocket.name).toBe(false);
      expect(calculation.spentOut, pocket.name).toBe(false);
      expect(pocket.allocated.isPositive, pocket.name).toBe(true);
    }
  });

  it('splits to the cent, so the pockets add up to the allowance', () => {
    // R3 000 over 7 pockets does not divide evenly.
    writeOnboarding(db, {
      ...DRAFT,
      pockets: POCKET_CATALOGUE.slice(0, 7).map((entry) => ({
        name: entry.name,
        iconKey: entry.iconKey,
        colourIndex: entry.colourIndex,
        essential: entry.essential,
      })),
    });

    const allowance = currentAllowanceFor(db, DRAFT.userId, NOW)!;
    const pockets = pocketsIn(db, allowance.allowanceId);
    expect(Money.sum(pockets.map((pocket) => pocket.allocated))).toEqual(
      allowance.amount
    );
  });

  it('keeps the order of the review step the student confirmed', () => {
    writeOnboarding(db, DRAFT);
    const allowance = currentAllowanceFor(db, DRAFT.userId, NOW)!;

    expect(pocketsIn(db, allowance.allowanceId).map((p) => p.name)).toEqual(
      DRAFT.pockets.map((pocket) => pocket.name)
    );
    expect(activeTemplatesFor(db, DRAFT.userId).map((t) => t.name)).toEqual(
      DRAFT.pockets.map((pocket) => pocket.name)
    );
  });

  it('carries each pocket\'s glyph, hue and essential flag through', () => {
    writeOnboarding(db, DRAFT);

    const rows = db
      .select()
      .from(userPocketTemplate)
      .all()
      .sort((a, b) => a.displayOrder - b.displayOrder);

    expect(rows.map((row) => row.iconKey)).toEqual(
      DRAFT.pockets.map((pocket) => pocket.iconKey)
    );
    expect(rows.map((row) => row.colourIndex)).toEqual(
      DRAFT.pockets.map((pocket) => pocket.colourIndex)
    );
    expect(rows.map((row) => row.isEssential)).toEqual(
      DRAFT.pockets.map((pocket) => pocket.essential)
    );
  });

  it('records the PIN hash and the biometric choice, and stamps onboarding done', () => {
    writeOnboarding(db, DRAFT);

    const [row] = db.select().from(appUser).all();
    expect(row.pinHash).toBe('sha256-of-a-pin');
    expect(row.biometricEnabled).toBe(true);
    expect(row.onboardedAt).toBe(NOW.getTime());
  });

  it('writes nothing at all when any part of it fails', () => {
    // Two pockets with one name: idx_template_user_name rejects the second,
    // three writes into the sequence.
    expect(() =>
      writeOnboarding(db, {
        ...DRAFT,
        pockets: [
          DRAFT.pockets[0],
          DRAFT.pockets[1],
          { ...DRAFT.pockets[0] },
        ],
      })
    ).toThrow();

    // Nothing, not even the student row that was written first. A surviving
    // allowance would send them past onboarding to an empty Home.
    expect(db.select().from(appUser).all()).toHaveLength(0);
    expect(db.select().from(userPocketTemplate).all()).toHaveLength(0);
    expect(db.select().from(budgetPocket).all()).toHaveLength(0);
    expect(currentAllowanceFor(db, DRAFT.userId, NOW)).toBeNull();
  });

  it('rolls back a split that breaks BR-09 rather than half-writing it', () => {
    expect(() =>
      writeOnboarding(db, { ...DRAFT, pockets: DRAFT.pockets.slice(0, 2) })
    ).toThrow();

    expect(db.select().from(appUser).all()).toHaveLength(0);
    expect(currentAllowanceFor(db, DRAFT.userId, NOW)).toBeNull();
  });

  it('writes a pocket the student invented exactly like a suggested one', () => {
    // "Custom pockets are PocketTemplates like any other" — this is what that
    // has to mean downstream: nothing about the row says where it came from.
    writeOnboarding(db, {
      ...DRAFT,
      pockets: [
        ...DRAFT.pockets.slice(0, 3),
        { name: 'Braai fund', iconKey: 'beer', colourIndex: 8, essential: false },
      ],
    });

    const allowance = currentAllowanceFor(db, DRAFT.userId, NOW)!;
    const pockets = pocketsIn(db, allowance.allowanceId);
    const braai = pockets.find((pocket) => pocket.name === 'Braai fund')!;

    expect(braai).toBeDefined();
    expect(braai.iconKey).toBe('beer');
    expect(braai.colourIndex).toBe(8);
    expect(braai.isEssential).toBe(false);
    // Funded like the rest: it took its share of the even split.
    expect(braai.allocated).toEqual(Money.rands(750));
    expect(calculatePocket(braai).unfunded).toBe(false);
    // And it is last, because it was added last.
    expect(braai.displayOrder).toBe(3);
  });

  it('keeps a custom pocket in the order step 3 listed it', () => {
    writeOnboarding(db, {
      ...DRAFT,
      pockets: [
        DRAFT.pockets[0],
        DRAFT.pockets[1],
        { name: 'Stokvel', iconKey: 'heart-handshake', colourIndex: 6, essential: false },
        { name: 'Braai fund', iconKey: 'beer', colourIndex: 8, essential: false },
      ],
    });

    const allowance = currentAllowanceFor(db, DRAFT.userId, NOW)!;
    expect(pocketsIn(db, allowance.allowanceId).map((p) => p.name)).toEqual([
      'Groceries',
      'Transport',
      'Stokvel',
      'Braai fund',
    ]);
  });

  it('refuses a draft with no pockets', () => {
    expect(() => writeOnboarding(db, { ...DRAFT, pockets: [] })).toThrow(
      /at least one pocket/
    );
  });

  it('runs for every starting set the questionnaire can produce', () => {
    // The default selection is what most students will accept unchanged, so
    // every path through step 2 has to end in a month that writes.
    const keys = Object.values(AnswerKey);

    for (let mask = 0; mask < 1 << keys.length; mask++) {
      const answers = new Set(keys.filter((_, i) => (mask & (1 << i)) !== 0));
      const suggestions = suggestionsFor(answers);
      const chosen = defaultSelection(suggestions, {
        minimum: MINIMUM_POCKETS,
        maximum: MAXIMUM_POCKETS,
      });
      const pockets = suggestions
        .filter((entry) => chosen.has(entry.id))
        .map((entry) => ({
          name: entry.name,
          iconKey: entry.iconKey,
          colourIndex: entry.colourIndex,
          essential: entry.essential,
        }));

      const fresh = createTestDatabase();
      try {
        nextId = 0;
        writeOnboarding(fresh.db, { ...DRAFT, pockets });
        const allowance = currentAllowanceFor(fresh.db, DRAFT.userId, NOW)!;
        const total = calculateTotal(pocketsIn(fresh.db, allowance.allowanceId));
        expect(total.remaining, [...answers].join(',')).toEqual(Money.rands(3000));
      } finally {
        fresh.close();
      }
    }
  });
});
