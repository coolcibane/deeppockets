import 'package:deep_pockets/core/dates.dart';
import 'package:deep_pockets/domain/rules/calendar.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-299 .. T-312 — the payday calendar's date maths.
void main() {
  final today = DateTime(2025, 9, 20);
  final september = AllowancePeriod(
    start: DateTime(2025, 9, 5),
    end: DateTime(2025, 10, 2),
  );

  CalendarMonth build({int year = 2025, int month = 9}) => buildCalendarMonth(
        year: year,
        month: month,
        today: today,
        period: september,
      );

  group('the grid', () {
    test('T-299 six weeks of seven days, always', () {
      // A fixed height stops the layout jumping between a five-row month and a
      // six-row one.
      for (var month = 1; month <= 12; month++) {
        final calendar = build(month: month);
        expect(calendar.weeks, hasLength(6));
        expect(calendar.weeks.every((w) => w.length == 7), isTrue);
      }
    });

    test('T-300 weeks start on Monday', () {
      final calendar = build();
      for (final week in calendar.weeks) {
        expect(week.first.date.weekday, DateTime.monday);
        expect(week.last.date.weekday, DateTime.sunday);
      }
      // Payday is always a Friday, so it lands in the same column every month.
      expect(CalendarMonth.weekdayInitials[4], 'F');
    });

    test('T-301 days run without a gap', () {
      final calendar = build();
      final flat = [for (final week in calendar.weeks) ...week];
      for (var i = 1; i < flat.length; i++) {
        expect(
          flat[i].date.difference(flat[i - 1].date).inDays,
          1,
          reason: 'gap before ${flat[i].date}',
        );
      }
    });

    test('T-302 leading and trailing days are marked out of month', () {
      // September 2025 starts on a Monday, so there are no leading days.
      final calendar = build();
      expect(calendar.weeks.first.first.date, DateTime(2025, 9, 1));
      expect(calendar.weeks.first.first.inMonth, isTrue);

      // The tail runs into October.
      final last = calendar.weeks.last.last;
      expect(last.inMonth, isFalse);
      expect(last.date.month, 10);
    });

    test('T-303 a month starting on a Sunday gets six leading days', () {
      // June 2025 starts on a Sunday — the worst case for a Monday-first grid.
      expect(DateTime(2025, 6, 1).weekday, DateTime.sunday);
      final calendar = build(month: 6);
      expect(calendar.weeks.first.where((d) => !d.inMonth), hasLength(6));
      expect(calendar.weeks.first.last.date, DateTime(2025, 6, 1));
    });
  });

  group('markers', () {
    test('T-304 payday is the first Friday', () {
      final calendar = build();
      expect(calendar.payday, DateTime(2025, 9, 5));

      final paydays = [
        for (final week in calendar.weeks)
          for (final day in week)
            if (day.isPayday && day.inMonth) day.date,
      ];
      expect(paydays, [DateTime(2025, 9, 5)]);
    });

    test('T-305 today is marked once', () {
      final calendar = build();
      final marked = [
        for (final week in calendar.weeks)
          for (final day in week)
            if (day.isToday) day.date,
      ];
      expect(marked, [today]);
    });

    test('T-306 the period is shaded from its first day to its last', () {
      final calendar = build();
      final inPeriod = [
        for (final week in calendar.weeks)
          for (final day in week)
            if (day.inPeriod) day.date,
      ];

      expect(inPeriod.first, DateTime(2025, 9, 5));
      // The grid runs into October, so it catches the period's real end.
      expect(inPeriod.last, DateTime(2025, 10, 2));
      expect(inPeriod, hasLength(september.lengthInDays));
    });

    test('T-307 the ends of the period are flagged for the rounded corners', () {
      final calendar = build();
      final starts = [
        for (final week in calendar.weeks)
          for (final day in week)
            if (day.isPeriodStart) day.date,
      ];
      final ends = [
        for (final week in calendar.weeks)
          for (final day in week)
            if (day.isPeriodEnd) day.date,
      ];

      expect(starts, [september.start]);
      expect(ends, [september.end]);
    });

    test('T-308 a month with no period shades nothing', () {
      final calendar = buildCalendarMonth(
        year: 2025,
        month: 9,
        today: today,
      );
      expect(
        calendar.weeks.expand((w) => w).any((d) => d.inPeriod),
        isFalse,
      );
    });
  });

  group('upcoming paydays', () {
    test('T-309 returns the next paydays in order', () {
      final paydays = upcomingPaydays(today);

      expect(paydays, hasLength(3));
      expect(paydays, [
        DateTime(2025, 10, 3),
        DateTime(2025, 11, 7),
        DateTime(2025, 12, 5),
      ]);
      expect(paydays.every((d) => d.weekday == DateTime.friday), isTrue);
    });

    test('T-310 rolls over the year end', () {
      final paydays = upcomingPaydays(DateTime(2025, 12, 10), count: 2);
      expect(paydays, [DateTime(2026, 1, 2), DateTime(2026, 2, 6)]);
    });

    test('T-311 today is not an upcoming payday', () {
      // Standing on payday, the next one is next month.
      final paydays = upcomingPaydays(DateTime(2025, 9, 5), count: 1);
      expect(paydays.single, DateTime(2025, 10, 3));
    });
  });

  test('T-312 the countdown never goes negative', () {
    expect(daysUntil(DateTime(2025, 10, 3), today), 13);
    expect(daysUntil(today, today), 0);
    // A payday already past reads as zero rather than as a negative countdown.
    expect(daysUntil(DateTime(2025, 9, 5), today), 0);
  });
}
