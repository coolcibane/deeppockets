import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { PackUnit } from '../models/enums';
import {
  PackSize,
  calculateUnitPrice,
  parsePackSize,
  unitPriceFor,
  unitPriceInTenThousandths,
} from './packSizeParser';

/**
 * T-153 .. T-196 — the pack size parser (Session 2, Step 2. BR-07).
 *
 * The awkward strings below are taken from `assets/catalogue_seed.json`, not
 * invented for the test. If the catalogue grows a shape the parser cannot
 * handle, that shape belongs here.
 */

/**
 * Asserts a name parses to a size in base units, within floating-point
 * tolerance — 6 × 330 ml is 1.98 litres and binary floating point will not
 * give exactly that.
 */
function expectSize(
  name: string,
  size: number,
  unit: PackUnit,
  opts: { confidence?: number } = {}
): void {
  const parsed = parsePackSize(name);
  expect(parsed, `nothing parsed from "${name}"`).not.toBeNull();
  expect(parsed!.size, `size of "${name}"`).toBeCloseTo(size, 9);
  expect(parsed!.unit, `unit of "${name}"`).toBe(unit);
  if (opts.confidence !== undefined) {
    expect(parsed!.confidence, `confidence of "${name}"`).toBe(opts.confidence);
  }
}

describe('case and spacing', () => {
  it('T-153 kilograms in every casing and spacing', () => {
    for (const name of ['Rice 2kg', 'Rice 2 kg', 'Rice 2KG', 'Rice 2Kg']) {
      expectSize(name, 2, PackUnit.kg);
    }
  });

  it('T-154 litres in every casing', () => {
    for (const name of ['Oil 2L', 'Oil 2 l', 'Oil 2Lt', 'Oil 2 litre']) {
      expectSize(name, 2, PackUnit.litre);
    }
  });
});

describe('normalising to base units', () => {
  it('T-155 grams become kilograms', () => {
    expectSize('Nespray Instant Milk Powder 500g', 0.5, PackUnit.kg);
    expectSize('Robertsons Rajah Mild Curry Powder 7g', 0.007, PackUnit.kg);
    expectSize('Clover Cheddar Cheese 900g', 0.9, PackUnit.kg);
  });

  it('T-156 millilitres become litres', () => {
    expectSize('Sunlight Dishwashing Liquid 750ml', 0.75, PackUnit.litre);
    expectSize('Colgate Total Toothpaste 100ml', 0.1, PackUnit.litre);
    expectSize('Tipp-Ex Correction Fluid 20ml', 0.02, PackUnit.litre);
  });

  it('T-157 kilograms and litres are left alone', () => {
    expectSize('White Star Super Maize Meal 5kg', 5, PackUnit.kg);
    expectSize('Bonaqua Still Water 5L', 5, PackUnit.litre);
  });
});

describe('decimal conventions', () => {
  it('T-158 the South African comma', () => {
    expectSize('Bonaqua Still Water 1,5L', 1.5, PackUnit.litre);
    expectSize('Huletts White Sugar 2,5kg', 2.5, PackUnit.kg);
    expectSize('Clover Tropika Dairy Blend 1,5L', 1.5, PackUnit.litre);
  });

  it('T-159 the full stop, for the same values', () => {
    expectSize('Bonaqua Still Water 1.5L', 1.5, PackUnit.litre);
    expectSize('Huletts White Sugar 2.5kg', 2.5, PackUnit.kg);
  });

  it('T-160 both conventions agree', () => {
    expect(parsePackSize('Jik 1,5L')!.size).toBe(parsePackSize('Jik 1.5L')!.size);
  });

  it('T-161 a decimal gram weight', () => {
    expectSize('Nestlé Kit Kat 4 Finger 41,5g', 0.0415, PackUnit.kg);
  });
});

describe('multipacks', () => {
  it('T-162 a six pack of cans multiplies out', () => {
    // 6 × 330 ml is 1,98 L — not 0,33 L, which is what a naive parser that
    // found the first size would say.
    expectSize('Coca-Cola Original Taste 6 x 330ml', 1.98, PackUnit.litre);
  });

  it('T-163 a case of 24', () => {
    expectSize('Coca-Cola Original Taste 24 x 340ml', 8.16, PackUnit.litre);
  });

  it('T-164 a multipack of grams', () => {
    expectSize('Dove Beauty Cream Bar 4 x 100g', 0.4, PackUnit.kg);
    expectSize('Protex Fresh Bath Soap 4 x 150g', 0.6, PackUnit.kg);
    expectSize('Koo Baked Beans in Tomato Sauce 6 x 410g', 2.46, PackUnit.kg);
  });

  it('T-165 a multipack of litres', () => {
    expectSize('Parmalat Long Life Full Cream Milk 6 x 1L', 6, PackUnit.litre);
  });

  it('T-166 the multiplier symbol may be × or x', () => {
    expect(parsePackSize('Cans 6 × 330ml')!.size).toBeCloseTo(
      parsePackSize('Cans 6 x 330ml')!.size,
      9
    );
  });

  it('T-167 a multipack does not lose the count to a stray number', () => {
    // "2 Minute" is not a pack size and "5 x 73g" is.
    expectSize('Maggi 2 Minute Noodles Chicken 5 x 73g', 0.365, PackUnit.kg);
  });

  it('T-168 a multipack scores below a plain size', () => {
    expect(parsePackSize('Cans 6 x 330ml')!.confidence).toBeLessThan(
      parsePackSize('Bottle 2L')!.confidence
    );
  });
});

describe('count packs', () => {
  it('T-169 apostrophe counts', () => {
    expectSize("Nulaid Large Eggs 18's", 18, PackUnit.unit);
    expectSize("Nulaid Large Eggs 6's", 6, PackUnit.unit);
    expectSize("Nulaid Large Eggs 30's", 30, PackUnit.unit);
  });

  it('T-170 the word pack', () => {
    expectSize('Sasko Hot Dog Rolls 6 pack', 6, PackUnit.unit);
    expectSize('Knorrox Beef Stock Cubes 24 pack', 24, PackUnit.unit);
    expectSize('Freshpak Rooibos Tea Bags 80 pack', 80, PackUnit.unit);
  });

  it('T-171 a hyphenated pack', () => {
    expectSize('Rolls 12-pack', 12, PackUnit.unit);
    expectSize('Rolls 12 - pack', 12, PackUnit.unit);
  });

  it('T-172 a count is rankable but scores lowest', () => {
    const count = parsePackSize('Rolls 6 pack')!;
    expect(count.confidence).toBe(PackSize.rankableConfidence);
    expect(count.isRankable).toBe(true);
    expect(count.confidence).toBeLessThan(parsePackSize('Flour 1kg')!.confidence);
  });
});

describe('finding the size inside a longer string', () => {
  it('T-173 a marketing prefix does not hide the size', () => {
    expectSize('Ace Super Maize Meal Economy 5kg', 5, PackUnit.kg);
    expectSize('Tastic Parboiled Rice Value Pack 5kg', 5, PackUnit.kg);
    expectSize('White Star Super Maize Meal Bulk 10kg', 10, PackUnit.kg);
    expectSize('Fresh Potatoes Economy 7kg', 7, PackUnit.kg);
  });

  it('T-174 a size in the middle of a name', () => {
    expectSize('Economy 5kg Special Offer', 5, PackUnit.kg);
  });

  it('T-175 "Value Pack" is not read as a count', () => {
    // "Pack" with no number in front of it is marketing, not a quantity.
    const parsed = parsePackSize('Tastic Parboiled Rice Value Pack 5kg')!;
    expect(parsed.unit).toBe(PackUnit.kg);
    expect(parsed.size).toBe(5);
  });
});

describe('two numbers, one size', () => {
  it('T-176 a product name containing a formulation number', () => {
    // "2in1" is a formulation, "3kg" is the pack.
    expectSize('Omo 2in1 Auto Washing Powder 3kg', 3, PackUnit.kg);
    expectSize('Omo Washing Powder 2in1 Auto 3kg', 3, PackUnit.kg);
  });

  it('T-177 a ply count is not a pack size', () => {
    expectSize('Baby Soft 2 Ply Toilet Tissue 9 pack', 9, PackUnit.unit);
    expectSize('Twinsaver 1 Ply Toilet Tissue 4 pack', 4, PackUnit.unit);
  });

  it('T-178 a product code is not a pack size', () => {
    expect(parsePackSize('Casio FX-82ZA Scientific Calculator Each')).toBeNull();
  });

  it('T-179 a paper size is not a pack size', () => {
    expectSize('Croxley A4 Exam Pad 100 pack', 100, PackUnit.unit);
    expectSize('Typek A4 Printing Paper 500 pack', 500, PackUnit.unit);
  });

  it('T-180 the last size wins, and says it was not certain', () => {
    const parsed = parsePackSize('Refill 500g Bonus 2kg')!;
    expect(parsed.size).toBe(2);
    // The parser had to choose between two sizes.
    expect(parsed.confidence).toBeLessThan(0.95);
  });
});

describe('returning null is the right answer', () => {
  it('T-181 unparseable size words', () => {
    for (const name of [
      'Fresh Mixed Vegetable Pack Assorted',
      'Fresh Bananas Bunch',
      'Fresh Spinach Bunch',
      'Fresh Tomatoes Each',
      'Sweets Mixed Sweets Assorted',
    ]) {
      expect(parsePackSize(name), name).toBeNull();
    }
  });

  it('T-182 a data bundle is not one gram', () => {
    // The word boundary after the unit is what stops "1GB" parsing as 1 g.
    // Without it a data bundle would be ranked against maize meal.
    expect(parsePackSize('Vodacom Data Bundle 1GB Each')).toBeNull();
    expect(parsePackSize('MTN Data Bundle 2GB Each')).toBeNull();
  });

  it('T-183 an airtime denomination is not a size', () => {
    expect(parsePackSize('Vodacom Airtime Voucher R29')).toBeNull();
    expect(parsePackSize('MTN Airtime Voucher R55')).toBeNull();
  });

  it('T-184 a length is not a pack size', () => {
    expect(parsePackSize('Croxley Plastic Ruler 30cm Each')).toBeNull();
  });

  it('T-185 an empty or blank name', () => {
    expect(parsePackSize('')).toBeNull();
    expect(parsePackSize('   ')).toBeNull();
  });

  it('T-186 a name with no numbers at all', () => {
    expect(parsePackSize('Marmite Yeast Extract Spread')).toBeNull();
  });
});

describe('calculateUnitPrice', () => {
  it('T-187 rand per kilogram', () => {
    const size = parsePackSize('Tastic Parboiled Rice 2kg')!;
    const unitPrice = calculateUnitPrice(Money.fromRands(36.8), size);

    expect(unitPrice.amount).toEqual(new Money(1840));
    expect(unitPrice.unit).toBe(PackUnit.kg);
    expect(unitPrice.label).toBe('R18,40 per kg');
  });

  it('T-188 the bigger pack can be the cheaper one', () => {
    // The whole point of the feature: R99,99 for 5 kg beats R24,99 for 1 kg,
    // and the shelf price says the opposite.
    const big = calculateUnitPrice(
      Money.fromRands(99.99),
      parsePackSize('Spekko Long Grain Rice 5kg')!
    );
    const small = calculateUnitPrice(
      Money.fromRands(24.99),
      parsePackSize('House Brand Rice 1kg')!
    );

    expect(big.amount.lt(small.amount)).toBe(true);
    expect(big.amount).toEqual(new Money(2000));
    expect(small.amount).toEqual(new Money(2499));
  });

  it('T-189 rand per litre', () => {
    const size = parsePackSize('Sunfoil Sunflower Oil 750ml')!;
    const unitPrice = calculateUnitPrice(Money.fromRands(28.0), size);

    expect(unitPrice.unit).toBe(PackUnit.litre);
    expect(unitPrice.amount).toEqual(new Money(3733));
  });

  it('T-190 rand per item', () => {
    const size = parsePackSize("Nulaid Large Eggs 18's")!;
    const unitPrice = calculateUnitPrice(Money.fromRands(72.0), size);

    expect(unitPrice.unit).toBe(PackUnit.unit);
    expect(unitPrice.amount).toEqual(new Money(400));
    expect(unitPrice.label).toBe('R4,00 per unit');
  });

  it('T-191 a multipack prices per base unit, not per pack', () => {
    const size = parsePackSize('Coca-Cola Original Taste 6 x 330ml')!;
    const unitPrice = calculateUnitPrice(Money.fromRands(75.0), size);

    // R75 for 1,98 L is R37,88 per litre.
    expect(unitPrice.unit).toBe(PackUnit.litre);
    expect(unitPrice.amount).toEqual(new Money(3788));
  });

  it('T-192 units are never compared across kinds', () => {
    const perKg = calculateUnitPrice(Money.rands(50), parsePackSize('Rice 2kg')!);
    const perLitre = calculateUnitPrice(Money.rands(50), parsePackSize('Oil 2L')!);

    expect(perKg.comparableTo(perLitre)).toBe(false);
    expect(perKg.comparableTo(perKg)).toBe(true);
  });

  it('T-193 dividing by a pack of no size is an error', () => {
    expect(() =>
      calculateUnitPrice(
        Money.rands(50),
        new PackSize({
          size: 0,
          unit: PackUnit.kg,
          confidence: 1,
          matchedText: '',
        })
      )
    ).toThrow(RangeError);
  });
});

describe('storage precision', () => {
  it('T-194 the stored figure keeps the extra two places', () => {
    // R99,99 for 5 kg and R40,00 for 2 kg both round to R20,00 per kg at cent
    // precision, and only one of them is actually cheaper. The column is
    // NUMERIC(10,4) for exactly this reason.
    const a = unitPriceInTenThousandths(
      Money.fromRands(99.99),
      parsePackSize('Rice 5kg')!
    );
    const b = unitPriceInTenThousandths(
      Money.fromRands(40.0),
      parsePackSize('Rice 2kg')!
    );

    expect(a).toBe(199980); // R19,9980 per kg
    expect(b).toBe(200000); // R20,0000 per kg
    expect(a).toBeLessThan(b);

    // At cent precision the difference vanishes.
    expect(
      calculateUnitPrice(Money.fromRands(99.99), parsePackSize('Rice 5kg')!)
        .amount
    ).toEqual(
      calculateUnitPrice(Money.fromRands(40.0), parsePackSize('Rice 2kg')!)
        .amount
    );
  });

  it('T-195 storage rejects a zero pack size', () => {
    expect(() =>
      unitPriceInTenThousandths(
        Money.rands(10),
        new PackSize({
          size: 0,
          unit: PackUnit.kg,
          confidence: 1,
          matchedText: '',
        })
      )
    ).toThrow(RangeError);
  });
});

describe('unitPriceFor', () => {
  it('T-196 prices a parseable name and refuses an unparseable one', () => {
    expect(
      unitPriceFor('Tastic Parboiled Rice 2kg', Money.fromRands(36.8))?.amount
    ).toEqual(new Money(1840));
    // No size, no ranking. The null is the contract.
    expect(unitPriceFor('Fresh Bananas Bunch', Money.rands(32))).toBeNull();
  });
});
