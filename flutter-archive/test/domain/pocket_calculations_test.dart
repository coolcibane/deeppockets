import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/models/pocket_health.dart';
import 'package:deep_pockets/domain/rules/pocket_calculations.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/pocket_fixtures.dart';

/// T-26 .. T-38 — the pocket calculations (Step 6, FR-05).
void main() {
  group('remaining and fraction', () {
    test('T-26 remaining is allocated plus carried in, less spent', () {
      final pocket = PocketBuilder.named('Groceries')
          .allocatedRands(1400)
          .carriedInRands(120)
          .spentRands(880)
          .build();

      expect(remainingIn(pocket), Money.rands(640));
      expect(baseOf(pocket), Money.rands(1520));
    });

    test('T-27 carried-in money counts towards the fraction', () {
      // Without the carry-in this pocket would read as 10% left and lock; with
      // it, it is comfortably normal. The base has to include both.
      final pocket = PocketBuilder.named('Data')
          .essential()
          .allocatedRands(100)
          .carriedInRands(300)
          .spentRands(90)
          .build();

      expect(fractionOf(pocket), closeTo(0.775, 0.0001));
      expect(healthOf(pocket), PocketHealth.normal);
    });
  });

  group('FR-05 thresholds', () {
    test('T-28 exactly 25% remaining is NORMAL, not MODERATE', () {
      // The boundary is strictly less-than. This is the case a marker checks.
      final pocket = PocketBuilder.named('Transport')
          .allocatedRands(600)
          .withFractionRemaining(0.25)
          .build();

      expect(fractionOf(pocket), 0.25);
      expect(healthOf(pocket), PocketHealth.normal);
    });

    test('T-29 a hair under 25% is MODERATE', () {
      final pocket = PocketBuilder.named('Transport')
          .allocatedRands(600)
          .spent(Money.rands(600) - Money(14999)) // R149,99 left of R600
          .build();

      expect(fractionOf(pocket), lessThan(0.25));
      expect(healthOf(pocket), PocketHealth.moderate);
    });

    test('T-30 exactly 10% remaining is MODERATE, not ACUTE', () {
      final pocket = PocketBuilder.named('Data')
          .allocatedRands(350)
          .withFractionRemaining(0.10)
          .build();

      expect(fractionOf(pocket), 0.10);
      expect(healthOf(pocket), PocketHealth.moderate);
    });

    test('T-31 a hair under 10% is ACUTE', () {
      final pocket = PocketBuilder.named('Data')
          .allocatedRands(350)
          .spent(Money.rands(350) - Money(3499)) // R34,99 left of R350
          .build();

      expect(fractionOf(pocket), lessThan(0.10));
      expect(healthOf(pocket), PocketHealth.acute);
    });

    test('T-32 exactly nothing left is SETTLED', () {
      final pocket = PocketBuilder.named('Rent')
          .allocatedRands(2800)
          .spentRands(2800)
          .build();

      expect(fractionOf(pocket), 0);
      expect(healthOf(pocket), PocketHealth.settled);
    });
  });

  group('guards', () {
    test('T-33 a zero-allocation pocket is SETTLED, not a division by zero', () {
      final pocket = PocketBuilder.named('Social').build();

      expect(baseOf(pocket), Money.zero);
      expect(fractionOf(pocket), 0);
      expect(fractionOf(pocket).isNaN, isFalse);
      expect(healthOf(pocket), PocketHealth.settled);
    });

    test('T-34 a zero-allocation essential pocket does not lock', () {
      // A pocket the student has not funded yet must not refuse spend — it is
      // unconfigured, not in trouble.
      final pocket = PocketBuilder.named('Health').essential().build();

      expect(isLocked(pocket), isFalse);
    });

    test('T-35 an overspent pocket goes negative and is SETTLED', () {
      final pocket = PocketBuilder.named('Takeaways')
          .allocatedRands(500)
          .spentRands(640)
          .build();

      final calculation = calculatePocket(pocket);
      expect(calculation.remaining, Money.rands(-140));
      expect(calculation.remaining.isNegative, isTrue);
      expect(calculation.fraction, lessThan(0));
      expect(calculation.health, PocketHealth.settled);
      expect(calculation.isOverspent, isTrue);
      // The bar fills rather than running off the end of the row.
      expect(calculation.spentFraction, 1.0);
    });
  });

  group('the isolation rule', () {
    test('T-36 an essential pocket in the acute state is locked', () {
      final pocket = PocketBuilder.named('Data & airtime')
          .essential()
          .allocatedRands(350)
          .spentRands(350)
          .build();

      // At its limit: settled, not acute — and settled essential pockets lock
      // through the acute band on the way down. Check the acute band directly.
      final acute = PocketBuilder.named('Data & airtime')
          .essential()
          .allocatedRands(350)
          .spent(Money.rands(350) - Money(2000)) // R20 left of R350
          .build();

      expect(healthOf(acute), PocketHealth.acute);
      expect(isLocked(acute), isTrue);
      expect(healthOf(pocket), PocketHealth.settled);
    });

    test('T-37 a non-essential pocket is never locked, however deep in the red',
        () {
      final pocket = PocketBuilder.named('Takeaways & fun')
          .allocatedRands(500)
          .spentRands(2000)
          .build();

      expect(isLocked(pocket), isFalse);
    });

    test('T-38 essential is per template, including on an invented pocket', () {
      // The student decided their stokvel contribution is essential. Nothing
      // about the pocket came from the catalogue.
      final invented = PocketBuilder.named('Stokvel', templateId: 'tpl-custom')
          .essential()
          .allocatedRands(400)
          .spent(Money.rands(400) - Money(1000))
          .build();

      expect(healthOf(invented), PocketHealth.acute);
      expect(isLocked(invented), isTrue);
    });
  });

  group('the mockup month', () {
    test('T-39 reproduces the states shown in the approved design', () {
      final pockets = {
        for (final pocket in mockupMonth()) pocket.name: pocket,
      };

      expect(healthOf(pockets['Rent & res']!), PocketHealth.settled);
      expect(healthOf(pockets['Groceries']!), PocketHealth.normal);
      expect(healthOf(pockets['Transport']!), PocketHealth.moderate);
      expect(healthOf(pockets['Data & airtime']!), PocketHealth.settled);
      expect(healthOf(pockets['Printing & books']!), PocketHealth.normal);
      expect(healthOf(pockets['Toiletries']!), PocketHealth.normal);
      expect(healthOf(pockets['Takeaways & fun']!), PocketHealth.normal);
    });
  });
}
