/**
 * What the period-close summary says, as data.
 *
 * `closeSummaryFor` reads what the close did; this turns it into the words the
 * screen draws. Kept apart from the screen, and free of React and the theme,
 * so the sentences are tested — they are the whole point of the screen, and a
 * student told "R500 carried" when it was swept has been told something false
 * about their money.
 */

import type { AllowancePeriod } from '../../domain/dates';
import type { Money } from '../../domain/money';
import { RolloverAction } from '../../domain/models/enums';
import { CalendarMonth } from '../../domain/rules/calendar';
import type { CloseMove, CloseSummary } from '../../db/periodClose';

export interface SummaryEntry {
  readonly key: string;
  readonly title: string;
  readonly detail: string;
  readonly amountCents: number;
}

export interface SummaryGroup {
  readonly key: RolloverAction;
  /** The §3.1 `label` over the group, with its total. */
  readonly label: string;
  readonly entries: readonly SummaryEntry[];
}

export interface CloseSummaryView {
  /** "August closed" */
  readonly title: string;
  readonly intro: string;
  /** In the order a student reads a month's leftovers: kept, saved, let go. */
  readonly groups: readonly SummaryGroup[];
  /** "September", for the button that opens Allocate. Null if it is gone. */
  readonly openedMonth: string | null;
  /** Set when nothing was left to move, and said instead of the groups. */
  readonly nothingLeft: string | null;
}

/** A period is named for the month its first Friday falls in. */
export function monthOf(period: AllowancePeriod): string {
  return CalendarMonth.monthNames[period.start.getMonth()];
}

export function closeSummaryView(summary: CloseSummary): CloseSummaryView {
  const closedMonth = monthOf(summary.closed.period);
  const openedMonth = summary.opened === null ? null : monthOf(summary.opened.period);

  const intro =
    summary.opened === null
      ? `${closedMonth} is over. This is what happened to what was left in each pocket.`
      : `Your ${openedMonth} allowance of ${summary.opened.amount.format()} is in — the same as ` +
        `${closedMonth}'s, which you can change in Profile. Every pocket starts ${openedMonth} ` +
        `with nothing allocated, plus anything carried over below.`;

  const groups: SummaryGroup[] = [];
  const add = (key: RolloverAction, label: string, detail: (move: CloseMove) => string) => {
    const moves = summary.moves.filter((move) => move.action === key);
    if (moves.length === 0) return;
    groups.push({
      key,
      label: `${label} · ${totalFor(summary, key).format()}`,
      entries: moves.map((move) => ({
        key: `${key}-${move.templateId}`,
        title: move.pocketName,
        detail: detail(move),
        amountCents: move.amount.cents,
      })),
    });
  };

  add(
    RolloverAction.carryOver,
    openedMonth === null ? 'Carried over' : `Carried into ${openedMonth}`,
    (move) => `Stays in ${move.pocketName}`
  );
  add(RolloverAction.sweepToSavings, 'Swept to savings', (move) =>
    move.goalIsSystem
      ? `To ${move.goalName ?? 'savings'} — kept for you, because there was no goal to put it in`
      : `To ${move.goalName ?? 'savings'}`
  );
  add(RolloverAction.reset, 'Not carried over', (move) =>
    move.wasUserOverride
      ? `You chose to let ${move.pocketName} start fresh this month`
      : `${move.pocketName} starts fresh each month`
  );

  return {
    title: `${closedMonth} closed`,
    intro,
    groups,
    openedMonth,
    nothingLeft:
      summary.moves.length === 0
        ? `Every pocket ended ${closedMonth} at R0,00 or past it, so there was nothing to carry or save.`
        : null,
  };
}

/** The summary's own totals, so a group's label and the conservation check agree. */
function totalFor(summary: CloseSummary, key: RolloverAction): Money {
  switch (key) {
    case RolloverAction.carryOver:
      return summary.carried;
    case RolloverAction.sweepToSavings:
      return summary.swept;
    case RolloverAction.reset:
      return summary.reset;
  }
}
