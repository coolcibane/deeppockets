/**
 * Finding a product a student half-remembers the name of.
 *
 * Three passes, merged: full-text for the exact case, fuzzy for typos and
 * half-words, and category for a query too broad to name a product. There are
 * no vector embeddings here — they were scoped out and the `embedding` column
 * was dropped in revision 2 of the schema. "Hybrid" means these three, not a
 * model.
 *
 * Everything in this file is pure. The database supplies candidates; the
 * scoring, the synonyms, the fuzzy matching and the filters are all testable
 * without one.
 */

import { Money } from '../money';
import { RetailerType } from '../models/enums';
import { GeoPoint, defaultOrigin, haversineKm } from './geo';
import { PackSize, UnitPrice } from './packSizeParser';

/**
 * Which pass found a product. Kept on the result so a low-confidence fuzzy hit
 * can be told apart from an exact one when ranking.
 */
export const MatchKind = {
  /** FTS5 on `search_text`. Exact, fast, and right most of the time. */
  fullText: 'fullText',
  /** Trigram similarity. Catches typos and partial words. */
  fuzzy: 'fuzzy',
  /** The query named a category rather than a product. */
  category: 'category',
} as const;
export type MatchKind = (typeof MatchKind)[keyof typeof MatchKind];

/** One product matched by one pass. */
export class SearchMatch {
  readonly productId: string;

  /**
   * 0 to 1. Comparable across passes: a weak full-text hit and a strong fuzzy
   * one should sort sensibly against each other.
   */
  readonly score: number;

  readonly kind: MatchKind;

  constructor(props: { productId: string; score: number; kind: MatchKind }) {
    this.productId = props.productId;
    this.score = props.score;
    this.kind = props.kind;
  }

  toString(): string {
    return `SearchMatch(${this.productId}, ${this.score.toFixed(2)}, ${this.kind})`;
  }
}

/**
 * South African terms a plain index will miss.
 *
 * A student types what they say. `mielie meal` is what is on the shelf at home
 * and `maize meal` is what is on the packet, and an index built from packets
 * will never match the first. Every entry here is a term where the everyday
 * word and the catalogue word genuinely differ — the map is not a general
 * thesaurus, because a wrong entry costs a wrong result.
 *
 * Deliberately not used for product identity: merging two products because
 * their names are synonyms would corrupt the catalogue, where a missed search
 * result only costs a scroll. See `productIdentity.ts`.
 */
export const searchSynonyms: Readonly<Record<string, readonly string[]>> = {
  mielie: ['maize', 'mealie'],
  mielies: ['maize', 'mealie'],
  mealie: ['maize', 'mielie'],
  maize: ['mielie', 'mealie'],
  pap: ['maize', 'meal', 'mielie'],
  samp: ['stampmielies', 'stamp'],
  stampmielies: ['samp'],
  amasi: ['maas', 'sour', 'cultured'],
  maas: ['amasi', 'cultured'],
  polony: ['viennas', 'russians', 'cold', 'meat'],
  boerewors: ['wors', 'sausage'],
  wors: ['boerewors', 'sausage'],
  vetkoek: ['fat', 'cake', 'amagwinya', 'flour'],
  amagwinya: ['vetkoek', 'flour'],
  rooibos: ['red', 'bush', 'tea'],
  bunny: ['chow', 'bread', 'curry'],
  chow: ['bunny', 'bread'],
  jik: ['bleach'],
  bleach: ['jik'],
  washing: ['laundry', 'powder'],
  paraffin: ['fuel'],
  braai: ['grill', 'barbecue'],
  juice: ['squash', 'cordial'],
  squash: ['juice', 'cordial'],
  nappies: ['diapers'],
  airtime: ['voucher', 'recharge'],
  data: ['bundle', 'gigabyte'],
};

/** Query words that carry no meaning for matching. */
const STOP_WORDS: ReadonlySet<string> = new Set([
  'a', 'an', 'and', 'the', 'of', 'for', 'with', 'in', 'on', 'to',
  'under', 'below', 'cheap', 'cheapest', 'best', 'buy', 'me', 'my',
]);

/** Splits a query into the terms worth matching on. */
export function tokenise(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token !== '' && !STOP_WORDS.has(token));
}

/**
 * The query plus everything it might also mean.
 *
 * `mielie meal` becomes `{mielie, meal, maize, mealie}`, so the FTS pass finds
 * the packet that says maize.
 */
export function expandQuery(query: string): Set<string> {
  const tokens = tokenise(query);
  const expanded = new Set<string>(tokens);
  for (const token of tokens) {
    const synonyms = searchSynonyms[token];
    if (synonyms !== undefined) {
      for (const synonym of synonyms) expanded.add(synonym);
    }
  }
  return expanded;
}

/**
 * The FTS5 MATCH expression for a query.
 *
 * Terms are OR-ed rather than AND-ed: a student typing three words should get
 * the products matching two of them rather than nothing. Ranking sorts out
 * which is best. Each term is prefix-matched, so `choc` finds `chocolate`.
 */
export function ftsMatchExpression(query: string): string {
  const terms = expandQuery(query);
  if (terms.size === 0) return '';
  // FTS5 treats several characters as operators; a bare term is quoted so a
  // query like `omo 2in1` cannot become a syntax error.
  return [...terms].map((t) => `"${t.replace(/"/g, '')}"*`).join(' OR ');
}

// ── Fuzzy matching ──────────────────────────────────────────────────────────

/**
 * The set of three-character sequences in a string.
 *
 * Trigrams are what make `omo` match `Omo 2in1 Auto Washing Powder` and
 * `wahsing` match `washing`: two strings that share most of their trigrams are
 * nearly the same string, whatever order the letters went wrong in.
 */
export function trigrams(input: string): Set<string> {
  const padded = `  ${input.toLowerCase().replace(/\s+/g, ' ')} `;
  const result = new Set<string>();
  for (let i = 0; i + 3 <= padded.length; i++) {
    result.add(padded.substring(i, i + 3));
  }
  return result;
}

/**
 * How alike two strings are, 0 to 1, by shared trigrams.
 *
 * This is the Jaccard index over trigram sets. Symmetric, cheap, and it
 * degrades gracefully: a query that is a fragment of a long product name
 * scores low but non-zero, which is what a fallback pass wants.
 */
export function trigramSimilarity(a: string, b: string): number {
  if (a === '' || b === '') return 0;
  const left = trigrams(a);
  const right = trigrams(b);
  if (left.size === 0 || right.size === 0) return 0;
  let shared = 0;
  for (const gram of left) if (right.has(gram)) shared++;
  return shared / (left.size + right.size - shared);
}

/**
 * How well a query term matches somewhere inside a product's text.
 *
 * Takes the best score over the product's own words rather than over the whole
 * string, so a short query is not punished for the product name being long.
 */
export function bestTermSimilarity(term: string, searchText: string): number {
  let best = 0;
  for (const word of searchText.toLowerCase().split(/\s+/)) {
    if (word === '') continue;
    if (word.startsWith(term) || term.startsWith(word)) {
      // A prefix match is a strong signal that trigrams alone understate on
      // short words: "omo" and "omo" share few trigrams with a long name.
      best = best < 0.9 ? 0.9 : best;
      continue;
    }
    const similarity = trigramSimilarity(term, word);
    if (similarity > best) best = similarity;
  }
  return best;
}

/**
 * Edit distance, for the cases trigrams handle badly.
 *
 * Trigrams are weak on very short strings — `rice` and `rise` share little.
 * Levenshtein is the check that catches those, and it is only ever run on
 * single words, where its cost does not matter.
 */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a === '') return b.length;
  if (b === '') return a.length;

  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  let current = new Array<number>(b.length + 1).fill(0);

  for (let i = 0; i < a.length; i++) {
    current[0] = i + 1;
    for (let j = 0; j < b.length; j++) {
      const cost = a.charCodeAt(i) === b.charCodeAt(j) ? 0 : 1;
      current[j + 1] = Math.min(
        current[j] + 1,
        previous[j + 1] + 1,
        previous[j] + cost
      );
    }
    const swap = previous;
    previous = current;
    current = swap;
  }
  return previous[b.length];
}

/**
 * A word is a plausible typo of another when it is close enough for its length.
 *
 * One edit for a short word, two for a longer one. Any looser and `rice`
 * matches `race`, `rise` and `ride` and the results stop meaning anything.
 */
export function isProbableTypo(typed: string, actual: string): boolean {
  if (typed === actual) return true;
  const allowed = actual.length <= 4 ? 1 : 2;
  return levenshtein(typed, actual) <= allowed;
}

/**
 * Scores one product's text against a query, for the fuzzy pass.
 *
 * Returns null when nothing in the product is close enough to be worth
 * showing. A fuzzy pass that returns everything is not a fallback, it is noise.
 */
export function fuzzyScore(query: string, searchText: string): number | null {
  return fuzzyScorer(query)(searchText);
}

/**
 * `fuzzyScore` for one query over many products: the same numbers, worked
 * out once per word instead of once per product (NFR7).
 *
 * The query's terms and their trigrams are computed once. Each distinct word's
 * similarity to each term is remembered, because a catalogue says "maize",
 * "meal" and its brand names thousands of times — at 100 000 products the
 * per-product version spent almost all its time re-deriving the same
 * trigrams. Nothing about the scoring changes: a prefix is 0.9, anything else
 * is the trigram Jaccard index, the best word per term counts, and the terms
 * combine as below. `fuzzyScore` is this, for one product.
 */
export function fuzzyScorer(query: string): (searchText: string) => number | null {
  const terms = [...expandQuery(query)];
  if (terms.length === 0) return () => null;
  const termGrams = terms.map((term) => trigrams(term));
  const byWord = new Map<string, number[]>();

  const scoresFor = (word: string): number[] => {
    const known = byWord.get(word);
    if (known !== undefined) return known;
    const wordGrams = trigrams(word);
    const scores = terms.map((term, i) => {
      // As `bestTermSimilarity`: a prefix either way is a strong signal that
      // trigrams alone understate on short words.
      if (word.startsWith(term) || term.startsWith(word)) return 0.9;
      const left = termGrams[i];
      if (left.size === 0 || wordGrams.size === 0) return 0;
      let shared = 0;
      for (const gram of left) if (wordGrams.has(gram)) shared++;
      return shared / (left.size + wordGrams.size - shared);
    });
    byWord.set(word, scores);
    return scores;
  };

  return (searchText) => {
    const best = new Array<number>(terms.length).fill(0);
    for (const word of searchText.toLowerCase().split(/\s+/)) {
      if (word === '') continue;
      const scores = scoresFor(word);
      for (let i = 0; i < terms.length; i++) if (scores[i] > best[i]) best[i] = scores[i];
    }

    let total = 0;
    let matched = 0;
    for (const similarity of best) {
      if (similarity >= FUZZY_TERM_FLOOR) {
        total += similarity;
        matched++;
      }
    }
    if (matched === 0) return null;

    // Average over matched terms, then scaled by how much of the query was
    // matched at all — a query where one word in four landed is a weaker hit
    // than one where all four did.
    const average = total / matched;
    const coverage = matched / terms.length;
    return average * (0.5 + 0.5 * coverage);
  };
}

/** Below this a term has not really matched. */
const FUZZY_TERM_FLOOR = 0.34;

/** A fuzzy hit below this is not worth showing at all. */
export const fuzzyResultFloor = 0.3;

// ── Merging ─────────────────────────────────────────────────────────────────

/**
 * Full-text hits are trusted above fuzzy ones, and a category hit is the
 * weakest of the three — it says the student is in the right aisle, not that
 * this is the right product.
 */
export const matchKindWeight: Readonly<Record<MatchKind, number>> = {
  [MatchKind.fullText]: 1.0,
  [MatchKind.fuzzy]: 0.75,
  [MatchKind.category]: 0.55,
};

/**
 * Combines the passes, keeping the best score per product.
 *
 * A product found by two passes is not scored twice: the strongest evidence
 * wins. Adding them would let a mediocre match in three passes outrank an
 * exact one.
 */
export function mergeMatches(matches: Iterable<SearchMatch>): SearchMatch[] {
  const best = new Map<string, SearchMatch>();
  for (const match of matches) {
    const weighted = new SearchMatch({
      productId: match.productId,
      score: match.score * (matchKindWeight[match.kind] ?? 1),
      kind: match.kind,
    });
    const existing = best.get(match.productId);
    if (existing === undefined || weighted.score > existing.score) {
      best.set(match.productId, weighted);
    }
  }
  return [...best.values()].sort((a, b) => b.score - a.score);
}

// ── Offers and filters ──────────────────────────────────────────────────────

/** One retailer's offer of one product: the row a result card is built from. */
export class ProductOffer {
  readonly productId: string;
  readonly priceId: string;
  readonly name: string;
  readonly brand: string | null;
  readonly category: string | null;

  /** Null when the name had no parseable size, which also means no unit price. */
  readonly packSize: PackSize | null;

  readonly price: Money;
  readonly unitPrice: UnitPrice | null;

  readonly retailerId: string;
  readonly retailerName: string;
  readonly retailerType: RetailerType;
  readonly location: GeoPoint;

  readonly inStock: boolean;

  /** FR-09. Ranked down, never up. */
  readonly isSponsored: boolean;

  readonly scrapedAt: Date;

  constructor(props: {
    productId: string;
    priceId: string;
    name: string;
    brand?: string | null;
    category?: string | null;
    packSize?: PackSize | null;
    price: Money;
    unitPrice?: UnitPrice | null;
    retailerId: string;
    retailerName: string;
    retailerType: RetailerType;
    location: GeoPoint;
    inStock: boolean;
    isSponsored: boolean;
    scrapedAt: Date;
  }) {
    this.productId = props.productId;
    this.priceId = props.priceId;
    this.name = props.name;
    this.brand = props.brand ?? null;
    this.category = props.category ?? null;
    this.packSize = props.packSize ?? null;
    this.price = props.price;
    this.unitPrice = props.unitPrice ?? null;
    this.retailerId = props.retailerId;
    this.retailerName = props.retailerName;
    this.retailerType = props.retailerType;
    this.location = props.location;
    this.inStock = props.inStock;
    this.isSponsored = props.isSponsored;
    this.scrapedAt = props.scrapedAt;
  }

  /** True when this offer can be ranked on price per unit. */
  get hasComparableUnitPrice(): boolean {
    return this.unitPrice !== null && (this.packSize?.isRankable ?? false);
  }

  distanceKmFrom(origin: GeoPoint): number {
    return haversineKm(origin, this.location);
  }
}

/** FR-16's default. */
export const defaultRadiusKm = 25;

/** The filters a student can apply. All optional, all composable. */
export class SearchFilters {
  /** The headline filter: the student types what they have to spend. */
  readonly budgetCap: Money | null;

  /** FR-16. Defaults to 25 km, which covers Durban from campus. */
  readonly radiusKm: number;

  readonly origin: GeoPoint;
  readonly retailerIds: ReadonlySet<string>;
  readonly categories: ReadonlySet<string>;
  readonly inStockOnly: boolean;

  /** In base units — kilograms or litres — matching `PackSize`. */
  readonly minPackSize: number | null;
  readonly maxPackSize: number | null;

  constructor(
    props: {
      budgetCap?: Money | null;
      radiusKm?: number;
      origin?: GeoPoint;
      retailerIds?: ReadonlySet<string>;
      categories?: ReadonlySet<string>;
      inStockOnly?: boolean;
      minPackSize?: number | null;
      maxPackSize?: number | null;
    } = {}
  ) {
    this.budgetCap = props.budgetCap ?? null;
    this.radiusKm = props.radiusKm ?? defaultRadiusKm;
    this.origin = props.origin ?? defaultOrigin;
    this.retailerIds = props.retailerIds ?? new Set();
    this.categories = props.categories ?? new Set();
    this.inStockOnly = props.inStockOnly ?? true;
    this.minPackSize = props.minPackSize ?? null;
    this.maxPackSize = props.maxPackSize ?? null;
  }

  /** FR-16's default, kept on the class as the Dart original had it. */
  static readonly defaultRadiusKm = defaultRadiusKm;

  get isUnfiltered(): boolean {
    return (
      this.budgetCap === null &&
      this.retailerIds.size === 0 &&
      this.categories.size === 0 &&
      this.minPackSize === null &&
      this.maxPackSize === null &&
      this.radiusKm >= defaultRadiusKm
    );
  }

  copyWith(changes: {
    budgetCap?: Money | null;
    /** `budgetCap` cannot carry "remove me" as a value, so clearing is its own
     * flag — the same shape the Dart original used. */
    clearBudget?: boolean;
    radiusKm?: number;
    origin?: GeoPoint;
    retailerIds?: ReadonlySet<string>;
    categories?: ReadonlySet<string>;
    inStockOnly?: boolean;
    minPackSize?: number | null;
    maxPackSize?: number | null;
  }): SearchFilters {
    return new SearchFilters({
      budgetCap: changes.clearBudget === true
        ? null
        : (changes.budgetCap ?? this.budgetCap),
      radiusKm: changes.radiusKm ?? this.radiusKm,
      origin: changes.origin ?? this.origin,
      retailerIds: changes.retailerIds ?? this.retailerIds,
      categories: changes.categories ?? this.categories,
      inStockOnly: changes.inStockOnly ?? this.inStockOnly,
      minPackSize: changes.minPackSize ?? this.minPackSize,
      maxPackSize: changes.maxPackSize ?? this.maxPackSize,
    });
  }
}

/**
 * Which filter removed an offer. Named, so an empty result can say what to
 * loosen rather than leaving the student to guess.
 */
export const SearchFilter = {
  budget: 'budget',
  distance: 'distance',
  retailer: 'retailer',
  category: 'category',
  stock: 'stock',
  packSize: 'packSize',
} as const;
export type SearchFilter = (typeof SearchFilter)[keyof typeof SearchFilter];

/** How a filter reads in the empty state. Dart carried this on the enum. */
export const searchFilterLabel: Readonly<Record<SearchFilter, string>> = {
  [SearchFilter.budget]: 'budget cap',
  [SearchFilter.distance]: 'distance',
  [SearchFilter.retailer]: 'retailer',
  [SearchFilter.category]: 'category',
  [SearchFilter.stock]: 'in stock only',
  [SearchFilter.packSize]: 'pack size',
};

/** What survived the filters, and what did not. */
export class FilterOutcome {
  readonly kept: readonly ProductOffer[];

  /**
   * How many offers each filter removed. An offer is counted against the first
   * filter that rejected it, so the totals add up rather than double-counting.
   */
  readonly excludedBy: ReadonlyMap<SearchFilter, number>;

  constructor(props: {
    kept: readonly ProductOffer[];
    excludedBy: ReadonlyMap<SearchFilter, number>;
  }) {
    this.kept = props.kept;
    this.excludedBy = props.excludedBy;
  }

  get isEmpty(): boolean {
    return this.kept.length === 0;
  }

  /**
   * The filter that did most of the damage.
   *
   * This is what an empty state names: "Nothing under R120 within 2 km" is
   * actionable, "no results" is not.
   */
  get primaryBlocker(): SearchFilter | null {
    if (this.excludedBy.size === 0) return null;
    const sorted = [...this.excludedBy.entries()].sort((a, b) => b[1] - a[1]);
    return sorted[0][0];
  }
}

/** Applies the filters, recording which one rejected each offer. */
export function applyFilters(
  offers: Iterable<ProductOffer>,
  filters: SearchFilters
): FilterOutcome {
  const kept: ProductOffer[] = [];
  const excluded = new Map<SearchFilter, number>();

  const reject = (filter: SearchFilter): void => {
    excluded.set(filter, (excluded.get(filter) ?? 0) + 1);
  };

  for (const offer of offers) {
    // Order matters only for attribution. Stock first, because an out-of-stock
    // offer is not a real option however well it fits everything else.
    if (filters.inStockOnly && !offer.inStock) {
      reject(SearchFilter.stock);
      continue;
    }
    if (filters.retailerIds.size > 0 && !filters.retailerIds.has(offer.retailerId)) {
      reject(SearchFilter.retailer);
      continue;
    }
    if (
      filters.categories.size > 0 &&
      (offer.category === null || !filters.categories.has(offer.category))
    ) {
      reject(SearchFilter.category);
      continue;
    }
    if (offer.distanceKmFrom(filters.origin) > filters.radiusKm) {
      reject(SearchFilter.distance);
      continue;
    }
    const cap = filters.budgetCap;
    if (cap !== null && offer.price.gt(cap)) {
      reject(SearchFilter.budget);
      continue;
    }
    const size = offer.packSize?.size ?? null;
    if (filters.minPackSize !== null || filters.maxPackSize !== null) {
      // A product with no parseable size cannot satisfy a size filter, and
      // guessing one would be worse than leaving it out.
      if (
        size === null ||
        (filters.minPackSize !== null && size < filters.minPackSize) ||
        (filters.maxPackSize !== null && size > filters.maxPackSize)
      ) {
        reject(SearchFilter.packSize);
        continue;
      }
    }
    kept.push(offer);
  }

  return new FilterOutcome({ kept, excludedBy: excluded });
}
