/**
 * Reading the retail catalogue back out as offers the rules can rank.
 *
 * Shop's half of what `pockets.ts` is to Home: every row that leaves here has
 * already become a `ProductOffer`, so the screen never sees a cents integer, a
 * latitude or a pack unit — and never decides what matches, either. The
 * scoring is `productSearch.ts`'s, the ranking is `recommendation.ts`'s, and
 * this file's whole job is to hand those two the right rows.
 *
 * Reads only. The catalogue is reference data that arrives in a migration
 * (see `schema.ts`), so there is nothing here that writes and nothing that
 * syncs.
 *
 * # Three passes, because one is not enough
 *
 * `productSearch.ts` describes the search as full-text, fuzzy and category,
 * merged — and gives each a weight. This runs exactly those three:
 *
 * - **Full text** is a `LIKE` over `search_text`, one clause per term, done in
 *   SQLite. It is the pass that must stay cheap as the catalogue grows, so it
 *   is the only one that touches the index and the only one that runs first.
 * - **Fuzzy** is `fuzzyScore` over the rows full text did not already find. It
 *   is what catches `wahsing powder` and `rice` against `rise`, and it costs a
 *   scan — so it runs only when full text came back thin, which is exactly
 *   when a student has mistyped something.
 * - **Category** is the aisles the *enrichment* named — `search-enrich`
 *   answers with `categories` beside its terms. The weakest of the three,
 *   because it says the student is in the right part of the shop and nothing
 *   more, and it runs only when the first two came back thin: it is for the
 *   query too vague to name a product, which is what `MatchKind.category`
 *   means. A term that happens to *be* an aisle needs none of this — the
 *   category is already inside `search_text`, so full text finds it.
 *
 * `mergeMatches` combines them and keeps the best evidence per product, so a
 * product found twice is not scored twice.
 *
 * # What a catalogue without stock can honestly say
 *
 * `ProductOffer` carries `inStock` and `isSponsored`. `is_sponsored` is a
 * column (FR9, added 2026-09-28; three demo offers set) and is read here.
 * There is no stock column in `schema_v4.sql`, so every offer is in stock.
 * That is not a stub standing in for data that exists elsewhere — the data
 * does not exist, which is also why Shop has no in-stock filter.
 */

import { inArray, sql } from 'drizzle-orm';

import { Money } from '../domain/money';
import { packUnitFromWire, retailerTypeFromWire } from '../domain/models/enums';
import { GeoPoint } from '../domain/rules/geo';
import { PackSize, calculateUnitPrice } from '../domain/rules/packSizeParser';
import {
  MatchKind,
  ProductOffer,
  SearchMatch,
  fuzzyResultFloor,
  fuzzyScorer,
  mergeMatches,
} from '../domain/rules/productSearch';
import { fromEpochMs } from './conversions';
import { product, productPrice, retailer } from './schema';
import type { Readable } from './types';

/**
 * A catalogue-declared pack size is not a parse.
 *
 * `parsePackSize` reads a size out of a product name and scores how sure it is
 * of what it found. These sizes did not come from a name — they are a column,
 * filled in when the catalogue was built, and `product_pack_size_complete`
 * guarantees the unit came with them. So the confidence is 1: not the
 * parser's top score, but the absence of a guess.
 */
const DECLARED_SIZE_CONFIDENCE = 1;

/**
 * How few full-text hits count as thin enough to be worth a fuzzy scan.
 *
 * A student who typed a word that exists gets their results from the index. A
 * student who mistyped gets almost nothing from it, and that near-nothing is
 * the signal to spend a scan. Set at the point where a result list is too
 * short to be useful on its own.
 */
const FUZZY_SCAN_THRESHOLD = 3;

/** One product row, before it has been paired with a price. */
interface CatalogueProduct {
  productId: string;
  name: string;
  brand: string | null;
  category: string;
  packSize: number | null;
  packUnit: string | null;
  searchText: string;
}

const productColumns = {
  productId: product.productId,
  name: product.name,
  brand: product.brand,
  category: product.category,
  packSize: product.packSize,
  packUnit: product.packUnit,
  searchText: product.searchText,
};

/** Every category the catalogue actually holds, in alphabetical order. */
/** Every shop in the catalogue, by name — FR16's shop filter. */
export function catalogueRetailers(tx: Readable): { retailerId: string; name: string }[] {
  return tx
    .select({ retailerId: retailer.retailerId, name: retailer.name })
    .from(retailer)
    .orderBy(retailer.name)
    .all();
}

export function catalogueCategories(tx: Readable): string[] {
  return tx
    .selectDistinct({ category: product.category })
    .from(product)
    .orderBy(product.category)
    .all()
    .map((row) => row.category);
}

/** How many products the catalogue holds. Its cold-start check (§7.10). */
export function catalogueSize(tx: Readable): number {
  const row = tx.select({ count: sql<number>`count(*)` }).from(product).get();
  return row?.count ?? 0;
}

/**
 * The products whose text contains any of these terms.
 *
 * One `LIKE` per term, OR-ed, mirroring `ftsMatchExpression`'s decision to OR
 * rather than AND: a student typing three words should get what matches two of
 * them and let the ranking sort it out, rather than getting nothing.
 */
function productsMatchingText(tx: Readable, terms: readonly string[]): CatalogueProduct[] {
  if (terms.length === 0) return [];
  const clauses = terms.map(
    (term) => sql`${product.searchText} LIKE ${'%' + escapeLike(term) + '%'} ESCAPE '\\'`
  );
  return tx
    .select(productColumns)
    .from(product)
    .where(sql.join(clauses, sql` OR `))
    .all();
}

/** `%` and `_` are wildcards, and a product name may contain either. */
function escapeLike(term: string): string {
  return term.toLowerCase().replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** Whole rows for these ids, in chunks the SQL variable limit allows. */
function productsById(tx: Readable, ids: readonly string[]): CatalogueProduct[] {
  const rows: CatalogueProduct[] = [];
  for (let i = 0; i < ids.length; i += 500) {
    rows.push(
      ...tx.select(productColumns).from(product).where(inArray(product.productId, ids.slice(i, i + 500))).all()
    );
  }
  return rows;
}

/**
 * What a query matched, and how well.
 *
 * `matches` is what the passes produced; `textScores` is the same thing keyed
 * by product for `rankOffers`, which multiplies its ranking by relevance so
 * that a cheap product nobody asked for cannot reach the top.
 */
export interface CatalogueSearch {
  readonly offers: readonly ProductOffer[];
  readonly matches: readonly SearchMatch[];
  readonly textScores: Readonly<Record<string, number>>;
}

export const emptySearch: CatalogueSearch = { offers: [], matches: [], textScores: {} };

/**
 * Searches the catalogue for `terms` and returns every current offer of every
 * product that matched.
 *
 * `terms` are whatever the caller decided to search on — the Edge Function's
 * enrichment when it answered, the local synonym expansion when it did not.
 * This file does not know or care which, and that is the point: the degraded
 * path is not a different search, it is the same search with fewer words.
 */
export function searchCatalogue(
  tx: Readable,
  terms: readonly string[],
  /**
   * Aisles the enrichment named. Empty on the local path, which is one of the
   * two things that makes a degraded search narrower than an enriched one —
   * the other being that it has fewer terms.
   */
  categories: readonly string[] = []
): CatalogueSearch {
  const cleaned = [...new Set(terms.map((t) => t.trim().toLowerCase()).filter((t) => t !== ''))];
  if (cleaned.length === 0) return emptySearch;

  const found = new Map<string, CatalogueProduct>();
  const matches: SearchMatch[] = [];

  // Pass 1 — full text.
  const textHits = productsMatchingText(tx, cleaned);
  for (const row of textHits) {
    found.set(row.productId, row);
    matches.push(
      new SearchMatch({
        productId: row.productId,
        score: coverage(cleaned, row.searchText),
        kind: MatchKind.fullText,
      })
    );
  }

  // Pass 2 — fuzzy, only when the index came back thin. The scan reads
  // only ids and search text, scores each distinct word once (`fuzzyScorer`),
  // and loads whole rows for the hits alone: at 100 000 products the full-row,
  // per-product version took about a second on a desk (NFR7).
  if (textHits.length < FUZZY_SCAN_THRESHOLD) {
    const score = fuzzyScorer(cleaned.join(' '));
    const hits: string[] = [];
    for (const row of tx
      .select({ productId: product.productId, searchText: product.searchText })
      .from(product)
      .all()) {
      if (found.has(row.productId)) continue;
      const similarity = score(row.searchText);
      if (similarity === null || similarity < fuzzyResultFloor) continue;
      hits.push(row.productId);
      matches.push(
        new SearchMatch({ productId: row.productId, score: similarity, kind: MatchKind.fuzzy })
      );
    }
    for (const row of productsById(tx, hits)) found.set(row.productId, row);
  }

  // Pass 3 — the aisles the enrichment named, when the words alone found
  // little. Gated on the same threshold as the fuzzy pass, and for the same
  // reason: a precise query does not want a whole aisle poured into it, and a
  // vague one has nothing else to offer.
  if (found.size < FUZZY_SCAN_THRESHOLD && categories.length > 0) {
    const aisles = [...new Set(categories.map((name) => name.trim().toLowerCase()))];
    // Filtered in SQL rather than by reading the whole catalogue into memory.
    for (const row of tx
      .select(productColumns)
      .from(product)
      .where(inArray(sql`lower(${product.category})`, aisles))
      .all()) {
      if (found.has(row.productId)) continue;
      found.set(row.productId, row);
      matches.push(
        new SearchMatch({ productId: row.productId, score: 1, kind: MatchKind.category })
      );
    }
  }

  if (found.size === 0) return emptySearch;

  const merged = mergeMatches(matches);
  const textScores: Record<string, number> = {};
  for (const match of merged) textScores[match.productId] = match.score;

  return {
    offers: offersForProducts(tx, [...found.values()]),
    matches: merged,
    textScores,
  };
}

/**
 * How much of the query this product's text accounts for.
 *
 * The full-text pass has already established that *something* matched; this
 * separates a row that matched one term out of four from one that matched all
 * four, which is the difference between `Maize Meal 10kg` and `Instant Coffee`
 * for a query about maize.
 */
function coverage(terms: readonly string[], searchText: string): number {
  const text = searchText.toLowerCase();
  const hits = terms.filter((term) => text.includes(term)).length;
  return hits === 0 ? 0 : hits / terms.length;
}

/** Every current offer of these products, as `ProductOffer`s. */
function offersForProducts(
  tx: Readable,
  products: readonly CatalogueProduct[]
): ProductOffer[] {
  if (products.length === 0) return [];
  const byId = new Map(products.map((row) => [row.productId, row]));

  const rows = tx
    .select({
      priceId: productPrice.priceId,
      productId: productPrice.productId,
      priceCents: productPrice.priceCents,
      observedAt: productPrice.observedAt,
      isSponsored: productPrice.isSponsored,
      retailerId: retailer.retailerId,
      retailerName: retailer.name,
      retailerType: retailer.retailerType,
      latitude: retailer.latitude,
      longitude: retailer.longitude,
    })
    .from(productPrice)
    .innerJoin(retailer, sql`${productPrice.retailerId} = ${retailer.retailerId}`)
    .where(
      sql`${productPrice.isCurrent} AND ${inArray(productPrice.productId, [...byId.keys()])}`
    )
    .all();

  const offers: ProductOffer[] = [];
  for (const row of rows) {
    const item = byId.get(row.productId);
    if (item === undefined) continue;

    const price = new Money(row.priceCents);
    const packSize =
      item.packSize !== null && item.packUnit !== null
        ? new PackSize({
            size: item.packSize,
            unit: packUnitFromWire(item.packUnit),
            confidence: DECLARED_SIZE_CONFIDENCE,
            matchedText: `${item.packSize} ${item.packUnit}`,
          })
        : null;

    offers.push(
      new ProductOffer({
        productId: item.productId,
        priceId: row.priceId,
        name: item.name,
        brand: item.brand,
        category: item.category,
        packSize,
        price,
        unitPrice: packSize === null ? null : calculateUnitPrice(price, packSize),
        retailerId: row.retailerId,
        retailerName: row.retailerName,
        retailerType: retailerTypeFromWire(row.retailerType),
        location: new GeoPoint(row.latitude, row.longitude),
        inStock: true,
        isSponsored: row.isSponsored,
        scrapedAt: fromEpochMs(row.observedAt),
      })
    );
  }
  return offers;
}

/** One product, every shop's current price for it, and what the catalogue knows of each shop. */
export interface ProductDetail {
  readonly productId: string;
  readonly name: string;
  readonly brand: string | null;
  readonly category: string;
  /** Every current offer, one per shop that stocks it. */
  readonly offers: readonly ProductOffer[];
  /** `retailer.campus_note` by retailer id, where there is one. */
  readonly campusNotes: ReadonlyMap<string, string>;
  /** Superseded prices, oldest first. Empty while the catalogue ships one price per shop. */
  readonly history: readonly PriceObservation[];
}

/** A price that has since been replaced — the raw material of a history. */
export interface PriceObservation {
  readonly retailerId: string;
  readonly retailerName: string;
  readonly price: Money;
  readonly observedAt: Date;
}

/**
 * Everything the product detail screen draws, or null for an id the
 * catalogue does not hold (a link from before a catalogue update).
 *
 * `history` is read rather than assumed empty. The catalogue as shipped has
 * exactly one `is_current` price per product and shop and nothing else, so
 * today it is always empty — but the schema keeps superseded prices for
 * exactly this, and the screen shows them the day a catalogue update brings
 * some, without a change here.
 */
export function productDetailFor(tx: Readable, productId: string): ProductDetail | null {
  const item = tx
    .select(productColumns)
    .from(product)
    .where(sql`${product.productId} = ${productId}`)
    .get();
  if (item === undefined) return null;

  const offers = offersForProducts(tx, [item]);
  const retailerIds = [...new Set(offers.map((offer) => offer.retailerId))];
  const campusNotes = new Map<string, string>();
  if (retailerIds.length > 0) {
    for (const row of tx
      .select({ retailerId: retailer.retailerId, campusNote: retailer.campusNote })
      .from(retailer)
      .where(inArray(retailer.retailerId, retailerIds))
      .all()) {
      if (row.campusNote !== null) campusNotes.set(row.retailerId, row.campusNote);
    }
  }

  const history = tx
    .select({
      retailerId: retailer.retailerId,
      retailerName: retailer.name,
      priceCents: productPrice.priceCents,
      observedAt: productPrice.observedAt,
    })
    .from(productPrice)
    .innerJoin(retailer, sql`${productPrice.retailerId} = ${retailer.retailerId}`)
    .where(sql`${productPrice.productId} = ${productId} AND NOT ${productPrice.isCurrent}`)
    .orderBy(productPrice.observedAt)
    .all()
    .map((row) => ({
      retailerId: row.retailerId,
      retailerName: row.retailerName,
      price: new Money(row.priceCents),
      observedAt: fromEpochMs(row.observedAt),
    }));

  return {
    productId: item.productId,
    name: item.name,
    brand: item.brand,
    category: item.category,
    offers,
    campusNotes,
    history,
  };
}

/** What a list line needs from one shop's price for one product. */
export interface OfferForList {
  readonly productId: string;
  readonly name: string;
  readonly retailerId: string;
  readonly retailerName: string;
  readonly price: Money;
}

/**
 * One current price, as a list line would carry it — what every "Add" in the
 * app passes around, so a Shop row and the product screen add the same thing.
 * Null for a price id the catalogue no longer holds.
 */
export function offerForList(tx: Readable, priceId: string): OfferForList | null {
  const row = tx
    .select({
      productId: product.productId,
      name: product.name,
      retailerId: retailer.retailerId,
      retailerName: retailer.name,
      priceCents: productPrice.priceCents,
    })
    .from(productPrice)
    .innerJoin(product, sql`${productPrice.productId} = ${product.productId}`)
    .innerJoin(retailer, sql`${productPrice.retailerId} = ${retailer.retailerId}`)
    .where(sql`${productPrice.priceId} = ${priceId}`)
    .get();
  if (row === undefined) return null;
  return {
    productId: row.productId,
    name: row.name,
    retailerId: row.retailerId,
    retailerName: row.retailerName,
    price: new Money(row.priceCents),
  };
}
