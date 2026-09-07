import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/domain/rules/period_close.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/pocket_fixtures.dart';

/// T-78 .. T-92 — the period close (Step 6).
void main() {
  // Three pockets with a surplus each, one policy apiece. These are builders,
  // so every test gets a fresh Pocket rather than sharing mutable state.
  final carryOver = PocketBuilder.named('Groceries', templateId: 'tpl-groc')
      .id('pocket-groc')
      .order(0)
      .policy(RolloverPolicy.carryOver)
      .allocatedRands(1400)
      .spentRands(880); // R520 surplus

  final sweeper = PocketBuilder.named('Toiletries', templateId: 'tpl-toil')
      .id('pocket-toil')
      .order(1)
      .policy(RolloverPolicy.sweepToSavings)
      .allocatedRands(300)
      .spentRands(208); // R92 surplus

  final resetter = PocketBuilder.named('Takeaways', templateId: 'tpl-fun')
      .id('pocket-fun')
      .order(2)
      .policy(RolloverPolicy.reset)
      .allocatedRands(500)
      .spentRands(327); // R173 surplus

  group('policies', () {
    test('T-78 CARRY_OVER makes the surplus next period carried-in', () {
      final result = closePeriod(
        pockets: [carryOver.build()],
        activeTemplates: [carryOver.build()],
        goals: const [],
      );

      expect(result.nextPeriodPockets.single.templateId, 'tpl-groc');
      expect(result.nextPeriodPockets.single.carriedIn, Money.rands(520));
      expect(result.rollovers.single.action, RolloverAction.carryOver);
      expect(result.rollovers.single.surplus, Money.rands(520));
      expect(result.totalCarriedForward, Money.rands(520));
    });

    test('T-79 SWEEP_TO_SAVINGS credits the default-flagged goal', () {
      final result = closePeriod(
        pockets: [sweeper.build()],
        activeTemplates: [sweeper.build()],
        goals: [
          goal('Laptop', id: 'goal-laptop', isDefaultSweep: true),
          goal('Home ticket', id: 'goal-home'),
        ],
      );

      expect(result.goalCredits.single.goalId, 'goal-laptop');
      expect(result.goalCredits.single.amount, Money.rands(92));
      expect(result.rollovers.single.action, RolloverAction.sweepToSavings);
      expect(result.rollovers.single.goalId, 'goal-laptop');
      // Nothing carried, because the money went to the goal.
      expect(result.nextPeriodPockets.single.carriedIn, Money.zero);
    });

    test('T-80 a nominated goal beats the default-flagged one', () {
      final result = closePeriod(
        pockets: [sweeper.build()],
        activeTemplates: [sweeper.build()],
        goals: [
          goal('Laptop', id: 'goal-laptop', isDefaultSweep: true),
          goal('Home ticket', id: 'goal-home'),
        ],
        decisions: const [
          PocketCloseDecision(
            templateId: 'tpl-toil',
            policy: RolloverPolicy.sweepToSavings,
            nominatedGoalId: 'goal-home',
          ),
        ],
      );

      expect(result.goalCredits.single.goalId, 'goal-home');
    });

    test('T-81 a sweep with no savings goal configured falls back to a carry',
        () {
      // The money must not vanish because the student never made a goal.
      final result = closePeriod(
        pockets: [sweeper.build()],
        activeTemplates: [sweeper.build()],
        goals: const [],
      );

      expect(result.goalCredits, isEmpty);
      expect(result.rollovers.single.action, RolloverAction.carryOver);
      expect(result.rollovers.single.goalId, isNull);
      expect(result.nextPeriodPockets.single.carriedIn, Money.rands(92));
    });

    test('T-82 a sweep naming a goal that no longer exists falls back too', () {
      final result = closePeriod(
        pockets: [sweeper.build()],
        activeTemplates: [sweeper.build()],
        goals: [goal('Laptop', id: 'goal-laptop')],
        decisions: const [
          PocketCloseDecision(
            templateId: 'tpl-toil',
            policy: RolloverPolicy.sweepToSavings,
            nominatedGoalId: 'goal-deleted',
          ),
        ],
      );

      expect(result.rollovers.single.action, RolloverAction.carryOver);
      expect(result.nextPeriodPockets.single.carriedIn, Money.rands(92));
    });

    test('T-83 RESET discards the surplus', () {
      final result = closePeriod(
        pockets: [resetter.build()],
        activeTemplates: [resetter.build()],
        goals: const [],
      );

      expect(result.rollovers.single.action, RolloverAction.reset);
      expect(result.rollovers.single.surplus, Money.rands(173));
      expect(result.nextPeriodPockets.single.carriedIn, Money.zero);
      expect(result.totalCarriedForward, Money.zero);
      expect(result.totalSwept, Money.zero);
    });
  });

  group('the record', () {
    test('T-84 a rollover row is written for every pocket, surplus or not', () {
      final empty = PocketBuilder.named('Rent', templateId: 'tpl-rent')
          .id('pocket-rent')
          .order(3)
          .allocatedRands(2800)
          .spentRands(2800);

      final result = closePeriod(
        pockets: [carryOver.build(), sweeper.build(), resetter.build(), empty.build()],
        activeTemplates: [carryOver.build(), sweeper.build(), resetter.build(), empty.build()],
        goals: const [],
      );

      expect(result.rollovers.length, 4);
      final rent = result.rollovers.firstWhere((r) => r.fromPocketId == 'pocket-rent');
      expect(rent.surplus, Money.zero);
      expect(rent.action, RolloverAction.carryOver);
    });

    test('T-85 an overspent pocket carries nothing, and never a debt', () {
      final overspent = PocketBuilder.named('Takeaways', templateId: 'tpl-fun')
          .id('pocket-fun')
          .policy(RolloverPolicy.carryOver)
          .allocatedRands(500)
          .spentRands(640);

      final result = closePeriod(
        pockets: [overspent.build()],
        activeTemplates: [overspent.build()],
        goals: const [],
      );

      // surplus_amount has a CHECK (>= 0) on it; a debt is not carried into
      // next month's pocket.
      expect(result.rollovers.single.surplus, Money.zero);
      expect(result.nextPeriodPockets.single.carriedIn, Money.zero);
    });

    test('T-86 a student changing their default is recorded as an override',
        () {
      final result = closePeriod(
        pockets: [carryOver.build()],
        activeTemplates: [carryOver.build()],
        goals: [goal('Laptop', id: 'goal-laptop', isDefaultSweep: true)],
        decisions: const [
          PocketCloseDecision(
            templateId: 'tpl-groc',
            policy: RolloverPolicy.sweepToSavings,
          ),
        ],
      );

      expect(result.rollovers.single.wasUserOverride, isTrue);
      expect(result.rollovers.single.action, RolloverAction.sweepToSavings);
    });

    test('T-87 confirming the existing default is not an override', () {
      final result = closePeriod(
        pockets: [carryOver.build()],
        activeTemplates: [carryOver.build()],
        goals: const [],
        decisions: const [
          PocketCloseDecision(
            templateId: 'tpl-groc',
            policy: RolloverPolicy.carryOver,
          ),
        ],
      );

      expect(result.rollovers.single.wasUserOverride, isFalse);
    });
  });

  group('the next period', () {
    test('T-88 is instantiated from active templates, in display order', () {
      final result = closePeriod(
        pockets: [resetter.build(), carryOver.build()],
        activeTemplates: [resetter.build(), sweeper.build(), carryOver.build()],
        goals: const [],
      );

      expect(result.nextPeriodPockets.map((p) => p.templateId),
          ['tpl-groc', 'tpl-toil', 'tpl-fun']);
      // A template with no pocket this period still gets one next period.
      expect(
        result.nextPeriodPockets.firstWhere((p) => p.templateId == 'tpl-toil').carriedIn,
        Money.zero,
      );
    });

    test('T-89 starts every pocket at zero allocation', () {
      final result = closePeriod(
        pockets: [carryOver.build()],
        activeTemplates: [carryOver.build()],
        goals: const [],
      );

      // Carried-in money is not an allocation. The student divides the new
      // allowance themselves.
      final next = result.nextPeriodPockets.single;
      expect(next.carriedIn, Money.rands(520));
      expect(next.name, 'Groceries');
      expect(next.rolloverPolicy, RolloverPolicy.carryOver);
    });

    test('T-90 an archived template carries nothing forward', () {
      // The pocket still gets a rollover row so the history stays whole, but
      // there is no next-period pocket for it to land in.
      final result = closePeriod(
        pockets: [carryOver.build(), resetter.build()],
        activeTemplates: [resetter.build()],
        goals: const [],
      );

      expect(result.rollovers.length, 2);
      expect(result.nextPeriodPockets.length, 1);
      expect(result.nextPeriodPockets.single.templateId, 'tpl-fun');
    });
  });

  group('idempotency', () {
    test('T-91 running the close twice on the same allowance changes nothing',
        () {
      final input = [carryOver.build(), sweeper.build(), resetter.build()];
      final templates = [carryOver.build(), sweeper.build(), resetter.build()];
      final goals = [goal('Laptop', id: 'goal-laptop', isDefaultSweep: true)];

      final first = closePeriod(
        pockets: input,
        activeTemplates: templates,
        goals: goals,
      );
      expect(first.wasAlreadyClosed, isFalse);
      expect(first.rollovers, hasLength(3));

      // The DAO sets allowance.is_closed inside the same transaction as these
      // rows, so the second run arrives with the flag already set.
      final second = closePeriod(
        pockets: input,
        activeTemplates: templates,
        goals: goals,
        isAlreadyClosed: true,
      );

      expect(second.wasAlreadyClosed, isTrue);
      expect(second.rollovers, isEmpty);
      expect(second.nextPeriodPockets, isEmpty);
      expect(second.goalCredits, isEmpty);
      expect(second.totalCarriedForward, Money.zero);
      expect(second.totalSwept, Money.zero);
    });

    test('T-92 a close of an untouched period produces zero-surplus rows only',
        () {
      final untouched = PocketBuilder.named('Groceries', templateId: 'tpl-groc')
          .id('pocket-groc')
          .allocatedRands(0);

      final result = closePeriod(
        pockets: [untouched.build()],
        activeTemplates: [untouched.build()],
        goals: const [],
      );

      expect(result.rollovers.single.surplus, Money.zero);
      expect(result.totalCarriedForward, Money.zero);
    });
  });

  test('T-93 two pockets sweeping to one goal add up on that goal', () {
    final second = PocketBuilder.named('Social', templateId: 'tpl-social')
        .id('pocket-social')
        .policy(RolloverPolicy.sweepToSavings)
        .allocatedRands(200)
        .spentRands(150); // R50 surplus

    final result = closePeriod(
      pockets: [sweeper.build(), second.build()],
      activeTemplates: [sweeper.build(), second.build()],
      goals: [goal('Laptop', id: 'goal-laptop', isDefaultSweep: true)],
    );

    expect(result.goalCredits, hasLength(1));
    expect(result.goalCredits.single.amount, Money.rands(142));
  });
}
