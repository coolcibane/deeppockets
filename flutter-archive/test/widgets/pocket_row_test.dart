import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/core/theme/app_colours.dart';
import 'package:deep_pockets/core/theme/pocket_health_colours.dart';
import 'package:deep_pockets/domain/models/pocket.dart';
import 'package:deep_pockets/widgets/pocket_row.dart';
import 'package:deep_pockets/widgets/primitives.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/pocket_fixtures.dart';
import 'widget_harness.dart';

/// T-125 .. T-134 — the pocket row.
///
/// The FR-05 thresholds are proven logically in
/// `test/domain/pocket_calculations_test.dart`. These prove they reach the
/// screen: that each health state renders its own colour, and that the row
/// never invents a figure the rules did not produce.
void main() {
  Future<void> pump(WidgetTester tester, Pocket pocket) =>
      tester.pumpWidget(harness(PocketRow(pocket: pocket)));

  /// The colour of the row's own progress bar, as painted.
  Color barColourOf(WidgetTester tester) {
    final bar = tester.widget<ProgressBar>(find.byType(ProgressBar));
    return bar.fill;
  }

  Color cardColourOf(WidgetTester tester) {
    final card = tester.widget<AppCard>(find.byType(AppCard));
    return card.background;
  }

  testWidgets('T-125 a healthy pocket renders green with no badge',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Groceries')
          .allocatedRands(1400)
          .spentRands(880)
          .build(),
    );

    expect(find.text('Groceries'), findsOneWidget);
    expect(barColourOf(tester), PocketHealthColours.normal.bar);
    expect(cardColourOf(tester), AppColours.card);
    // A pocket that is fine has nothing to announce.
    expect(find.byType(StatusBadge), findsNothing);
  });

  testWidgets('T-126 a moderate pocket renders amber and says CLOSE',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Transport')
          .allocatedRands(600)
          .spentRands(465)
          .build(),
    );

    expect(barColourOf(tester), PocketHealthColours.moderate.bar);
    expect(find.text('CLOSE'), findsOneWidget);
    // Moderate is a warning, not an alarm: the card stays white.
    expect(cardColourOf(tester), AppColours.card);
  });

  testWidgets('T-127 an acute pocket renders red and takes the danger card',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Data & airtime')
          .essential()
          .allocatedRands(350)
          .spent(Money.rands(350) - Money(2000))
          .build(),
    );

    expect(barColourOf(tester), PocketHealthColours.acute.bar);
    expect(find.text('AT LIMIT'), findsOneWidget);
    // The one state that changes the row's own background — a pocket at its
    // limit has to be seen without being read.
    expect(cardColourOf(tester), AppColours.cardDanger);
  });

  testWidgets('T-128 a settled pocket renders neutral and says PAID',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Rent & res')
          .allocatedRands(2800)
          .spentRands(2800)
          .build(),
    );

    expect(barColourOf(tester), PocketHealthColours.settled.bar);
    expect(find.text('PAID'), findsOneWidget);
    expect(cardColourOf(tester), AppColours.card);
  });

  testWidgets('T-129 an overspent pocket says OVER and its bar does not overflow',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Takeaways & fun')
          .allocatedRands(500)
          .spentRands(640)
          .build(),
    );

    expect(find.text('OVER'), findsOneWidget);
    expect(find.text('-R140'), findsOneWidget);

    final bar = tester.widget<ProgressBar>(find.byType(ProgressBar));
    expect(bar.value, lessThanOrEqualTo(1.0),
        reason: 'the fill must clamp rather than run off the end of the row');
  });

  testWidgets('T-130 the boundary at exactly 25% renders as healthy',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Transport')
          .allocatedRands(600)
          .withFractionRemaining(0.25)
          .build(),
    );

    // Same boundary as T-28, checked where the student actually sees it.
    expect(barColourOf(tester), PocketHealthColours.normal.bar);
    expect(find.byType(StatusBadge), findsNothing);
  });

  testWidgets('T-131 the boundary at exactly 10% renders as moderate',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Data')
          .allocatedRands(350)
          .withFractionRemaining(0.10)
          .build(),
    );

    expect(barColourOf(tester), PocketHealthColours.moderate.bar);
    expect(find.text('CLOSE'), findsOneWidget);
  });

  testWidgets('T-132 amounts render through Money.format, never by hand',
      (tester) async {
    await pump(
      tester,
      PocketBuilder.named('Groceries')
          .allocated(Money(140000))
          .carriedIn(Money(12050))
          .spent(Money(88000))
          .build(),
    );

    // R1 400,00 + R120,50 - R880,00 = R640,50, shown to the nearest rand on a
    // list row. A hand-built string would not carry the thousands space.
    expect(find.text('R641'), findsOneWidget);
    expect(find.text('/ R1 521'), findsOneWidget);
  });

  testWidgets('T-133 a zero-allocation pocket renders without dividing by zero',
      (tester) async {
    await pump(tester, PocketBuilder.named('Social').build());

    expect(find.text('R0'), findsOneWidget);
    expect(barColourOf(tester), PocketHealthColours.settled.bar);
    expect(tester.takeException(), isNull);
  });

  testWidgets('T-134 the row is announced to a screen reader as one thing',
      (tester) async {
    final handle = tester.ensureSemantics();
    await pump(
      tester,
      PocketBuilder.named('Groceries')
          .allocatedRands(1400)
          .spentRands(880)
          .build(),
    );

    // A student using TalkBack hears the pocket, not five disconnected labels.
    expect(
      find.bySemanticsLabel('Groceries, R520,00 left of R1 400,00'),
      findsOneWidget,
    );
    handle.dispose();
  });
}
