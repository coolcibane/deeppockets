/// Laying a month out as a grid of weeks.
///
/// Pure date arithmetic, so the payday calendar can be tested without pumping a
/// widget. It knows nothing about how a cell is drawn — only which days fall in
/// which week, which of them are paydays, and which belong to the period the
/// student is currently spending.
library;

import '../../core/dates.dart';

/// What a single day in the grid means.
class CalendarDay {
  final DateTime date;

  /// False for the leading and trailing days that belong to the neighbouring
  /// months. They are drawn faintly rather than left blank, so the grid keeps
  /// its shape.
  final bool inMonth;

  /// The allowance lands on this day — the first Friday of its month.
  final bool isPayday;

  /// This day falls inside the period being viewed.
  final bool inPeriod;

  /// The first or last day of the period, which get the rounded ends of the
  /// highlight.
  final bool isPeriodStart;
  final bool isPeriodEnd;

  final bool isToday;

  const CalendarDay({
    required this.date,
    required this.inMonth,
    required this.isPayday,
    required this.inPeriod,
    required this.isPeriodStart,
    required this.isPeriodEnd,
    required this.isToday,
  });
}

/// One month, as the six-by-seven grid a calendar is drawn on.
class CalendarMonth {
  final int year;
  final int month;

  /// Weeks, each of seven days, Monday first.
  ///
  /// Monday rather than Sunday because that is the South African convention,
  /// and because it puts payday — always a Friday — in the same column every
  /// month, which is the whole point of looking at this screen.
  final List<List<CalendarDay>> weeks;

  /// The first Friday of this month: the day the money arrives.
  final DateTime payday;

  const CalendarMonth({
    required this.year,
    required this.month,
    required this.weeks,
    required this.payday,
  });

  static const List<String> monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  /// Monday first, matching [weeks].
  static const List<String> weekdayInitials = [
    'M', 'T', 'W', 'T', 'F', 'S', 'S',
  ];

  String get label => '${monthNames[month - 1]} $year';
}

/// Builds the grid for one month.
///
/// [period] shades the days the student is currently spending, which is what
/// turns a calendar into an answer to "how long does this have to last".
CalendarMonth buildCalendarMonth({
  required int year,
  required int month,
  required DateTime today,
  AllowancePeriod? period,
}) {
  final firstOfMonth = DateTime(year, month, 1);
  final payday = firstFridayOf(year, month);
  final todayOnly = dateOnly(today);

  // Monday is 1 in DateTime.weekday, so this is how far back the grid starts.
  final leading = firstOfMonth.weekday - DateTime.monday;
  final gridStart = firstOfMonth.subtract(Duration(days: leading));

  final weeks = <List<CalendarDay>>[];
  var cursor = gridStart;

  // Six rows always. A fixed height stops the surrounding layout jumping when
  // the student pages between a five-row month and a six-row one.
  for (var week = 0; week < 6; week++) {
    final days = <CalendarDay>[];
    for (var day = 0; day < 7; day++) {
      final date = DateTime(cursor.year, cursor.month, cursor.day);
      days.add(CalendarDay(
        date: date,
        inMonth: date.month == month && date.year == year,
        isPayday: date == firstFridayOf(date.year, date.month),
        inPeriod: period?.contains(date) ?? false,
        isPeriodStart: period != null && date == period.start,
        isPeriodEnd: period != null && date == period.end,
        isToday: date == todayOnly,
      ));
      cursor = cursor.add(const Duration(days: 1));
    }
    weeks.add(days);
  }

  return CalendarMonth(
    year: year,
    month: month,
    weeks: weeks,
    payday: payday,
  );
}

/// The next few paydays after [from], for the list beside the grid.
List<DateTime> upcomingPaydays(DateTime from, {int count = 3}) {
  final result = <DateTime>[];
  var year = from.year;
  var month = from.month;
  final start = dateOnly(from);

  // Look ahead a couple of years at most; a payday every month means this
  // terminates almost immediately.
  for (var i = 0; i < count + 13 && result.length < count; i++) {
    final payday = firstFridayOf(year, month);
    if (payday.isAfter(start)) result.add(payday);
    if (month == 12) {
      month = 1;
      year++;
    } else {
      month++;
    }
  }
  return result;
}

/// Whole days from [from] until [payday], floored at zero.
int daysUntil(DateTime payday, DateTime from) {
  final days = dateOnly(payday).difference(dateOnly(from)).inDays;
  return days < 0 ? 0 : days;
}
