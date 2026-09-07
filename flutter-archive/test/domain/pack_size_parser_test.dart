import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/domain/rules/pack_size_parser.dart';
import 'package:flutter_test/flutter_test.dart';

/// T-153 .. T-196 — the pack size parser (Session 2, Step 2. BR-07).
///
/// The awkward strings below are taken from `assets/catalogue_seed.json`, not
/// invented for the test. If the catalogue grows a shape the parser cannot
/// handle, that shape belongs here.
void main() {
  /// Asserts a name parses to a size in base units, within floating-point
  /// tolerance — 6 × 330 ml is 1.98 litres and binary floating point will not
  /// give exactly that.
  void expectSize(
    String name,
    double size,
    PackUnit unit, {
    double? confidence,
  }) {
    final parsed = parsePackSize(name);
    expect(parsed, isNotNull, reason: 'nothing parsed from "$name"');
    expect(parsed!.size, closeTo(size, 1e-9), reason: 'size of "$name"');
    expect(parsed.unit, unit, reason: 'unit of "$name"');
    if (confidence != null) {
      expect(parsed.confidence, confidence, reason: 'confidence of "$name"');
    }
  }

  group('case and spacing', () {
    test('T-153 kilograms in every casing and spacing', () {
      for (final name in ['Rice 2kg', 'Rice 2 kg', 'Rice 2KG', 'Rice 2Kg']) {
        expectSize(name, 2, PackUnit.kg);
      }
    });

    test('T-154 litres in every casing', () {
      for (final name in ['Oil 2L', 'Oil 2 l', 'Oil 2Lt', 'Oil 2 litre']) {
        expectSize(name, 2, PackUnit.litre);
      }
    });
  });

  group('normalising to base units', () {
    test('T-155 grams become kilograms', () {
      expectSize('Nespray Instant Milk Powder 500g', 0.5, PackUnit.kg);
      expectSize('Robertsons Rajah Mild Curry Powder 7g', 0.007, PackUnit.kg);
      expectSize('Clover Cheddar Cheese 900g', 0.9, PackUnit.kg);
    });

    test('T-156 millilitres become litres', () {
      expectSize('Sunlight Dishwashing Liquid 750ml', 0.75, PackUnit.litre);
      expectSize('Colgate Total Toothpaste 100ml', 0.1, PackUnit.litre);
      expectSize('Tipp-Ex Correction Fluid 20ml', 0.02, PackUnit.litre);
    });

    test('T-157 kilograms and litres are left alone', () {
      expectSize('White Star Super Maize Meal 5kg', 5, PackUnit.kg);
      expectSize('Bonaqua Still Water 5L', 5, PackUnit.litre);
    });
  });

  group('decimal conventions', () {
    test('T-158 the South African comma', () {
      expectSize('Bonaqua Still Water 1,5L', 1.5, PackUnit.litre);
      expectSize('Huletts White Sugar 2,5kg', 2.5, PackUnit.kg);
      expectSize('Clover Tropika Dairy Blend 1,5L', 1.5, PackUnit.litre);
    });

    test('T-159 the full stop, for the same values', () {
      expectSize('Bonaqua Still Water 1.5L', 1.5, PackUnit.litre);
      expectSize('Huletts White Sugar 2.5kg', 2.5, PackUnit.kg);
    });

    test('T-160 both conventions agree', () {
      expect(parsePackSize('Jik 1,5L')!.size, parsePackSize('Jik 1.5L')!.size);
    });

    test('T-161 a decimal gram weight', () {
      expectSize('Nestlé Kit Kat 4 Finger 41,5g', 0.0415, PackUnit.kg);
    });
  });

  group('multipacks', () {
    test('T-162 a six pack of cans multiplies out', () {
      // 6 × 330 ml is 1,98 L — not 0,33 L, which is what a naive parser that
      // found the first size would say.
      expectSize('Coca-Cola Original Taste 6 x 330ml', 1.98, PackUnit.litre);
    });

    test('T-163 a case of 24', () {
      expectSize('Coca-Cola Original Taste 24 x 340ml', 8.16, PackUnit.litre);
    });

    test('T-164 a multipack of grams', () {
      expectSize('Dove Beauty Cream Bar 4 x 100g', 0.4, PackUnit.kg);
      expectSize('Protex Fresh Bath Soap 4 x 150g', 0.6, PackUnit.kg);
      expectSize('Koo Baked Beans in Tomato Sauce 6 x 410g', 2.46, PackUnit.kg);
    });

    test('T-165 a multipack of litres', () {
      expectSize('Parmalat Long Life Full Cream Milk 6 x 1L', 6, PackUnit.litre);
    });

    test('T-166 the multiplier symbol may be × or x', () {
      expect(
        parsePackSize('Cans 6 × 330ml')!.size,
        closeTo(parsePackSize('Cans 6 x 330ml')!.size, 1e-9),
      );
    });

    test('T-167 a multipack does not lose the count to a stray number', () {
      // "2 Minute" is not a pack size and "5 x 73g" is.
      expectSize('Maggi 2 Minute Noodles Chicken 5 x 73g', 0.365, PackUnit.kg);
    });

    test('T-168 a multipack scores below a plain size', () {
      expect(
        parsePackSize('Cans 6 x 330ml')!.confidence,
        lessThan(parsePackSize('Bottle 2L')!.confidence),
      );
    });
  });

  group('count packs', () {
    test('T-169 apostrophe counts', () {
      expectSize("Nulaid Large Eggs 18's", 18, PackUnit.unit);
      expectSize("Nulaid Large Eggs 6's", 6, PackUnit.unit);
      expectSize("Nulaid Large Eggs 30's", 30, PackUnit.unit);
    });

    test('T-170 the word pack', () {
      expectSize('Sasko Hot Dog Rolls 6 pack', 6, PackUnit.unit);
      expectSize('Knorrox Beef Stock Cubes 24 pack', 24, PackUnit.unit);
      expectSize('Freshpak Rooibos Tea Bags 80 pack', 80, PackUnit.unit);
    });

    test('T-171 a hyphenated pack', () {
      expectSize('Rolls 12-pack', 12, PackUnit.unit);
      expectSize('Rolls 12 - pack', 12, PackUnit.unit);
    });

    test('T-172 a count is rankable but scores lowest', () {
      final count = parsePackSize('Rolls 6 pack')!;
      expect(count.confidence, PackSize.rankableConfidence);
      expect(count.isRankable, isTrue);
      expect(
        count.confidence,
        lessThan(parsePackSize('Flour 1kg')!.confidence),
      );
    });
  });

  group('finding the size inside a longer string', () {
    test('T-173 a marketing prefix does not hide the size', () {
      expectSize('Ace Super Maize Meal Economy 5kg', 5, PackUnit.kg);
      expectSize('Tastic Parboiled Rice Value Pack 5kg', 5, PackUnit.kg);
      expectSize('White Star Super Maize Meal Bulk 10kg', 10, PackUnit.kg);
      expectSize('Fresh Potatoes Economy 7kg', 7, PackUnit.kg);
    });

    test('T-174 a size in the middle of a name', () {
      expectSize('Economy 5kg Special Offer', 5, PackUnit.kg);
    });

    test('T-175 "Value Pack" is not read as a count', () {
      // "Pack" with no number in front of it is marketing, not a quantity.
      final parsed = parsePackSize('Tastic Parboiled Rice Value Pack 5kg')!;
      expect(parsed.unit, PackUnit.kg);
      expect(parsed.size, 5);
    });
  });

  group('two numbers, one size', () {
    test('T-176 a product name containing a formulation number', () {
      // "2in1" is a formulation, "3kg" is the pack.
      expectSize('Omo 2in1 Auto Washing Powder 3kg', 3, PackUnit.kg);
      expectSize('Omo Washing Powder 2in1 Auto 3kg', 3, PackUnit.kg);
    });

    test('T-177 a ply count is not a pack size', () {
      expectSize('Baby Soft 2 Ply Toilet Tissue 9 pack', 9, PackUnit.unit);
      expectSize('Twinsaver 1 Ply Toilet Tissue 4 pack', 4, PackUnit.unit);
    });

    test('T-178 a product code is not a pack size', () {
      expect(parsePackSize('Casio FX-82ZA Scientific Calculator Each'), isNull);
    });

    test('T-179 a paper size is not a pack size', () {
      expectSize('Croxley A4 Exam Pad 100 pack', 100, PackUnit.unit);
      expectSize('Typek A4 Printing Paper 500 pack', 500, PackUnit.unit);
    });

    test('T-180 the last size wins, and says it was not certain', () {
      final parsed = parsePackSize('Refill 500g Bonus 2kg')!;
      expect(parsed.size, 2);
      expect(parsed.confidence, lessThan(0.95),
          reason: 'the parser had to choose between two sizes');
    });
  });

  group('returning null is the right answer', () {
    test('T-181 unparseable size words', () {
      for (final name in [
        'Fresh Mixed Vegetable Pack Assorted',
        'Fresh Bananas Bunch',
        'Fresh Spinach Bunch',
        'Fresh Tomatoes Each',
        'Sweets Mixed Sweets Assorted',
      ]) {
        expect(parsePackSize(name), isNull, reason: name);
      }
    });

    test('T-182 a data bundle is not one gram', () {
      // The word boundary after the unit is what stops "1GB" parsing as 1 g.
      // Without it a data bundle would be ranked against maize meal.
      expect(parsePackSize('Vodacom Data Bundle 1GB Each'), isNull);
      expect(parsePackSize('MTN Data Bundle 2GB Each'), isNull);
    });

    test('T-183 an airtime denomination is not a size', () {
      expect(parsePackSize('Vodacom Airtime Voucher R29'), isNull);
      expect(parsePackSize('MTN Airtime Voucher R55'), isNull);
    });

    test('T-184 a length is not a pack size', () {
      expect(parsePackSize('Croxley Plastic Ruler 30cm Each'), isNull);
    });

    test('T-185 an empty or blank name', () {
      expect(parsePackSize(''), isNull);
      expect(parsePackSize('   '), isNull);
    });

    test('T-186 a name with no numbers at all', () {
      expect(parsePackSize('Marmite Yeast Extract Spread'), isNull);
    });
  });

  group('calculateUnitPrice', () {
    test('T-187 rand per kilogram', () {
      final size = parsePackSize('Tastic Parboiled Rice 2kg')!;
      final unitPrice = calculateUnitPrice(Money.fromRands(36.80), size);

      expect(unitPrice.amount, Money(1840));
      expect(unitPrice.unit, PackUnit.kg);
      expect(unitPrice.label, 'R18,40 per kg');
    });

    test('T-188 the bigger pack can be the cheaper one', () {
      // The whole point of the feature: R99,99 for 5 kg beats R24,99 for 1 kg,
      // and the shelf price says the opposite.
      final big = calculateUnitPrice(
        Money.fromRands(99.99),
        parsePackSize('Spekko Long Grain Rice 5kg')!,
      );
      final small = calculateUnitPrice(
        Money.fromRands(24.99),
        parsePackSize('House Brand Rice 1kg')!,
      );

      expect(big.amount < small.amount, isTrue);
      expect(big.amount, Money(2000));
      expect(small.amount, Money(2499));
    });

    test('T-189 rand per litre', () {
      final size = parsePackSize('Sunfoil Sunflower Oil 750ml')!;
      final unitPrice = calculateUnitPrice(Money.fromRands(28.00), size);

      expect(unitPrice.unit, PackUnit.litre);
      expect(unitPrice.amount, Money(3733));
    });

    test('T-190 rand per item', () {
      final size = parsePackSize("Nulaid Large Eggs 18's")!;
      final unitPrice = calculateUnitPrice(Money.fromRands(72.00), size);

      expect(unitPrice.unit, PackUnit.unit);
      expect(unitPrice.amount, Money(400));
      expect(unitPrice.label, 'R4,00 per unit');
    });

    test('T-191 a multipack prices per base unit, not per pack', () {
      final size = parsePackSize('Coca-Cola Original Taste 6 x 330ml')!;
      final unitPrice = calculateUnitPrice(Money.fromRands(75.00), size);

      // R75 for 1,98 L is R37,88 per litre.
      expect(unitPrice.unit, PackUnit.litre);
      expect(unitPrice.amount, Money(3788));
    });

    test('T-192 units are never compared across kinds', () {
      final perKg = calculateUnitPrice(
        Money.rands(50),
        parsePackSize('Rice 2kg')!,
      );
      final perLitre = calculateUnitPrice(
        Money.rands(50),
        parsePackSize('Oil 2L')!,
      );

      expect(perKg.comparableTo(perLitre), isFalse);
      expect(perKg.comparableTo(perKg), isTrue);
    });

    test('T-193 dividing by a pack of no size is an error', () {
      expect(
        () => calculateUnitPrice(
          Money.rands(50),
          const PackSize(
            size: 0,
            unit: PackUnit.kg,
            confidence: 1,
            matchedText: '',
          ),
        ),
        throwsArgumentError,
      );
    });
  });

  group('storage precision', () {
    test('T-194 the stored figure keeps the extra two places', () {
      // R99,99 for 5 kg and R40,00 for 2 kg both round to R20,00 per kg at cent
      // precision, and only one of them is actually cheaper. The column is
      // NUMERIC(10,4) for exactly this reason.
      final a = unitPriceInTenThousandths(
        Money.fromRands(99.99),
        parsePackSize('Rice 5kg')!,
      );
      final b = unitPriceInTenThousandths(
        Money.fromRands(40.00),
        parsePackSize('Rice 2kg')!,
      );

      expect(a, 199980); // R19,9980 per kg
      expect(b, 200000); // R20,0000 per kg
      expect(a, lessThan(b));

      // At cent precision the difference vanishes.
      expect(
        calculateUnitPrice(Money.fromRands(99.99), parsePackSize('Rice 5kg')!)
            .amount,
        calculateUnitPrice(Money.fromRands(40.00), parsePackSize('Rice 2kg')!)
            .amount,
      );
    });

    test('T-195 storage rejects a zero pack size', () {
      expect(
        () => unitPriceInTenThousandths(
          Money.rands(10),
          const PackSize(
            size: 0,
            unit: PackUnit.kg,
            confidence: 1,
            matchedText: '',
          ),
        ),
        throwsArgumentError,
      );
    });
  });

  group('unitPriceFor', () {
    test('T-196 prices a parseable name and refuses an unparseable one', () {
      expect(
        unitPriceFor('Tastic Parboiled Rice 2kg', Money.fromRands(36.80))
            ?.amount,
        Money(1840),
      );
      // No size, no ranking. The null is the contract.
      expect(unitPriceFor('Fresh Bananas Bunch', Money.rands(32)), isNull);
    });
  });
}
