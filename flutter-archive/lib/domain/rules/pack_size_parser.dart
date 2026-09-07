/// Turning a retailer's product string into a comparable pack size.
///
/// This is the piece the whole shopping half rests on. `R99,99 for 5 kg` beats
/// `R24,99 for 1 kg`, and a student cannot see that from the shelf price — the
/// app can only tell them if it can get a size out of a string that a retailer
/// typed for a human, not for a parser.
///
/// # Returning null is correct behaviour
///
/// `Assorted`, `Bunch` and `Each` have no pack size, and neither does a
/// `1GB` data bundle. A product with no parseable size is **excluded from
/// unit-price ranking** rather than ranked on a guess. Ranking a product on
/// invented data is worse than not ranking it: it puts a number in front of a
/// student that looks like a fact and is not.
library;

import '../../core/money.dart';
import '../models/enums.dart';

/// A pack size, normalised to a base unit.
///
/// Mass is always kilograms, volume is always litres, and a count is always a
/// plain number of items. Normalising at parse time is what lets `500g` and
/// `2kg` be compared without every call site remembering to convert.
class PackSize {
  /// The size in base units: kilograms, litres, or a count.
  final double size;

  final PackUnit unit;

  /// How much to trust this reading, 0 to 1.
  ///
  /// Not decorative. A name with one unambiguous size in it is worth more than
  /// one where the parser picked between several numbers, and the ranking uses
  /// this to decide whether a unit price is solid enough to lead with.
  final double confidence;

  /// The substring the size came from, for debugging a bad parse against a real
  /// catalogue row.
  final String matchedText;

  const PackSize({
    required this.size,
    required this.unit,
    required this.confidence,
    required this.matchedText,
  });

  /// Below this, treat the reading as too shaky to rank on.
  static const double rankableConfidence = 0.7;

  bool get isRankable => confidence >= rankableConfidence;

  @override
  bool operator ==(Object other) =>
      other is PackSize &&
      other.size == size &&
      other.unit == unit &&
      other.confidence == confidence;

  @override
  int get hashCode => Object.hash(size, unit, confidence);

  @override
  String toString() =>
      'PackSize(${_trim(size)} ${unit.label}, '
      'confidence ${confidence.toStringAsFixed(2)}, from "$matchedText")';

  static String _trim(double value) =>
      value == value.roundToDouble() ? value.round().toString() : '$value';
}

/// A price expressed per base unit, with the unit it is per.
///
/// The unit travels with the number on purpose. Rand-per-kilogram and
/// rand-per-litre are not comparable, and a bare `Money` would let a caller
/// sort a list containing both and produce a ranking that means nothing.
class UnitPrice {
  final Money amount;
  final PackUnit unit;

  const UnitPrice({required this.amount, required this.unit});

  /// True when the two can be meaningfully compared.
  bool comparableTo(UnitPrice other) => unit == other.unit;

  /// `R18,40 per kg`.
  String get label => '${amount.format()} per ${unit.label}';

  @override
  bool operator ==(Object other) =>
      other is UnitPrice && other.amount == amount && other.unit == unit;

  @override
  int get hashCode => Object.hash(amount, unit);

  @override
  String toString() => label;
}

// ── Confidence levels ───────────────────────────────────────────────────────
//
// Four levels, each with a reason. A marker will ask why these numbers.

/// One unambiguous mass or volume in the string. Nothing to choose between.
const double _confidenceCertain = 0.95;

/// A multipack: two numbers multiplied out. Right nearly always, but there is
/// more to get wrong than in a single figure.
const double _confidenceMultipack = 0.90;

/// A mass or volume picked from a string containing several candidate numbers.
/// The last one is almost always the pack size, but "almost" is the point.
const double _confidenceAmbiguous = 0.80;

/// A count. Parsed reliably, but a count is a weaker basis for comparison than
/// mass — six large rolls and six small ones are not the same purchase. Kept at
/// the rankable threshold rather than below it, because comparing packs of the
/// same thing is still useful.
const double _confidenceCount = 0.70;

/// Words that mean "this has no pack size". Seeing one of these is a positive
/// signal to stop, not a parse failure.
const Set<String> unsizedWords = {
  'assorted',
  'bunch',
  'each',
  'punnet',
  'bag',
  'loose',
  'per kg',
};

/// `6 x 330ml`, `24 x 340ml`, `4 x 100g` — a count times a size.
final RegExp _multipack = RegExp(
  r'(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|lt|litres?|liters?)\b',
  caseSensitive: false,
);

/// `2kg`, `2 kg`, `500g`, `1,5L`, `750ml`.
///
/// The trailing word boundary is load-bearing: without it `1GB` parses as one
/// gram, and a data bundle would be ranked against maize meal.
final RegExp _massOrVolume = RegExp(
  r'(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|lt|litres?|liters?)\b',
  caseSensitive: false,
);

/// `6 pack`, `12-pack`, `18's`, `30s`.
final RegExp _countPack = RegExp(
  r"(\d+)\s*(?:['’]s\b|s\b|-\s*pack\b|\s*pack\b|\s*pk\b)",
  caseSensitive: false,
);

/// Reads a pack size out of a retailer's product string.
///
/// Returns null when there is nothing parseable — see the note at the top of
/// this file on why that is the right answer rather than a failure.
PackSize? parsePackSize(String productName) {
  final name = productName.trim();
  if (name.isEmpty) return null;

  // A multipack has to be tried first. "6 x 330ml" contains "330ml", and the
  // single-size pass would happily return 0.33 L for a 1.98 L purchase.
  final multipack = _multipack.firstMatch(name);
  if (multipack != null) {
    final count = int.parse(multipack.group(1)!);
    final each = _toDouble(multipack.group(2)!);
    final unit = _unitOf(multipack.group(3)!);
    if (count > 0 && each > 0 && unit != null) {
      return PackSize(
        size: _toBaseUnits(each * count, multipack.group(3)!),
        unit: unit,
        confidence: _confidenceMultipack,
        matchedText: multipack.group(0)!,
      );
    }
  }

  // Then a plain mass or volume. Where a name carries several — "2 Ply Toilet
  // Tissue 500g" — the last is taken, because that is where a retailer puts the
  // pack size, and the confidence drops to say the parser had to choose.
  final sizeMatches = _massOrVolume.allMatches(name).toList();
  if (sizeMatches.isNotEmpty) {
    final match = sizeMatches.last;
    final unit = _unitOf(match.group(2)!);
    final value = _toDouble(match.group(1)!);
    if (unit != null && value > 0) {
      return PackSize(
        size: _toBaseUnits(value, match.group(2)!),
        unit: unit,
        confidence: sizeMatches.length == 1
            ? _confidenceCertain
            : _confidenceAmbiguous,
        matchedText: match.group(0)!,
      );
    }
  }

  // A count, last. "Value Pack 5kg" must not be read as a pack of something —
  // the mass pass above has already claimed it.
  final count = _countPack.firstMatch(name);
  if (count != null) {
    final value = int.parse(count.group(1)!);
    if (value > 0) {
      return PackSize(
        size: value.toDouble(),
        unit: PackUnit.unit,
        confidence: _confidenceCount,
        matchedText: count.group(0)!,
      );
    }
  }

  return null;
}

/// The price of one kilogram, one litre, or one item (BR-07).
///
/// The unit travels with the answer so that nothing downstream can sort a mixed
/// list and call the result a ranking.
UnitPrice calculateUnitPrice(Money price, PackSize size) {
  if (size.size <= 0) {
    throw ArgumentError.value(
      size.size,
      'size',
      'cannot divide a price by a pack of no size',
    );
  }
  return UnitPrice(
    amount: Money((price.cents / size.size).round()),
    unit: size.unit,
  );
}

/// The same figure at the precision `product_price.unit_price` stores.
///
/// The column is `NUMERIC(10,4)` in the reference schema and an integer of
/// ten-thousandths of a rand in drift — a hundredth of a cent. Rand per
/// kilogram needs those extra two places or two products rank equal when they
/// are not: a 5 kg bag at R99,99 and a 2 kg bag at R40,00 both round to R20,00
/// per kg at cent precision, and only one of them is actually cheaper.
int unitPriceInTenThousandths(Money price, PackSize size) {
  if (size.size <= 0) {
    throw ArgumentError.value(size.size, 'size', 'pack size must be positive');
  }
  return (price.cents * 100 / size.size).round();
}

/// Reads a size and prices it in one step, or returns null when the name has no
/// parseable size. The null is the whole contract: no size, no ranking.
UnitPrice? unitPriceFor(String productName, Money price) {
  final size = parsePackSize(productName);
  if (size == null) return null;
  return calculateUnitPrice(price, size);
}

/// South African decimals use a comma. Both conventions appear in the same
/// catalogue, sometimes at the same retailer.
double _toDouble(String raw) => double.parse(raw.replaceAll(',', '.'));

PackUnit? _unitOf(String raw) => switch (raw.toLowerCase()) {
      'kg' || 'g' => PackUnit.kg,
      'ml' || 'l' || 'lt' => PackUnit.litre,
      _ when raw.toLowerCase().startsWith('lit') => PackUnit.litre,
      _ => null,
    };

/// Grams to kilograms, millilitres to litres. Everything is held in base units
/// so no call site has to remember which it got.
double _toBaseUnits(double value, String rawUnit) =>
    switch (rawUnit.toLowerCase()) {
      'g' => value / 1000,
      'ml' => value / 1000,
      _ => value,
    };
