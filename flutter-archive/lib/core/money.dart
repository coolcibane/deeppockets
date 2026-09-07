/// A rand amount, held as a whole number of cents.
///
/// Money is never a `double` in this codebase. `0.1 + 0.2 != 0.3` in binary
/// floating point, and a budgeting app that loses a cent per transaction is
/// worse than no budgeting app at all. Every amount that reaches the database,
/// a rule, or a screen passes through this type.
///
/// The reference schema declares money columns as `NUMERIC(10,2)`. The drift
/// implementation stores them as `INTEGER` cents; the mapping is
/// `cents = rand * 100`, exact in both directions for two decimal places.
///
/// [Money] is deliberately allowed to go negative: an overspent pocket has a
/// negative remaining balance and hiding that would hide the problem. Columns
/// that may not go negative carry their own database check.
class Money implements Comparable<Money> {
  /// The amount in whole cents. Negative for a debt or an overspend.
  final int cents;

  const Money(this.cents);

  static const Money zero = Money(0);

  /// Builds from a rand figure. Rounds half away from zero, so 0.005 becomes a
  /// cent rather than silently vanishing.
  factory Money.fromRands(num rands) => Money((rands * 100).round());

  /// Builds from whole rand, the unit the allocation steppers work in.
  const Money.rands(int rands) : cents = rands * 100;

  /// Parses `"2 340,50"`, `"2340.50"`, `"R2 340,50"` or `"2340"`.
  ///
  /// Returns null rather than throwing — this backs a text field, and a partly
  /// typed amount is a normal state, not an error.
  static Money? tryParse(String input) {
    final cleaned = input
        .replaceAll('R', '')
        .replaceAll(_groupSeparator, '')
        .replaceAll(' ', '')
        .replaceAll(' ', '')
        .replaceAll(',', '.')
        .trim();
    if (cleaned.isEmpty) return null;
    final value = double.tryParse(cleaned);
    if (value == null) return null;
    return Money.fromRands(value);
  }

  Money operator +(Money other) => Money(cents + other.cents);

  Money operator -(Money other) => Money(cents - other.cents);

  /// Multiplication by a count — three of the same item, seven equal pockets.
  /// There is deliberately no multiplication by a double: that is where
  /// rounding error gets in.
  Money operator *(int factor) => Money(cents * factor);

  Money operator -() => Money(-cents);

  bool operator <(Money other) => cents < other.cents;

  bool operator <=(Money other) => cents <= other.cents;

  bool operator >(Money other) => cents > other.cents;

  bool operator >=(Money other) => cents >= other.cents;

  /// Integer division, rounded to the nearest cent. Used for a daily budget or
  /// an even split; [splitEvenly] in the allocation rules is what to reach for
  /// when the parts must add back up to the whole exactly.
  Money dividedBy(int divisor) {
    if (divisor == 0) {
      throw ArgumentError.value(divisor, 'divisor', 'cannot divide money by zero');
    }
    return Money((cents / divisor).round());
  }

  /// The ratio of this amount to [other], as a plain number. Only ever used for
  /// a proportion — a bar width, a health fraction — never to derive an amount.
  double ratioTo(Money other) {
    if (other.cents == 0) return 0;
    return cents / other.cents;
  }

  bool get isNegative => cents < 0;

  bool get isZero => cents == 0;

  bool get isPositive => cents > 0;

  Money get abs => Money(cents.abs());

  /// The whole-rand part, truncated. For display only.
  int get wholeRands => cents ~/ 100;

  static Money max(Money a, Money b) => a >= b ? a : b;

  static Money min(Money a, Money b) => a <= b ? a : b;

  /// Sums a list, returning [zero] for an empty one.
  static Money sum(Iterable<Money> amounts) =>
      amounts.fold(Money.zero, (total, item) => total + item);

  /// South African convention: a comma for the decimal separator and a space
  /// for the thousands separator. `Money(234050).format()` is `R2 340,50`.
  ///
  /// Set [showCents] false for the whole-rand figures the mockup uses in pocket
  /// rows and on the hero card — `R2 341`. This is the only currency formatter
  /// in the app; no widget builds a rand string by hand.
  String format({bool showCents = true}) {
    final negative = cents < 0;
    final absolute = cents.abs();

    final String digits;
    final String fraction;
    if (showCents) {
      digits = (absolute ~/ 100).toString();
      fraction = ',${(absolute % 100).toString().padLeft(2, '0')}';
    } else {
      // Round to the nearest rand rather than truncating, so R99,60 reads as
      // R100 and not R99.
      digits = ((absolute + 50) ~/ 100).toString();
      fraction = '';
    }

    return '${negative ? '-' : ''}R${_group(digits)}$fraction';
  }

  static const String _groupSeparator = ' ';

  static String _group(String digits) {
    final buffer = StringBuffer();
    for (var i = 0; i < digits.length; i++) {
      if (i > 0 && (digits.length - i) % 3 == 0) buffer.write(_groupSeparator);
      buffer.write(digits[i]);
    }
    return buffer.toString();
  }

  @override
  int compareTo(Money other) => cents.compareTo(other.cents);

  @override
  bool operator ==(Object other) => other is Money && other.cents == cents;

  @override
  int get hashCode => cents.hashCode;

  @override
  String toString() => format();
}
