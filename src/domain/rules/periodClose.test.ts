import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { RolloverAction, RolloverPolicy } from '../models/enums';
import { PocketBuilder, goal } from '../testing/pocketFixtures';
import {
  CARRIED_OVER_GOAL_NAME,
  PocketCloseDecision,
  closePeriod,
} from './periodClose';

/** T-78 .. T-93 — the period close (Step 6). */

/** Dart's `.single`: exactly one, or the assertion itself is wrong. */
function single<T>(items: readonly T[]): T {
  expect(items).toHaveLength(1);
  return items[0];
}

// Three pockets with a surplus each, one policy apiece. These are builders,
// so every test gets a fresh Pocket rather than sharing mutable state.
const carryOver = PocketBuilder.named('Groceries', { templateId: 'tpl-groc' })
  .id('pocket-groc')
  .order(0)
  .policy(RolloverPolicy.carryOver)
  .allocatedRands(1400)
  .spentRands(880); // R520 surplus

const sweeper = PocketBuilder.named('Toiletries', { templateId: 'tpl-toil' })
  .id('pocket-toil')
  .order(1)
  .policy(RolloverPolicy.sweepToSavings)
  .allocatedRands(300)
  .spentRands(208); // R92 surplus

const resetter = PocketBuilder.named('Takeaways', { templateId: 'tpl-fun' })
  .id('pocket-fun')
  .order(2)
  .policy(RolloverPolicy.reset)
  .allocatedRands(500)
  .spentRands(327); // R173 surplus

describe('policies', () => {
  it('T-78 CARRY_OVER makes the surplus next period carried-in', () => {
    const result = closePeriod({
      pockets: [carryOver.build()],
      activeTemplates: [carryOver.build()],
      goals: [],
    });

    expect(single(result.nextPeriodPockets).templateId).toBe('tpl-groc');
    expect(single(result.nextPeriodPockets).carriedIn).toEqual(Money.rands(520));
    expect(single(result.rollovers).action).toBe(RolloverAction.carryOver);
    expect(single(result.rollovers).surplus).toEqual(Money.rands(520));
    expect(result.totalCarriedForward).toEqual(Money.rands(520));
  });

  it('T-79 SWEEP_TO_SAVINGS credits the default-flagged goal', () => {
    const result = closePeriod({
      pockets: [sweeper.build()],
      activeTemplates: [sweeper.build()],
      goals: [
        goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true }),
        goal('Home ticket', { id: 'goal-home' }),
      ],
    });

    expect(single(result.goalCredits).goalId).toBe('goal-laptop');
    expect(single(result.goalCredits).amount).toEqual(Money.rands(92));
    expect(single(result.rollovers).action).toBe(RolloverAction.sweepToSavings);
    expect(single(result.rollovers).goalId).toBe('goal-laptop');
    // Nothing carried, because the money went to the goal.
    expect(single(result.nextPeriodPockets).carriedIn).toEqual(Money.zero);
  });

  it('T-80 a nominated goal beats the default-flagged one', () => {
    const result = closePeriod({
      pockets: [sweeper.build()],
      activeTemplates: [sweeper.build()],
      goals: [
        goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true }),
        goal('Home ticket', { id: 'goal-home' }),
      ],
      decisions: [
        new PocketCloseDecision({
          templateId: 'tpl-toil',
          policy: RolloverPolicy.sweepToSavings,
          nominatedGoalId: 'goal-home',
        }),
      ],
    });

    expect(single(result.goalCredits).goalId).toBe('goal-home');
  });

  it('T-81 a sweep with no savings goal configured falls back to a carry', () => {
    // The money must not vanish because the student never made a goal.
    const result = closePeriod({
      pockets: [sweeper.build()],
      activeTemplates: [sweeper.build()],
      goals: [],
    });

    expect(result.goalCredits).toEqual([]);
    expect(single(result.rollovers).action).toBe(RolloverAction.carryOver);
    expect(single(result.rollovers).goalId).toBeNull();
    expect(single(result.nextPeriodPockets).carriedIn).toEqual(Money.rands(92));
  });

  it('T-82 a sweep naming a goal that no longer exists falls back too', () => {
    const result = closePeriod({
      pockets: [sweeper.build()],
      activeTemplates: [sweeper.build()],
      goals: [goal('Laptop', { id: 'goal-laptop' })],
      decisions: [
        new PocketCloseDecision({
          templateId: 'tpl-toil',
          policy: RolloverPolicy.sweepToSavings,
          nominatedGoalId: 'goal-deleted',
        }),
      ],
    });

    expect(single(result.rollovers).action).toBe(RolloverAction.carryOver);
    expect(single(result.nextPeriodPockets).carriedIn).toEqual(Money.rands(92));
  });

  it('T-83 RESET discards the surplus', () => {
    const result = closePeriod({
      pockets: [resetter.build()],
      activeTemplates: [resetter.build()],
      goals: [],
    });

    expect(single(result.rollovers).action).toBe(RolloverAction.reset);
    expect(single(result.rollovers).surplus).toEqual(Money.rands(173));
    expect(single(result.nextPeriodPockets).carriedIn).toEqual(Money.zero);
    expect(result.totalCarriedForward).toEqual(Money.zero);
    expect(result.totalSwept).toEqual(Money.zero);
  });
});

describe('the record', () => {
  it('T-84 a pocket with nothing left gets no rollover row', () => {
    const empty = PocketBuilder.named('Rent', { templateId: 'tpl-rent' })
      .id('pocket-rent')
      .order(3)
      .allocatedRands(2800)
      .spentRands(2800);

    const result = closePeriod({
      pockets: [
        carryOver.build(),
        sweeper.build(),
        resetter.build(),
        empty.build(),
      ],
      activeTemplates: [
        carryOver.build(),
        sweeper.build(),
        resetter.build(),
        empty.build(),
      ],
      goals: [],
    });

    // `pocket_rollover` is CHECK (amount_cents > 0) server-side. A row saying
    // that zero rand went nowhere is not a fact the server accepts, and not
    // one worth storing.
    expect(result.rollovers).toHaveLength(3);
    expect(
      result.rollovers.find((r) => r.fromPocketId === 'pocket-rent')
    ).toBeUndefined();

    // The pocket itself is not forgotten: it still opens next period, it just
    // carries nothing into it.
    expect(
      result.nextPeriodPockets.find((p) => p.templateId === 'tpl-rent')!
        .carriedIn
    ).toEqual(Money.zero);
  });

  it('every rollover row carries a positive amount and a matching destination', () => {
    // The two constraints `pocket_rollover` enforces, checked together: the
    // close must not be able to produce a row Postgres would reject.
    const result = closePeriod({
      pockets: [carryOver.build(), sweeper.build(), resetter.build()],
      activeTemplates: [carryOver.build(), sweeper.build(), resetter.build()],
      goals: [goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true })],
    });

    expect(result.rollovers.length).toBeGreaterThan(0);
    for (const row of result.rollovers) {
      expect(row.surplus.isPositive).toBe(true);
      switch (row.action) {
        case RolloverAction.carryOver:
          expect(row.toTemplateId).not.toBeNull();
          expect(row.goalId).toBeNull();
          break;
        case RolloverAction.sweepToSavings:
          expect(row.goalId).not.toBeNull();
          expect(row.toTemplateId).toBeNull();
          break;
        case RolloverAction.reset:
          expect(row.toTemplateId).toBeNull();
          expect(row.goalId).toBeNull();
          break;
      }
    }
  });

  it('refuses to close a period holding a pocket that was never written', () => {
    // A rollover row is a foreign key onto budget_pocket.pocket_id. Falling
    // back to the template id would write one that resolves to nothing.
    const unwritten = PocketBuilder.named('Groceries', {
      templateId: 'tpl-groc',
    })
      .allocatedRands(1400)
      .spentRands(880);

    expect(() =>
      closePeriod({
        pockets: [unwritten.build()],
        activeTemplates: [unwritten.build()],
        goals: [],
      })
    ).toThrow(TypeError);
  });

  it('T-85 an overspent pocket carries nothing, and never a debt', () => {
    const overspent = PocketBuilder.named('Takeaways', { templateId: 'tpl-fun' })
      .id('pocket-fun')
      .policy(RolloverPolicy.carryOver)
      .allocatedRands(500)
      .spentRands(640);

    const result = closePeriod({
      pockets: [overspent.build()],
      activeTemplates: [overspent.build()],
      goals: [],
    });

    // `remainingIn` is clamped at zero, so there is no surplus to record and
    // no debt to carry: no rollover row, and nothing carried in next period.
    expect(result.rollovers).toEqual([]);
    expect(single(result.nextPeriodPockets).carriedIn).toEqual(Money.zero);
  });

  it('T-86 a student changing their default is recorded as an override', () => {
    const result = closePeriod({
      pockets: [carryOver.build()],
      activeTemplates: [carryOver.build()],
      goals: [goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true })],
      decisions: [
        new PocketCloseDecision({
          templateId: 'tpl-groc',
          policy: RolloverPolicy.sweepToSavings,
        }),
      ],
    });

    expect(single(result.rollovers).wasUserOverride).toBe(true);
    expect(single(result.rollovers).action).toBe(RolloverAction.sweepToSavings);
  });

  it('T-87 confirming the existing default is not an override', () => {
    const result = closePeriod({
      pockets: [carryOver.build()],
      activeTemplates: [carryOver.build()],
      goals: [],
      decisions: [
        new PocketCloseDecision({
          templateId: 'tpl-groc',
          policy: RolloverPolicy.carryOver,
        }),
      ],
    });

    expect(single(result.rollovers).wasUserOverride).toBe(false);
  });
});

describe('the next period', () => {
  it('T-88 is instantiated from active templates, in display order', () => {
    const result = closePeriod({
      pockets: [resetter.build(), carryOver.build()],
      activeTemplates: [resetter.build(), sweeper.build(), carryOver.build()],
      goals: [],
    });

    expect(result.nextPeriodPockets.map((p) => p.templateId)).toEqual([
      'tpl-groc',
      'tpl-toil',
      'tpl-fun',
    ]);
    // A template with no pocket this period still gets one next period.
    expect(
      result.nextPeriodPockets.find((p) => p.templateId === 'tpl-toil')!
        .carriedIn
    ).toEqual(Money.zero);
  });

  it('T-89 starts every pocket at zero allocation', () => {
    const result = closePeriod({
      pockets: [carryOver.build()],
      activeTemplates: [carryOver.build()],
      goals: [],
    });

    // Carried-in money is not an allocation. The student divides the new
    // allowance themselves.
    const next = single(result.nextPeriodPockets);
    expect(next.carriedIn).toEqual(Money.rands(520));
    expect(next.name).toBe('Groceries');
    expect(next.rolloverPolicy).toBe(RolloverPolicy.carryOver);
  });

  it('T-90 a retired template sweeps its balance to the default goal', () => {
    // The pocket still gets a rollover row so the history stays whole, and
    // there is no next-period pocket for it to land in — so the money goes to
    // savings rather than nowhere.
    const result = closePeriod({
      pockets: [carryOver.build(), resetter.build()],
      activeTemplates: [resetter.build()],
      goals: [goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true })],
    });

    expect(result.rollovers).toHaveLength(2);
    expect(result.nextPeriodPockets).toHaveLength(1);
    expect(single(result.nextPeriodPockets).templateId).toBe('tpl-fun');

    const retired = result.rollovers.find(
      (r) => r.fromPocketId === 'pocket-groc'
    )!;
    expect(retired.action).toBe(RolloverAction.sweepToSavings);
    expect(retired.goalId).toBe('goal-laptop');
    expect(retired.toTemplateId).toBeNull();

    expect(single(result.goalCredits).goalId).toBe('goal-laptop');
    expect(single(result.goalCredits).amount).toEqual(Money.rands(520));
    // The student already had a goal, so none had to be invented.
    expect(result.newGoal).toBeNull();
  });

  it('a retired template with no default goal gets one nominated for it', () => {
    const result = closePeriod({
      pockets: [carryOver.build(), resetter.build()],
      activeTemplates: [resetter.build()],
      goals: [],
      fallbackGoalId: 'goal-invented',
    });

    expect(result.newGoal).not.toBeNull();
    expect(result.newGoal!.goalId).toBe('goal-invented');
    expect(result.newGoal!.name).toBe(CARRIED_OVER_GOAL_NAME);
    expect(result.newGoal!.isDefaultSweep).toBe(true);
    // The app made this goal, the student did not ask for it. The flag is what
    // stops a screen rendering it as a goal the student is 100% of the way
    // through — saved equals target by construction, not by achievement.
    expect(result.newGoal!.isSystem).toBe(true);
    // savings_goal.target_amount is CHECK (> 0), and what went in is the only
    // figure the close honestly knows.
    expect(result.newGoal!.target).toEqual(Money.rands(520));

    const retired = result.rollovers.find(
      (r) => r.fromPocketId === 'pocket-groc'
    )!;
    expect(retired.action).toBe(RolloverAction.sweepToSavings);
    expect(retired.goalId).toBe('goal-invented');
    expect(single(result.goalCredits).amount).toEqual(Money.rands(520));
  });

  it('a retired template on RESET still sweeps, never discards', () => {
    // RESET is the student saying "do not carry this into next month". It is
    // not them saying "delete it" — and a retired pocket has no next month to
    // be kept out of anyway.
    const retiredResetter = PocketBuilder.named('Takeaways', {
      templateId: 'tpl-fun',
    })
      .id('pocket-fun')
      .policy(RolloverPolicy.reset)
      .allocatedRands(500)
      .spentRands(327); // R173 surplus

    const result = closePeriod({
      pockets: [retiredResetter.build()],
      activeTemplates: [],
      goals: [goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true })],
    });

    expect(single(result.rollovers).action).toBe(
      RolloverAction.sweepToSavings
    );
    expect(single(result.goalCredits).amount).toEqual(Money.rands(173));
    expect(result.totalDiscarded).toEqual(Money.zero);
  });

  it('invents at most one goal per close, holding everything retired', () => {
    const retiredSweeper = PocketBuilder.named('Toiletries', {
      templateId: 'tpl-toil',
    })
      .id('pocket-toil')
      .policy(RolloverPolicy.sweepToSavings)
      .allocatedRands(300)
      .spentRands(208); // R92

    const result = closePeriod({
      pockets: [carryOver.build(), retiredSweeper.build()],
      activeTemplates: [], // both retired
      goals: [],
      fallbackGoalId: 'goal-invented',
    });

    // One goal, not one per pocket, and it holds both balances.
    expect(result.goalCredits).toHaveLength(1);
    expect(single(result.goalCredits).amount).toEqual(Money.rands(612));
    expect(result.newGoal!.target).toEqual(Money.rands(612));
    expect(result.totalDiscarded).toEqual(Money.zero);
  });

  it('refuses to close when a retired template has money and nowhere to put it', () => {
    // No default goal and no id to invent one with. Raising is the only option
    // left that does not lose the money.
    expect(() =>
      closePeriod({
        pockets: [carryOver.build()],
        activeTemplates: [],
        goals: [],
      })
    ).toThrow(TypeError);
  });

  it('conserves every rand when the only surplus is on a retired template', () => {
    // The regression this guards: a retired template used to accumulate into
    // carryByTemplate, which was then read per *active* template — so the
    // money was silently dropped on the floor.
    const retired = PocketBuilder.named('Groceries', { templateId: 'tpl-groc' })
      .id('pocket-groc')
      .order(0)
      .policy(RolloverPolicy.carryOver)
      .allocatedRands(1400)
      .spentRands(880); // R520 surplus, and the only one

    const spentOut = PocketBuilder.named('Takeaways', { templateId: 'tpl-fun' })
      .id('pocket-fun')
      .order(1)
      .policy(RolloverPolicy.carryOver)
      .allocatedRands(500)
      .spentRands(500); // nothing left

    const result = closePeriod({
      pockets: [retired.build(), spentOut.build()],
      activeTemplates: [spentOut.build()], // tpl-groc has been retired
      goals: [],
      fallbackGoalId: 'goal-invented',
    });

    // Every rand of surplus is accounted for: carried, swept, or nothing.
    expect(result.totalSurplus).toEqual(Money.rands(520));
    expect(result.totalCarriedForward).toEqual(Money.zero);
    expect(result.totalSwept).toEqual(Money.rands(520));
    expect(result.totalDiscarded).toEqual(Money.zero);

    // And it is really in the goal the close nominated, not merely balanced.
    expect(result.newGoal!.goalId).toBe('goal-invented');
    expect(single(result.goalCredits).goalId).toBe('goal-invented');
    expect(single(result.goalCredits).amount).toEqual(Money.rands(520));
  });
});

describe('idempotency', () => {
  it('T-91 running the close twice on the same allowance changes nothing', () => {
    const input = [carryOver.build(), sweeper.build(), resetter.build()];
    const templates = [carryOver.build(), sweeper.build(), resetter.build()];
    const goals = [goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true })];

    const first = closePeriod({
      pockets: input,
      activeTemplates: templates,
      goals,
    });
    expect(first.wasAlreadyClosed).toBe(false);
    expect(first.rollovers).toHaveLength(3);

    // The DAO sets allowance.is_closed inside the same transaction as these
    // rows, so the second run arrives with the flag already set.
    const second = closePeriod({
      pockets: input,
      activeTemplates: templates,
      goals,
      isAlreadyClosed: true,
    });

    expect(second.wasAlreadyClosed).toBe(true);
    expect(second.rollovers).toEqual([]);
    expect(second.nextPeriodPockets).toEqual([]);
    expect(second.goalCredits).toEqual([]);
    expect(second.totalCarriedForward).toEqual(Money.zero);
    expect(second.totalSwept).toEqual(Money.zero);
  });

  it('T-92 a close of an untouched period writes no rollover rows', () => {
    const untouched = PocketBuilder.named('Groceries', {
      templateId: 'tpl-groc',
    })
      .id('pocket-groc')
      .allocatedRands(0);

    const result = closePeriod({
      pockets: [untouched.build()],
      activeTemplates: [untouched.build()],
      goals: [],
    });

    // Nothing was allocated and nothing was spent, so nothing happened. The
    // period still closes; it just has nothing to record.
    expect(result.rollovers).toEqual([]);
    expect(result.totalCarriedForward).toEqual(Money.zero);
    // The pocket still opens next period.
    expect(result.nextPeriodPockets).toHaveLength(1);
  });
});

it('T-93 two pockets sweeping to one goal add up on that goal', () => {
  const second = PocketBuilder.named('Social', { templateId: 'tpl-social' })
    .id('pocket-social')
    .policy(RolloverPolicy.sweepToSavings)
    .allocatedRands(200)
    .spentRands(150); // R50 surplus

  const result = closePeriod({
    pockets: [sweeper.build(), second.build()],
    activeTemplates: [sweeper.build(), second.build()],
    goals: [goal('Laptop', { id: 'goal-laptop', isDefaultSweep: true })],
  });

  expect(result.goalCredits).toHaveLength(1);
  expect(single(result.goalCredits).amount).toEqual(Money.rands(142));
});
