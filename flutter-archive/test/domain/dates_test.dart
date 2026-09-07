import 'package:deep_pockets/core/dates.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-12 .. T-22 — period date maths (Step 5).
///
/// The allowance arrives on the first Friday of the month, so a period is 28 to
/// 35 days. Anything that assumes 30 is wrong for most of the year.
void main() {
  group('firstFridayOf', () {
    test('T-12 a month starting on a Friday has its first Friday on the 1st', () {
      // 1 August 2025 is a Friday.
      expect(DateTime(2025, 8, 1).weekday, DateTime.friday);
      expect(firstFridayOf(2025, 8), DateTime(2025, 8, 1));
    });

    test('T-13 a month starting on a Saturday is the worst case, the 7th', () {
      // 1 November 2025 is a Saturday — the latest a first Friday can fall.
      expect(DateTime(2025, 11, 1).weekday, DateTime.saturday);
      expect(firstFridayOf(2025, 11), DateTime(2025, 11, 7));
    });

    test('T-14 every month of a leap year lands on a Friday in the first week',
        () {
      for (var month = 1; month <= 12; month++) {
        final friday = firstFridayOf(2024, month);
        expect(friday.weekday, DateTime.friday,
            reason: 'month $month of 2024 is not a Friday');
        expect(friday.day, inInclusiveRange(1, 7),
            reason: 'month $month of 2024 is not in the first week');
        expect(friday.month, month);
      }
    });

    test('T-15 February in a leap year', () {
      // 1 February 2024 is a Thursday, so the first Friday is the 2nd, and the
      // period runs into a 29-day February.
      expect(firstFridayOf(2024, 2), DateTime(2024, 2, 2));
      final period = currentPeriodFor(DateTime(2024, 2, 10));
      expect(period.start, DateTime(2024, 2, 2));
      // 1 March 2024 is itself a Friday, so February's period ends on the
      // 29th — the leap day is inside the period, not skipped by it.
      expect(period.end, DateTime(2024, 2, 29));
      expect(period.lengthInDays, 28);
    });
  });

  group('currentPeriodFor', () {
    test('T-16 a date on the first Friday opens the new period', () {
      // 5 September 2025 is a Friday.
      final period = currentPeriodFor(DateTime(2025, 9, 5));
      expect(period.start, DateTime(2025, 9, 5));
      expect(period.end, DateTime(2025, 10, 2)); // 3 October is a Friday
      expect(period.lengthInDays, 28);
    });

    test('T-17 a date before the month first Friday is still last month money',
        () {
      // 2 September 2025 is before September's first Friday on the 5th, so the
      // student is still spending August's allowance.
      final period = currentPeriodFor(DateTime(2025, 9, 2));
      expect(period.start, DateTime(2025, 8, 1));
      expect(period.end, DateTime(2025, 9, 4));
    });

    test('T-18 the time of day is ignored', () {
      final lateNight = currentPeriodFor(DateTime(2025, 9, 5, 23, 59, 59));
      final earlyMorning = currentPeriodFor(DateTime(2025, 9, 5, 0, 0, 1));
      expect(lateNight, earlyMorning);
    });

    test('T-19 periods are 28 to 35 days, never assume 30', () {
      final lengths = <int>{};
      for (var month = 1; month <= 12; month++) {
        for (final year in [2024, 2025, 2026]) {
          final period = currentPeriodFor(firstFridayOf(year, month));
          expect(period.lengthInDays, inInclusiveRange(28, 35));
          lengths.add(period.lengthInDays);
        }
      }
      // Over three years the variation is real, not theoretical.
      expect(lengths.length, greaterThan(1));
    });
  });

  group('nextPeriodAfter', () {
    test('T-20 rolls December into January', () {
      // 5 December 2025 is a Friday; January 2026 opens on Friday the 2nd.
      final december = currentPeriodFor(DateTime(2025, 12, 10));
      expect(december.start, DateTime(2025, 12, 5));

      final january = nextPeriodAfter(december.start);
      expect(january.start, DateTime(2026, 1, 2));
      expect(december.end, january.start.subtract(const Duration(days: 1)));
    });

    test('T-21 periods tile without a gap or an overlap across a whole year',
        () {
      var period = currentPeriodFor(DateTime(2025, 1, 5));
      for (var i = 0; i < 24; i++) {
        final next = nextPeriodAfter(period.start);
        expect(next.start.difference(period.end).inDays, 1,
            reason: 'gap or overlap after $period');
        period = next;
      }
    });
  });

  group('daysRemainingIn and daysElapsedIn', () {
    final period = AllowancePeriod(
      start: DateTime(2025, 9, 5),
      end: DateTime(2025, 10, 2),
    );

    test('T-22 counts down through the period', () {
      expect(daysRemainingIn(period, DateTime(2025, 9, 5)), 27);
      expect(daysRemainingIn(period, DateTime(2025, 9, 20)), 12);
      expect(daysRemainingIn(period, DateTime(2025, 10, 1)), 1);
    });

    test('T-23 floors at 1 on the last day and beyond', () {
      // Never zero: the daily budget divides by this.
      expect(daysRemainingIn(period, DateTime(2025, 10, 2)), 1);
      expect(daysRemainingIn(period, DateTime(2025, 10, 20)), 1);
    });

    test('T-24 elapsed days count today, and floor at 1 on day one', () {
      expect(daysElapsedIn(period, DateTime(2025, 9, 5)), 1);
      expect(daysElapsedIn(period, DateTime(2025, 9, 6)), 2);
      // A date before the period opened still divides by one day, not zero.
      expect(daysElapsedIn(period, DateTime(2025, 9, 1)), 1);
    });

    test('T-25 contains is inclusive of both ends', () {
      expect(period.contains(DateTime(2025, 9, 5)), isTrue);
      expect(period.contains(DateTime(2025, 10, 2, 18, 30)), isTrue);
      expect(period.contains(DateTime(2025, 9, 4)), isFalse);
      expect(period.contains(DateTime(2025, 10, 3)), isFalse);
    });
  });
}
