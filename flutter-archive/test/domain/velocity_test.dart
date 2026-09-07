import 'package:deep_pockets/core/dates.dart';
import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/rules/velocity.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/pocket_fixtures.dart';

/// T-40 .. T-48 — spend velocity (Step 6).
void main() {
  // 5 September 2025 is a Friday; the period runs to 2 October, 28 days.
  final period = AllowancePeriod(
    start: DateTime(2025, 9, 5),
    end: DateTime(2025, 10, 2),
  );

  test('T-40 allowance remaining is the sum of every pocket remaining', () {
    // The mockup month: R6 400 allocated, R5 180 spent, R1 220 left.
    expect(allowanceRemainingOf(mockupMonth()), Money.rands(1220));
  });

  test('T-41 the daily budget divides by real days, never by 30', () {
    final snapshot = calculateVelocity(
      pockets: mockupMonth(),
      period: period,
      asOf: DateTime(2025, 9, 20),
    );

    // 2 October less 20 September is 12 days.
    expect(snapshot.daysRemaining, 12);
    expect(snapshot.dailyBudget, Money.rands(1220).dividedBy(12));
    // A 30-day assumption would have understated this by R81 a day.
    expect(snapshot.dailyBudget, isNot(Money.rands(1220).dividedBy(30)));
  });

  test('T-42 the burn rate divides by days elapsed, inclusive of today', () {
    final snapshot = calculateVelocity(
      pockets: mockupMonth(),
      period: period,
      asOf: DateTime(2025, 9, 20),
    );

    expect(snapshot.daysElapsed, 16);
    expect(snapshot.spentSoFar, Money.rands(5180));
    expect(snapshot.burnRate, Money.rands(5180).dividedBy(16));
  });

  test('T-43 projected shortfall goes negative when the money runs out early',
      () {
    // Burning R323,75 a day with R1 220 left and 12 days to go: the projection
    // is R3 885 of spend against R1 220 of money.
    final snapshot = calculateVelocity(
      pockets: mockupMonth(),
      period: period,
      asOf: DateTime(2025, 9, 20),
    );

    expect(snapshot.willRunShort, isTrue);
    expect(snapshot.projectedShortfall.isNegative, isTrue);
    expect(
      snapshot.projectedShortfall,
      snapshot.allowanceRemaining - snapshot.projectedSpend,
    );
  });

  test('T-44 a student spending under budget shows a positive shortfall', () {
    final frugal = [
      PocketBuilder.named('Groceries').allocatedRands(1400).spentRands(200).build(),
      PocketBuilder.named('Transport').allocatedRands(600).spentRands(100).build(),
      PocketBuilder.named('Data').allocatedRands(350).spentRands(50).build(),
    ];

    final snapshot = calculateVelocity(
      pockets: frugal,
      period: period,
      asOf: DateTime(2025, 9, 20),
    );

    expect(snapshot.willRunShort, isFalse);
    expect(snapshot.projectedShortfall.isNegative, isFalse);
  });

  test('T-45 the last day of a period divides by one, not zero', () {
    final snapshot = calculateVelocity(
      pockets: mockupMonth(),
      period: period,
      asOf: DateTime(2025, 10, 2),
    );

    expect(snapshot.daysRemaining, 1);
    expect(snapshot.dailyBudget, Money.rands(1220));
    expect(snapshot.dailyBudget.cents.isFinite, isTrue);
  });

  test('T-46 the first day of a period divides by one, not zero', () {
    final snapshot = calculateVelocity(
      pockets: mockupMonth(),
      period: period,
      asOf: DateTime(2025, 9, 5),
    );

    expect(snapshot.daysElapsed, 1);
    expect(snapshot.burnRate, Money.rands(5180));
  });

  test('T-47 a period with nothing spent has a zero burn rate', () {
    final untouched = [
      PocketBuilder.named('Groceries').allocatedRands(1400).build(),
      PocketBuilder.named('Transport').allocatedRands(600).build(),
      PocketBuilder.named('Data').allocatedRands(350).build(),
    ];

    final snapshot = calculateVelocity(
      pockets: untouched,
      period: period,
      asOf: DateTime(2025, 9, 5),
    );

    expect(snapshot.burnRate, Money.zero);
    expect(snapshot.willRunShort, isFalse);
    expect(snapshot.runsOutOn(period, DateTime(2025, 9, 5)), isNull);
  });

  test('T-48 the run-out date is projected from the burn rate', () {
    final snapshot = calculateVelocity(
      pockets: mockupMonth(),
      period: period,
      asOf: DateTime(2025, 9, 20),
    );

    final runsOut = snapshot.runsOutOn(period, DateTime(2025, 9, 20));
    expect(runsOut, isNotNull);
    // R1 220 left at R323,75 a day is three more days.
    expect(runsOut, DateTime(2025, 9, 23));
    expect(runsOut!.isBefore(period.end), isTrue);
  });

  test('T-49 an empty pocket list is a zero snapshot, not a crash', () {
    final snapshot = calculateVelocity(
      pockets: const [],
      period: period,
      asOf: DateTime(2025, 9, 20),
    );

    expect(snapshot.allowanceRemaining, Money.zero);
    expect(snapshot.dailyBudget, Money.zero);
    expect(snapshot.burnRate, Money.zero);
    expect(snapshot.projectedShortfall, Money.zero);
  });
}
