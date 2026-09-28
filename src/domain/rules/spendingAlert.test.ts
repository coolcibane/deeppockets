import { describe, expect, it } from 'vitest';

import { AllowancePeriod } from '../dates';
import { PocketBuilder } from '../testing/pocketFixtures';
import { ALERT_HOUR, nextAlertTime, plannedAlertFor } from './spendingAlert';
import { calculateVelocity } from './velocity';

const period = new AllowancePeriod(new Date(2025, 8, 5), new Date(2025, 9, 2));
const asOf = new Date(2025, 8, 15, 10);

describe('the spending notification', () => {
  it('is for 18:00 today, or tomorrow once 18:00 has passed', () => {
    expect(nextAlertTime(new Date(2025, 8, 15, 9, 30))).toEqual(new Date(2025, 8, 15, ALERT_HOUR));
    expect(nextAlertTime(new Date(2025, 8, 15, 18, 0))).toEqual(new Date(2025, 8, 16, ALERT_HOUR));
    expect(nextAlertTime(new Date(2025, 8, 15, 23, 59))).toEqual(new Date(2025, 8, 16, ALERT_HOUR));
  });

  it('is planned only when the pace does not reach payday, in Home’s own words', () => {
    const fast = calculateVelocity({
      pockets: [PocketBuilder.named('Groceries').allocatedRands(3000).spentRands(2000).build()],
      period,
      asOf,
    });
    const steady = calculateVelocity({
      pockets: [PocketBuilder.named('Groceries').allocatedRands(3000).spentRands(500).build()],
      period,
      asOf,
    });

    const planned = plannedAlertFor(fast, asOf);
    expect(planned?.title).toBe('This rate does not reach payday');
    expect(planned?.body).toMatch(/^You are spending R[\d ]+,\d\d a day\. Keep that up and you are R[\d ]+,\d\d short before the \d+ days are out\.$/);
    expect(planned?.at).toEqual(new Date(2025, 8, 15, ALERT_HOUR));
    expect(plannedAlertFor(steady, asOf)).toBeNull();
  });
});
