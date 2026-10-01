import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { isoDate } from '../../db/conversions';
import { recordSpend } from '../../db/ledger';
import { currentAllowanceFor, pocketsIn } from '../../db/pockets';
import { allowance, appUser, budgetPocket, userPocketTemplate } from '../../db/schema';
import { createTestDatabase } from '../../db/testing/nodeSqliteClient';
import type { Database } from '../../db/types';
import { Money } from '../../domain/money';
import { PayoutStatus } from '../../domain/models/enums';
import { calculateTotal } from '../../domain/rules/pocketCalculations';
import { calculateVelocity } from '../../domain/rules/velocity';
import { formatMoney } from '../../theme/tokens/typography';
import { heroFor } from './heroFor';

/**
 * The figures Home hands its hero, read the way Home reads them: `usePeriod`
 * reads the month again whenever Home comes back into focus, while Home itself
 * stays mounted. So a spend logged from another screen reaches the hero as new
 * figures on a hero that was already there — and Per day has to be what is
 * left ÷ days to payday, floored, every time.
 */

let db: Database;
let close: () => void;

const USER_ID = 'user-naledi';
/** 5 September 2025 is the first Friday; the period runs to 2 October. */
const PERIOD_START = new Date(2025, 8, 5);
const PERIOD_END = new Date(2025, 9, 2);
/** 30 September: three days to payday, counting today. */
const TODAY = new Date(2025, 8, 30, 10, 35);
const NOW = PERIOD_START.getTime();

function seed(): void {
  db.insert(appUser)
    .values({ userId: USER_ID, displayName: 'Naledi', pinHash: 'not-a-real-hash', createdAt: NOW, updatedAt: NOW })
    .run();
  db.insert(allowance)
    .values({
      allowanceId: 'allowance-2025-09',
      userId: USER_ID,
      periodStart: isoDate(PERIOD_START),
      periodEnd: isoDate(PERIOD_END),
      amountCents: Money.rands(3000).cents,
      payoutStatus: PayoutStatus.active,
      createdAt: NOW,
      updatedAt: NOW,
    })
    .run();
  [
    { templateId: 'tpl-groceries', pocketId: 'pocket-groceries', name: 'Groceries', cents: 140000 },
    { templateId: 'tpl-transport', pocketId: 'pocket-transport', name: 'Transport', cents: 60000 },
  ].forEach((pocket, displayOrder) => {
    db.insert(userPocketTemplate)
      .values({
        templateId: pocket.templateId,
        userId: USER_ID,
        name: pocket.name,
        isEssential: true,
        colourIndex: displayOrder,
        displayOrder,
        createdAt: NOW,
        updatedAt: NOW,
      })
      .run();
    db.insert(budgetPocket)
      .values({
        pocketId: pocket.pocketId,
        allowanceId: 'allowance-2025-09',
        templateId: pocket.templateId,
        allocatedAmount: pocket.cents,
        createdAt: NOW,
        updatedAt: NOW,
      })
      .run();
  });
}

/** What Home computes on each read: the month's pockets, their total, the pace, and the hero. */
function homeReads() {
  const current = currentAllowanceFor(db, USER_ID, TODAY);
  if (current === null) throw new Error('no month covers today');
  const pockets = pocketsIn(db, current.allowanceId);
  const total = calculateTotal(pockets);
  const velocity = calculateVelocity({ pockets, period: current.period, asOf: TODAY });
  return { total, velocity, hero: heroFor(total, velocity, current, pockets.length > 0) };
}

beforeEach(() => {
  const created = createTestDatabase();
  db = created.db;
  close = created.close;
  seed();
});

afterEach(() => close());

describe('the hero’s figures', () => {
  it('say Per day is what is left ÷ days to payday, floored, before and after a spend', () => {
    const before = homeReads();
    expect(before.velocity.daysRemaining).toBe(3);
    // R2 000 over three days: R666,66, not R666,67.
    expect(before.hero.amountCents).toBe(200000);
    expect(before.hero.perDay?.amountCents).toBe(66666);

    // Logged from another screen while Home stays mounted; Home reads again on focus.
    recordSpend(db, {
      transactionId: 'txn-groceries',
      pocketId: 'pocket-groceries',
      amount: Money.fromRands(355.05),
      occurredAt: TODAY,
    });
    const after = homeReads();

    expect(after.hero.amountCents).toBe(164495);
    expect(after.hero.perDay?.amountCents).toBe(Math.floor(after.total.remaining.cents / after.velocity.daysRemaining));
    expect(after.hero.perDay?.amountCents).toBe(54831);
    expect(after.hero.perDay?.subLine).toBe(`${formatMoney(164495)} left · 3 days to payday`);
  });

  it('never gives Per day more than is left', () => {
    recordSpend(db, {
      transactionId: 'txn-groceries',
      pocketId: 'pocket-groceries',
      amount: Money.fromRands(1300),
      occurredAt: TODAY,
    });
    const { hero } = homeReads();
    expect(hero.perDay?.amountCents).toBeLessThanOrEqual(hero.amountCents);
  });
});
