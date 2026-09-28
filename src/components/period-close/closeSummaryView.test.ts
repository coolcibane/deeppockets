import { describe, expect, it } from 'vitest';

import { AllowancePeriod } from '../../domain/dates';
import { Money } from '../../domain/money';
import { PayoutStatus, RolloverAction } from '../../domain/models/enums';
import type { CloseMove, CloseSummary } from '../../db/periodClose';
import { closeSummaryView, monthOf } from './closeSummaryView';

const AUGUST = new AllowancePeriod(new Date(2025, 7, 1), new Date(2025, 8, 4));
const SEPTEMBER = new AllowancePeriod(new Date(2025, 8, 5), new Date(2025, 9, 2));

function move(overrides: Partial<CloseMove> & Pick<CloseMove, 'pocketName' | 'action'>): CloseMove {
  return {
    templateId: `tpl-${overrides.pocketName}`,
    colourIndex: 0,
    iconKey: 'shopping-basket',
    amount: Money.rands(100),
    goalName: null,
    goalIsSystem: false,
    wasUserOverride: false,
    ...overrides,
  };
}

function summary(moves: CloseMove[], { opened = true } = {}): CloseSummary {
  const total = (action: RolloverAction) =>
    Money.sum(moves.filter((m) => m.action === action).map((m) => m.amount));
  return {
    closed: {
      allowanceId: 'aug',
      amount: Money.rands(3000),
      period: AUGUST,
      payoutStatus: PayoutStatus.active,
      isClosed: true,
    },
    opened: opened
      ? {
          allowanceId: 'sep',
          amount: Money.rands(3000),
          period: SEPTEMBER,
          payoutStatus: PayoutStatus.active,
          isClosed: false,
        }
      : null,
    moves,
    carried: total(RolloverAction.carryOver),
    swept: total(RolloverAction.sweepToSavings),
    reset: total(RolloverAction.reset),
  };
}

describe('monthOf', () => {
  it('names a period for the month of its first Friday, not the month it ends in', () => {
    expect(monthOf(AUGUST)).toBe('August');
    expect(monthOf(SEPTEMBER)).toBe('September');
  });
});

describe('closeSummaryView', () => {
  it('titles the screen for the month that closed and names the one that opened', () => {
    const view = closeSummaryView(summary([]));
    expect(view.title).toBe('August closed');
    expect(view.openedMonth).toBe('September');
    expect(view.intro).toContain('September allowance of');
    expect(view.intro).toContain(Money.rands(3000).format());
  });

  it('says there was nothing left rather than drawing empty groups', () => {
    const view = closeSummaryView(summary([]));
    expect(view.groups).toHaveLength(0);
    expect(view.nothingLeft).toContain('nothing to carry or save');
  });

  it('groups kept, saved and let go, in that order, each labelled with its own total', () => {
    const view = closeSummaryView(
      summary([
        move({ pocketName: 'Savings', action: RolloverAction.reset, amount: Money.rands(50) }),
        move({ pocketName: 'Groceries', action: RolloverAction.carryOver, amount: Money.rands(120) }),
        move({ pocketName: 'Data', action: RolloverAction.carryOver, amount: Money.rands(30) }),
        move({
          pocketName: 'Transport',
          action: RolloverAction.sweepToSavings,
          amount: Money.rands(75),
          goalName: 'Laptop',
        }),
      ])
    );

    expect(view.nothingLeft).toBeNull();
    expect(view.groups.map((g) => g.key)).toEqual([
      RolloverAction.carryOver,
      RolloverAction.sweepToSavings,
      RolloverAction.reset,
    ]);
    expect(view.groups[0].label).toBe(`Carried into September · ${Money.rands(150).format()}`);
    expect(view.groups[0].entries.map((e) => e.title)).toEqual(['Groceries', 'Data']);
    expect(view.groups[1].entries[0].detail).toBe('To Laptop');
    expect(view.groups[2].entries[0].detail).toBe('Savings starts fresh each month');
  });

  it('explains a sweep into the pot the app made, rather than presenting it as the student’s goal', () => {
    const view = closeSummaryView(
      summary([
        move({
          pocketName: 'Gym',
          action: RolloverAction.sweepToSavings,
          goalName: 'Carried over',
          goalIsSystem: true,
        }),
      ])
    );
    expect(view.groups[0].entries[0].detail).toContain('kept for you');
  });

  it('still reads when the opened month has since gone', () => {
    const view = closeSummaryView(
      summary([move({ pocketName: 'Groceries', action: RolloverAction.carryOver })], { opened: false })
    );
    expect(view.openedMonth).toBeNull();
    expect(view.groups[0].label.startsWith('Carried over')).toBe(true);
    expect(view.intro).not.toContain('allowance of');
  });
});
