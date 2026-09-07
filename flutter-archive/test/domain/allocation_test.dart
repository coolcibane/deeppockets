import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/rules/allocation.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/pocket_fixtures.dart';

/// T-50 .. T-62 — allocation validation and the even split (Step 6, BR-01,
/// BR-09).
void main() {
  group('BR-01 — the split must fit the allowance', () {
    test('T-50 a split that adds up exactly is valid', () {
      final result = validateAllocation(
        allowanceTotal: Money.rands(6400),
        pockets: mockupMonth(),
      );

      expect(result.isValid, isTrue);
      expect(result.failures, isEmpty);
      expect(result.unallocated, Money.zero);
      expect(result.assigned, Money.rands(6400));
    });

    test('T-51 a split with money left over is valid, and says how much', () {
      final pockets = mockupMonth().take(6).toList();
      final result = validateAllocation(
        allowanceTotal: Money.rands(6400),
        pockets: pockets,
      );

      expect(result.isValid, isTrue);
      expect(result.unallocated, Money.rands(500));
    });

    test('T-52 a split over the allowance fails with the excess', () {
      final pockets = mockupMonth();
      final result = validateAllocation(
        allowanceTotal: Money.rands(6000),
        pockets: pockets,
      );

      expect(result.isValid, isFalse);
      expect(result.has(AllocationFailureReason.exceedsAllowance), isTrue);

      final failure = result.failures.firstWhere(
        (f) => f.reason == AllocationFailureReason.exceedsAllowance,
      );
      expect(failure.amount, Money.rands(400));
      expect(failure.message, contains('R400,00'));
    });

    test('T-53 carried-in money raises the ceiling', () {
      // R6 000 arrived, but R400 rolled over, so a R6 400 split fits.
      final pockets = [
        ...mockupMonth().take(6),
        PocketBuilder.named('Takeaways & fun', templateId: 'tpl-fun')
            .order(6)
            .allocatedRands(500)
            .carriedInRands(400)
            .build(),
      ];

      final result = validateAllocation(
        allowanceTotal: Money.rands(6000),
        pockets: pockets,
      );

      expect(result.available, Money.rands(6400));
      expect(result.isValid, isTrue);
    });

    test('T-54 a validation result is never a bare bool', () {
      final result = validateAllocation(
        allowanceTotal: Money.rands(100),
        pockets: [
          PocketBuilder.named('A').allocatedRands(200).build(),
          PocketBuilder.named('B').allocated(Money.rands(-50)).build(),
        ],
      );

      // Three separate reasons, each nameable: too few pockets, a negative
      // allocation, and the total over the allowance.
      expect(result.failures.map((f) => f.reason).toSet(), {
        AllocationFailureReason.tooFewPockets,
        AllocationFailureReason.negativeAllocation,
        AllocationFailureReason.exceedsAllowance,
      });
      for (final failure in result.failures) {
        expect(failure.message, isNotEmpty);
      }
    });
  });

  group('BR-09 — between 3 and 10 pockets', () {
    test('T-55 two pockets is too few', () {
      final result = validateAllocation(
        allowanceTotal: Money.rands(6400),
        pockets: mockupMonth().take(2).toList(),
      );

      expect(result.has(AllocationFailureReason.tooFewPockets), isTrue);
      expect(
        result.failures.first.message,
        contains('at least 3'),
      );
    });

    test('T-56 three and ten are both accepted', () {
      for (final count in [3, 10]) {
        final pockets = List.generate(
          count,
          (i) => PocketBuilder.named('P$i').order(i).allocatedRands(100).build(),
        );
        final result = validateAllocation(
          allowanceTotal: Money.rands(6400),
          pockets: pockets,
        );
        expect(result.isValid, isTrue, reason: '$count pockets should be valid');
      }
    });

    test('T-57 eleven pockets is too many', () {
      final pockets = List.generate(
        11,
        (i) => PocketBuilder.named('P$i').order(i).allocatedRands(100).build(),
      );
      final result = validateAllocation(
        allowanceTotal: Money.rands(6400),
        pockets: pockets,
      );

      expect(result.has(AllocationFailureReason.tooManyPockets), isTrue);
    });
  });

  group('splitEvenly', () {
    test('T-58 an amount that divides cleanly splits cleanly', () {
      final shares = splitEvenly(Money.rands(600), 3);
      expect(shares, [Money.rands(200), Money.rands(200), Money.rands(200)]);
    });

    test('T-59 an amount that does not divide loses and invents no cents', () {
      // R100 is 10 000 cents; across 3 that is 3 333 each with one cent over.
      // The spare cent goes to the first pocket in display order.
      final total = Money.rands(100);
      final shares = splitEvenly(total, 3);

      expect(shares, [Money(3334), Money(3333), Money(3333)]);
      expect(Money.sum(shares), total, reason: 'the split must reconcile');
    });

    test('T-60 reconciles for every count from 1 to 20, across awkward totals',
        () {
      // The property that matters: whatever the split, the parts add back up.
      for (final cents in [1, 7, 99, 100, 640001, 123457]) {
        for (var count = 1; count <= 20; count++) {
          final total = Money(cents);
          final shares = splitEvenly(total, count);
          expect(shares.length, count);
          expect(Money.sum(shares), total,
              reason: 'splitting ${total.format()} across $count');
          // No share is more than a cent away from any other.
          final spread = shares.map((s) => s.cents).toSet();
          expect(spread.length, lessThanOrEqualTo(2));
        }
      }
    });

    test('T-61 splitting across no pockets is an error, not a crash later', () {
      expect(() => splitEvenly(Money.rands(100), 0), throwsArgumentError);
    });

    test('T-62 splitEvenlyAcross assigns in display order', () {
      final pockets = [
        PocketBuilder.named('Third').order(2).build(),
        PocketBuilder.named('First').order(0).build(),
        PocketBuilder.named('Second').order(1).build(),
      ];

      final split = splitEvenlyAcross(Money.rands(100), pockets);

      expect(split.map((p) => p.name), ['First', 'Second', 'Third']);
      // The spare cent lands on the first pocket the student sees.
      expect(split[0].allocated, Money(3334));
      expect(split[1].allocated, Money(3333));
      expect(split[2].allocated, Money(3333));
      expect(Money.sum(split.map((p) => p.allocated)), Money.rands(100));
    });
  });

  group('unallocatedAmount', () {
    test('T-63 is positive when there is money still to place', () {
      final unallocated = unallocatedAmount(
        allowanceTotal: Money.rands(6400),
        pockets: mockupMonth().take(6).toList(),
      );
      expect(unallocated, Money.rands(500));
    });

    test('T-64 is negative when the split is over', () {
      final unallocated = unallocatedAmount(
        allowanceTotal: Money.rands(6000),
        pockets: mockupMonth(),
      );
      expect(unallocated, Money.rands(-400));
    });
  });
}
