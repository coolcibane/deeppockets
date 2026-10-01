/**
 * Home's hero, as figures: what the two views say.
 *
 * Moved out of the Home screen (2026-09-30) unchanged, so the figures the hero
 * is handed can be tested without React or the theme's motion — above all that
 * Per day is what is left ÷ days to payday, floored, however the month has
 * moved since Home was mounted. The hero draws these figures; at rest it draws
 * them as plain text, so what it shows is what it was given (`Hero.tsx`).
 */

import type { CurrentAllowance } from '../../db/pockets';
import { periodDays } from '../../domain/dates';
import type { calculateTotal } from '../../domain/rules/pocketCalculations';
import { perDayUntilPayday, type VelocitySnapshot } from '../../domain/rules/velocity';
import { decided } from '../../theme/derived';
import type { HeroProps } from '../../theme/primitives/Hero';
import { formatMoney } from '../../theme/tokens/typography';

type Total = ReturnType<typeof calculateTotal>;

/**
 * §7.1's hero, and §7.10's hero-bearing empty when there is money but no pocket
 * to put it in — "the money exists, so hiding the balance would be the wrong
 * reassurance".
 *
 * Two views since 2026-09-30, and a tap switches them: **Remaining** — the
 * balance, of the allowance, days to payday, one meter — and **Per day** —
 * what is left ÷ days to payday with the cents floored (`perDayUntilPayday`),
 * over one meter segment per day of the period. The Unallocated hero has no
 * second view: with nothing in a pocket there is nothing to divide.
 */
export function heroFor(
  total: Total,
  velocity: VelocitySnapshot,
  allowance: CurrentAllowance,
  hasPockets: boolean
): HeroProps {
  if (!hasPockets) {
    // Deliberately not `spentOut`: there is money and no pocket holding it, so
    // the empty track is the true reading here. Nothing has been spent.
    return { overLabel: 'Unallocated', amountCents: 0, level: 0, health: 'critical' };
  }

  const toPayday = `${velocity.daysRemaining} ${velocity.daysRemaining === 1 ? 'day' : 'days'} to payday`;
  // Resolved 2026-09-11: an overspent total shows R0,00 in ink; the overspend
  // lives only on the "Over by" line, and no minus glyph enters money.
  const remaining = total.over && decided.overspentAmount === 'zero' ? 0 : total.remaining.cents;

  return {
    overLabel: 'Remaining',
    amountCents: remaining,
    over: total.over,
    overspendCents: total.overspend.cents,
    subLine: `of ${formatMoney(allowance.amount.cents)} · ${toPayday}`,
    level: total.level,
    health: total.health,
    spentOut: total.spentOut,
    perDay: {
      overLabel: 'Per day',
      amountCents: perDayUntilPayday(velocity.allowanceRemaining, velocity.daysRemaining).cents,
      subLine: `${formatMoney(remaining)} left · ${toPayday}`,
      days: periodDays(allowance.period, new Date()),
    },
  };
}
