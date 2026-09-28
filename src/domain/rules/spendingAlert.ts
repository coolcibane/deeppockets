/**
 * The one notification the app sends (defaults approved 2026-09-28): that
 * the month, at its current pace, does not reach payday.
 *
 * Local only — scheduled on the phone, no server, no push. Off until the
 * student turns it on in Profile. At most one a day: the phone never holds
 * more than one scheduled, it is re-planned every time Home reads the month,
 * and it is for `ALERT_HOUR` today, or tomorrow once that has passed. When
 * the pace does reach payday there is nothing scheduled at all.
 *
 * The words are Home's own pace alert, the same sentence the student already
 * sees in the app, so the notification says nothing the app does not.
 *
 * Pure: the scheduling is `lib/spendingAlert.ts`.
 */

import type { VelocitySnapshot } from './velocity';

/** 18:00 — after lectures, before the evening's spending. Approved 2026-09-28. */
export const ALERT_HOUR = 18;

export interface PlannedAlert {
  readonly at: Date;
  readonly title: string;
  readonly body: string;
}

/** When the next alert may go: today at `ALERT_HOUR`, or tomorrow once that has passed. */
export function nextAlertTime(now: Date): Date {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), ALERT_HOUR);
  return now < today ? today : new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, ALERT_HOUR);
}

export function plannedAlertFor(velocity: VelocitySnapshot, now: Date): PlannedAlert | null {
  if (!velocity.willRunShort) return null;
  const days = `${velocity.daysRemaining} ${velocity.daysRemaining === 1 ? 'day' : 'days'}`;
  return {
    at: nextAlertTime(now),
    title: 'This rate does not reach payday',
    body: `You are spending ${velocity.burnRate.format()} a day. Keep that up and you are ${velocity.projectedShortfall.abs.format()} short before the ${days} are out.`,
  };
}
