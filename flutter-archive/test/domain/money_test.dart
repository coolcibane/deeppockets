import 'package:deep_pockets/core/money.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-01 .. T-10 — the Money value type (Step 3).
void main() {
  group('Money arithmetic', () {
    test('T-01 adds and subtracts without losing cents', () {
      // The case that motivates the whole type: 0.1 + 0.2 in binary floating
      // point is 0.30000000000000004.
      final tenCents = Money.fromRands(0.1);
      final twentyCents = Money.fromRands(0.2);

      expect((tenCents + twentyCents).cents, 30);
      expect(tenCents + twentyCents, Money.fromRands(0.3));
    });

    test('T-02 a thousand small additions stay exact', () {
      var total = Money.zero;
      for (var i = 0; i < 1000; i++) {
        total = total + Money.fromRands(0.01);
      }
      expect(total, Money.rands(10));
      expect(total.cents, 1000);
    });

    test('T-03 multiplies by a count', () {
      expect(Money.fromRands(36.99) * 3, Money(11097));
    });

    test('T-04 goes negative on an overspend', () {
      final remaining = Money.rands(50) - Money.rands(80);
      expect(remaining.isNegative, isTrue);
      expect(remaining.cents, -3000);
    });

    test('T-05 divides with rounding, and refuses a zero divisor', () {
      // R100 across 3 days: 3333.33 cents rounds to 3333.
      expect(Money.rands(100).dividedBy(3), Money(3333));
      // R1,00 across 8: 12.5 cents rounds away from zero to 13.
      expect(Money(100).dividedBy(8), Money(13));
      expect(() => Money.rands(100).dividedBy(0), throwsArgumentError);
    });

    test('T-06 compares and sorts', () {
      final amounts = [Money.rands(50), Money.rands(-10), Money.rands(120)]
        ..sort();
      expect(amounts, [Money.rands(-10), Money.rands(50), Money.rands(120)]);
      expect(Money.rands(50) < Money.rands(51), isTrue);
      expect(Money.rands(50) >= Money.rands(50), isTrue);
      expect(Money.max(Money.rands(3), Money.rands(9)), Money.rands(9));
      expect(Money.min(Money.rands(3), Money.rands(9)), Money.rands(3));
    });

    test('T-07 sums an empty list to zero', () {
      expect(Money.sum(const []), Money.zero);
      expect(Money.sum([Money.rands(10), Money.rands(5)]), Money.rands(15));
    });
  });

  group('Money.format', () {
    test('T-08 uses the South African convention', () {
      // A comma for the decimal separator, a space for thousands.
      expect(Money(234050).format(), 'R2 340,50');
      expect(Money(50).format(), 'R0,50');
      expect(Money(0).format(), 'R0,00');
      expect(Money(100000000).format(), 'R1 000 000,00');
    });

    test('T-09 formats a negative amount with the sign outside the R', () {
      expect(Money(-234050).format(), '-R2 340,50');
    });

    test('T-10 rounds rather than truncates without cents', () {
      // The mockup shows whole rand on pocket rows and the hero card.
      expect(Money(234050).format(showCents: false), 'R2 341');
      expect(Money(9960).format(showCents: false), 'R100');
      expect(Money(52000).format(showCents: false), 'R520');
      expect(Money(-9960).format(showCents: false), '-R100');
    });

    test('T-11 parses what it formats', () {
      for (final amount in [Money(234050), Money(50), Money(0), Money(-1234)]) {
        expect(Money.tryParse(amount.format()), amount,
            reason: 'round trip of ${amount.format()}');
      }
      expect(Money.tryParse('36,99'), Money(3699));
      expect(Money.tryParse('36.99'), Money(3699));
      expect(Money.tryParse('not money'), isNull);
      expect(Money.tryParse(''), isNull);
    });
  });
}
