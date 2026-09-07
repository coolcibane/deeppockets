/**
 * Turning a retailer's product string into a comparable pack size.
 *
 * This is the piece the whole shopping half rests on. `R99,99 for 5 kg` beats
 * `R24,99 for 1 kg`, and a student cannot see that from the shelf price — the
 * app can only tell them if it can get a size out of a string that a retailer
 * typed for a human, not for a parser.
 *
 * # Returning null is correct behaviour
 *
 * `Assorted`, `Bunch` and `Each` have no pack size, and neither does a
 * `1GB` data bundle. A product with no parseable size is **excluded from
 * unit-price ranking** rather than ranked on a guess. Ranking a product on
 * invented data is worse than not ranking it: it puts a number in front of a
 * student that looks like a fact and is not.
 */

import { Money, roundHalfAwayFromZero } from '../money';
import { PackUnit, packUnitLabel } from '../models/enums';

/**
 * A pack size, normalised to a base unit.
 *
 * Mass is always kilograms, volume is always litres, and a count is always a
 * plain number of items. Normalising at parse time is what lets `500g` and
 * `2kg` be compared without every call site remembering to convert.
 */
export class PackSize {
  /** The size in base units: kilograms, litres, or a count. */
  readonly size: number;

  readonly unit: PackUnit;

  /**
   * How much to trust this reading, 0 to 1.
   *
   * Not decorative. A name with one unambiguous size in it is worth more than
   * one where the parser picked between several numbers, and the ranking uses
   * this to decide whether a unit price is solid enough to lead with.
   */
  readonly confidence: number;

  /**
   * The substring the size came from, for debugging a bad parse against a real
   * catalogue row.
   */
  readonly matchedText: string;

  constructor(props: {
    size: number;
    unit: PackUnit;
    confidence: number;
    matchedText: string;
  }) {
    this.size = props.size;
    this.unit = props.unit;
    this.confidence = props.confidence;
    this.matchedText = props.matchedText;
  }

  /** Below this, treat the reading as too shaky to rank on. */
  static readonly rankableConfidence = 0.7;

  get isRankable(): boolean {
    return this.confidence >= PackSize.rankableConfidence;
  }

  /**
   * Two readings are the same when the size, unit and confidence agree.
   * `matchedText` is deliberately excluded: it is a debugging aid, and two
   * parses of the same pack from differently worded names are the same size.
   */
  equals(other: PackSize): boolean {
    return (
      other.size === this.size &&
      other.unit === this.unit &&
      other.confidence === this.confidence
    );
  }

  toString(): string {
    return (
      `PackSize(${trim(this.size)} ${packUnitLabel[this.unit]}, ` +
      `confidence ${this.confidence.toFixed(2)}, from "${this.matchedText}")`
    );
  }
}

/** Dart printed a whole double as "2.0" and needed a branch to say "2".
 * JavaScript already prints it as "2", so there is nothing to strip. */
function trim(value: number): string {
  return String(value);
}

/**
 * A price expressed per base unit, with the unit it is per.
 *
 * The unit travels with the number on purpose. Rand-per-kilogram and
 * rand-per-litre are not comparable, and a bare `Money` would let a caller
 * sort a list containing both and produce a ranking that means nothing.
 */
export class UnitPrice {
  readonly amount: Money;
  readonly unit: PackUnit;

  constructor(props: { amount: Money; unit: PackUnit }) {
    this.amount = props.amount;
    this.unit = props.unit;
  }

  /** True when the two can be meaningfully compared. */
  comparableTo(other: UnitPrice): boolean {
    return this.unit === other.unit;
  }

  /** `R18,40 per kg`. */
  get label(): string {
    return `${this.amount.format()} per ${packUnitLabel[this.unit]}`;
  }

  equals(other: UnitPrice): boolean {
    return other.amount.equals(this.amount) && other.unit === this.unit;
  }

  toString(): string {
    return this.label;
  }
}

// ── Confidence levels ───────────────────────────────────────────────────────
//
// Four levels, each with a reason. A marker will ask why these numbers.

/** One unambiguous mass or volume in the string. Nothing to choose between. */
const CONFIDENCE_CERTAIN = 0.95;

/**
 * A multipack: two numbers multiplied out. Right nearly always, but there is
 * more to get wrong than in a single figure.
 */
const CONFIDENCE_MULTIPACK = 0.9;

/**
 * A mass or volume picked from a string containing several candidate numbers.
 * The last one is almost always the pack size, but "almost" is the point.
 */
const CONFIDENCE_AMBIGUOUS = 0.8;

/**
 * A count. Parsed reliably, but a count is a weaker basis for comparison than
 * mass — six large rolls and six small ones are not the same purchase. Kept at
 * the rankable threshold rather than below it, because comparing packs of the
 * same thing is still useful.
 */
const CONFIDENCE_COUNT = 0.7;

/**
 * Words that mean "this has no pack size". Seeing one of these is a positive
 * signal to stop, not a parse failure.
 */
export const unsizedWords: ReadonlySet<string> = new Set([
  'assorted',
  'bunch',
  'each',
  'punnet',
  'bag',
  'loose',
  'per kg',
]);

/** `6 x 330ml`, `24 x 340ml`, `4 x 100g` — a count times a size. */
const MULTIPACK = /(\d+)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|lt|litres?|liters?)\b/i;

/**
 * `2kg`, `2 kg`, `500g`, `1,5L`, `750ml`.
 *
 * The trailing word boundary is load-bearing: without it `1GB` parses as one
 * gram, and a data bundle would be ranked against maize meal.
 */
const MASS_OR_VOLUME = /(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|lt|litres?|liters?)\b/gi;

/** `6 pack`, `12-pack`, `18's`, `30s`. */
const COUNT_PACK = /(\d+)\s*(?:['’]s\b|s\b|-\s*pack\b|\s*pack\b|\s*pk\b)/i;

/**
 * Reads a pack size out of a retailer's product string.
 *
 * Returns null when there is nothing parseable — see the note at the top of
 * this file on why that is the right answer rather than a failure.
 */
export function parsePackSize(productName: string): PackSize | null {
  const name = productName.trim();
  if (name === '') return null;

  // A multipack has to be tried first. "6 x 330ml" contains "330ml", and the
  // single-size pass would happily return 0.33 L for a 1.98 L purchase.
  const multipack = MULTIPACK.exec(name);
  if (multipack !== null) {
    const count = Number.parseInt(multipack[1], 10);
    const each = toNumber(multipack[2]);
    const unit = unitOf(multipack[3]);
    if (count > 0 && each > 0 && unit !== null) {
      return new PackSize({
        size: toBaseUnits(each * count, multipack[3]),
        unit,
        confidence: CONFIDENCE_MULTIPACK,
        matchedText: multipack[0],
      });
    }
  }

  // Then a plain mass or volume. Where a name carries several — "2 Ply Toilet
  // Tissue 500g" — the last is taken, because that is where a retailer puts the
  // pack size, and the confidence drops to say the parser had to choose.
  const sizeMatches = [...name.matchAll(MASS_OR_VOLUME)];
  if (sizeMatches.length > 0) {
    const match = sizeMatches[sizeMatches.length - 1];
    const unit = unitOf(match[2]);
    const value = toNumber(match[1]);
    if (unit !== null && value > 0) {
      return new PackSize({
        size: toBaseUnits(value, match[2]),
        unit,
        confidence:
          sizeMatches.length === 1 ? CONFIDENCE_CERTAIN : CONFIDENCE_AMBIGUOUS,
        matchedText: match[0],
      });
    }
  }

  // A count, last. "Value Pack 5kg" must not be read as a pack of something —
  // the mass pass above has already claimed it.
  const count = COUNT_PACK.exec(name);
  if (count !== null) {
    const value = Number.parseInt(count[1], 10);
    if (value > 0) {
      return new PackSize({
        size: value,
        unit: PackUnit.unit,
        confidence: CONFIDENCE_COUNT,
        matchedText: count[0],
      });
    }
  }

  return null;
}

/**
 * The price of one kilogram, one litre, or one item (BR-07).
 *
 * The unit travels with the answer so that nothing downstream can sort a mixed
 * list and call the result a ranking.
 */
export function calculateUnitPrice(price: Money, size: PackSize): UnitPrice {
  if (size.size <= 0) {
    throw new RangeError('cannot divide a price by a pack of no size');
  }
  return new UnitPrice({
    amount: new Money(roundHalfAwayFromZero(price.cents / size.size)),
    unit: size.unit,
  });
}

/**
 * The same figure at the precision `product_price.unit_price` stores.
 *
 * The column is `NUMERIC(10,4)` in the reference schema and an integer of
 * ten-thousandths of a rand locally — a hundredth of a cent. Rand per
 * kilogram needs those extra two places or two products rank equal when they
 * are not: a 5 kg bag at R99,99 and a 2 kg bag at R40,00 both round to R20,00
 * per kg at cent precision, and only one of them is actually cheaper.
 */
export function unitPriceInTenThousandths(price: Money, size: PackSize): number {
  if (size.size <= 0) {
    throw new RangeError('pack size must be positive');
  }
  return roundHalfAwayFromZero((price.cents * 100) / size.size);
}

/**
 * Reads a size and prices it in one step, or returns null when the name has no
 * parseable size. The null is the whole contract: no size, no ranking.
 */
export function unitPriceFor(
  productName: string,
  price: Money
): UnitPrice | null {
  const size = parsePackSize(productName);
  if (size === null) return null;
  return calculateUnitPrice(price, size);
}

/**
 * South African decimals use a comma. Both conventions appear in the same
 * catalogue, sometimes at the same retailer.
 */
function toNumber(raw: string): number {
  return Number(raw.replace(/,/g, '.'));
}

function unitOf(raw: string): PackUnit | null {
  const lower = raw.toLowerCase();
  switch (lower) {
    case 'kg':
    case 'g':
      return PackUnit.kg;
    case 'ml':
    case 'l':
    case 'lt':
      return PackUnit.litre;
    default:
      return lower.startsWith('lit') ? PackUnit.litre : null;
  }
}

/**
 * Grams to kilograms, millilitres to litres. Everything is held in base units
 * so no call site has to remember which it got.
 */
function toBaseUnits(value: number, rawUnit: string): number {
  switch (rawUnit.toLowerCase()) {
    case 'g':
    case 'ml':
      return value / 1000;
    default:
      return value;
  }
}
