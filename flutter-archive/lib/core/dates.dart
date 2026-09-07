/// Period date maths.
///
/// NSFAS pays on the first Friday of the month. A period therefore runs from
/// that Friday to the day before the next month's first Friday, which makes it
/// 28 to 35 days long. Nothing in this app may assume 30 — spend velocity
/// divides by the real number of days left, or it lies to the student.
library;

/// One allowance period: a first Friday, and the day before the next one.
class AllowancePeriod {
  /// The first Friday. Money arrives on this date.
  final DateTime start;

  /// The last day of the period, inclusive. The day before the next first
  /// Friday.
  final DateTime end;

  const AllowancePeriod({required this.start, required this.end});

  /// Inclusive of both ends, so a Friday-to-Thursday period is 28.
  int get lengthInDays => end.difference(start).inDays + 1;

  bool contains(DateTime date) {
    final day = dateOnly(date);
    return !day.isBefore(start) && !day.isAfter(end);
  }

  @override
  bool operator ==(Object other) =>
      other is AllowancePeriod && other.start == start && other.end == end;

  @override
  int get hashCode => Object.hash(start, end);

  @override
  String toString() => 'AllowancePeriod(${_iso(start)} .. ${_iso(end)})';

  static String _iso(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-'
      '${d.month.toString().padLeft(2, '0')}-'
      '${d.day.toString().padLeft(2, '0')}';
}

/// Strips the time. Every comparison in this file works on whole days, so a
/// spend at 23:50 does not count as a different day from one at 00:10.
DateTime dateOnly(DateTime date) => DateTime(date.year, date.month, date.day);

/// The first Friday of the given month.
///
/// Worst case is a month starting on a Saturday, where the first Friday is the
/// 7th. Best case is a month starting on a Friday, where it is the 1st.
DateTime firstFridayOf(int year, int month) {
  final firstOfMonth = DateTime(year, month, 1);
  // DateTime.weekday is 1 for Monday through 7 for Sunday; Friday is 5.
  // Dart's % returns a non-negative result for a positive divisor, so this
  // holds for every starting weekday without a branch.
  final offset = (DateTime.friday - firstOfMonth.weekday) % 7;
  return DateTime(year, month, 1 + offset);
}

/// The period [date] falls in.
///
/// A date earlier in the month than its own first Friday belongs to the period
/// that opened in the previous month — 2 September is still August's money if
/// September's first Friday is the 5th.
AllowancePeriod currentPeriodFor(DateTime date) {
  final day = dateOnly(date);
  var start = firstFridayOf(day.year, day.month);
  if (day.isBefore(start)) {
    final previous = _monthBefore(day.year, day.month);
    start = firstFridayOf(previous.year, previous.month);
  }
  return _periodStartingAt(start);
}

/// The period that follows the one starting at [periodStart].
AllowancePeriod nextPeriodAfter(DateTime periodStart) {
  final start = dateOnly(periodStart);
  final next = _monthAfter(start.year, start.month);
  return _periodStartingAt(firstFridayOf(next.year, next.month));
}

/// Whole days between [asOf] and the end of [period].
///
/// Floored at 1. Zero would divide the daily budget by nothing and infinity is
/// not a helpful number to show a student on the last day of the month; one
/// day's worth of budget is.
int daysRemainingIn(AllowancePeriod period, DateTime asOf) {
  final days = period.end.difference(dateOnly(asOf)).inDays;
  return days < 1 ? 1 : days;
}

/// Whole days since the period opened, inclusive of today.
///
/// Also floored at 1, so a burn rate calculated on the first day divides by one
/// day rather than zero.
int daysElapsedIn(AllowancePeriod period, DateTime asOf) {
  final days = dateOnly(asOf).difference(period.start).inDays + 1;
  return days < 1 ? 1 : days;
}

AllowancePeriod _periodStartingAt(DateTime start) {
  final next = _monthAfter(start.year, start.month);
  final nextStart = firstFridayOf(next.year, next.month);
  return AllowancePeriod(
    start: start,
    end: nextStart.subtract(const Duration(days: 1)),
  );
}

({int year, int month}) _monthAfter(int year, int month) =>
    month == 12 ? (year: year + 1, month: 1) : (year: year, month: month + 1);

({int year, int month}) _monthBefore(int year, int month) =>
    month == 1 ? (year: year - 1, month: 12) : (year: year, month: month - 1);
