import 'package:deep_pockets/core/dates.dart';
import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/core/theme/app_colours.dart';
import 'package:deep_pockets/domain/models/pocket.dart';
import 'package:deep_pockets/domain/rules/velocity.dart';
import 'package:deep_pockets/widgets/hero_card.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/pocket_fixtures.dart';
import 'widget_harness.dart';

/// T-135 .. T-143 — the hero card.
///
/// The card is the first thing a student sees, so what it says has to be true
/// at a glance: the balance, how long it has to last, and whether their current
/// rate of spending gets them there.
void main() {
  final period = AllowancePeriod(
    start: DateTime(2025, 9, 5),
    end: DateTime(2025, 10, 2),
  );

  Future<VelocitySnapshot> pump(
    WidgetTester tester, {
    required List<Pocket> pockets,
    required DateTime asOf,
    Money total = const Money.rands(6400),
  }) async {
    final snapshot = calculateVelocity(
      pockets: pockets,
      period: period,
      asOf: asOf,
    );
    await tester.pumpWidget(harness(
      HeroBalanceCard(snapshot: snapshot, allowanceTotal: total.cents),
    ));
    return snapshot;
  }

  Color textColourOf(WidgetTester tester, String text) =>
      tester.widget<Text>(find.text(text)).style!.color!;

  testWidgets('T-135 shows the balance, the days left and the daily budget',
      (tester) async {
    final frugal = [
      PocketBuilder.named('Groceries').allocatedRands(1400).spentRands(200).build(),
      PocketBuilder.named('Transport').allocatedRands(600).spentRands(100).build(),
      PocketBuilder.named('Data').allocatedRands(350).spentRands(50).build(),
    ];

    await pump(tester, pockets: frugal, asOf: DateTime(2025, 9, 20));

    expect(find.text('LEFT TO SPEND'), findsOneWidget);
    expect(find.text('R2 000'), findsOneWidget);
    expect(find.text('12 days to payday'), findsOneWidget);
    expect(find.text('R167 a day to reach payday'), findsOneWidget);
  });

  testWidgets('T-136 names the shortfall when the burn rate runs out early',
      (tester) async {
    final snapshot = await pump(
      tester,
      pockets: mockupMonth(),
      asOf: DateTime(2025, 9, 20),
    );

    expect(snapshot.willRunShort, isTrue);
    // The number a student can act on, not a vague warning.
    expect(
      find.text(
        '${snapshot.projectedShortfall.abs.format(showCents: false)} short '
        'at your current rate',
      ),
      findsOneWidget,
    );
  });

  testWidgets('T-137 the velocity line turns coral when short, amber when not',
      (tester) async {
    final snapshot = await pump(
      tester,
      pockets: mockupMonth(),
      asOf: DateTime(2025, 9, 20),
    );
    expect(
      textColourOf(
        tester,
        '${snapshot.projectedShortfall.abs.format(showCents: false)} short '
        'at your current rate',
      ),
      AppColours.accentCoral,
      reason: 'a projected shortfall is not a neutral fact',
    );

    final frugal = [
      PocketBuilder.named('Groceries').allocatedRands(1400).spentRands(200).build(),
      PocketBuilder.named('Transport').allocatedRands(600).spentRands(100).build(),
      PocketBuilder.named('Data').allocatedRands(350).spentRands(50).build(),
    ];
    await pump(tester, pockets: frugal, asOf: DateTime(2025, 9, 20));
    expect(
      textColourOf(tester, 'R167 a day to reach payday'),
      AppColours.accentAmber,
    );
  });

  testWidgets('T-138 the footer reconciles: spent plus left equals the total',
      (tester) async {
    await pump(tester, pockets: mockupMonth(), asOf: DateTime(2025, 9, 20));

    // R5 180 spent, R1 220 left, R6 400 allocated.
    expect(find.text('R5 180 spent'), findsOneWidget);
    expect(find.text('R1 220 left'), findsOneWidget);
  });

  testWidgets('T-139 the last day of a period says one day, not zero',
      (tester) async {
    await pump(tester, pockets: mockupMonth(), asOf: DateTime(2025, 10, 2));

    // Singular, and never "0 days to payday".
    expect(find.text('1 day to payday'), findsOneWidget);
  });

  testWidgets('T-140 an untouched period shows the full balance', (tester) async {
    final untouched = [
      PocketBuilder.named('Groceries').allocatedRands(1400).build(),
      PocketBuilder.named('Transport').allocatedRands(600).build(),
      PocketBuilder.named('Data').allocatedRands(350).build(),
    ];

    await pump(tester, pockets: untouched, asOf: DateTime(2025, 9, 5));

    expect(find.text('R2 350'), findsOneWidget);
    expect(find.text('R0 spent'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('T-141 an overspent allowance says so rather than showing a negative daily budget',
      (tester) async {
    final overspent = [
      PocketBuilder.named('Groceries').allocatedRands(1400).spentRands(1800).build(),
      PocketBuilder.named('Transport').allocatedRands(600).spentRands(700).build(),
      PocketBuilder.named('Data').allocatedRands(350).spentRands(400).build(),
    ];

    await pump(tester, pockets: overspent, asOf: DateTime(2025, 9, 20));

    expect(find.text('-R550'), findsOneWidget);
    expect(find.text('R550 over your allowance'), findsOneWidget);
  });

  testWidgets('T-142 an empty period renders without crashing', (tester) async {
    await pump(
      tester,
      pockets: const [],
      asOf: DateTime(2025, 9, 20),
      total: Money.zero,
    );

    expect(find.text('R0'), findsWidgets);
    expect(tester.takeException(), isNull);
  });

  testWidgets('T-143 the allocation card reports what is left to allocate',
      (tester) async {
    await tester.pumpWidget(harness(
      const AllocationTotalCard(
        totalLabel: 'R6 400',
        assignedLabel: 'R5 900',
        statusLabel: 'R500 still to allocate',
        statusColour: AppColours.accentAmber,
        assignedFraction: 0.92,
        pocketCount: 6,
      ),
    ));

    expect(find.text('TOTAL ALLOWANCE'), findsOneWidget);
    expect(find.text('R6 400'), findsOneWidget);
    expect(find.text('R500 still to allocate'), findsOneWidget);
    expect(find.text('R5 900 assigned across 6 pockets'), findsOneWidget);
  });
}
