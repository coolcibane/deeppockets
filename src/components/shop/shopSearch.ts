/**
 * One Shop search, from what the student typed to the rows they see.
 *
 * Nothing here scores, ranks or matches anything itself. It is the wiring
 * between four things that were each built and tested on their own and, until
 * now, wired to nothing:
 *
 *   enrichSearch      what to search for      (AI, allowed to fail)
 *   searchCatalogue   what matched            (local SQLite, three passes)
 *   applyFilters      what survives a filter  (productSearch.ts)
 *   rankOffers        what order              (recommendation.ts, FR-06/FR-09)
 *   reasonsFor        why each row is there   (shopReason.ts)
 *
 * # The cap sorts and explains; it does not filter
 *
 * §7.19, in full: "the cap sorts and explains; it never blocks or hides a
 * result", and §7.2 shows an over-cap row at full ink.
 * `SearchFilters.budgetCap` would drop those rows, so the cap is deliberately
 * *not* passed into the filters.
 *
 * It does the other three things. It goes to `enrichSearch`, which uses it to
 * prefer pack-size terms; to `reasonsFor`, which says how far over a row is;
 * and to the sort, which puts what the student can afford today above what
 * they cannot. That last one is a stable partition rather than a score:
 * inside each group the unit-price ranking is untouched, so the cap decides
 * which half a row is in and never which row wins its half.
 *
 * Deliberately not folded into `rankOffers`' budget weight. That term scores
 * against a `Pocket` — a real balance with a health state and a remaining
 * amount — and a cap is none of those. It is a sentence the student typed
 * about today, not money the app knows they have.
 *
 * # The degraded path is the same search with fewer words
 *
 * `enrichSearch` never throws and always returns terms, so there is no branch
 * here for the failure case. A search that lost the network runs the identical
 * pipeline over the local synonym expansion and produces real results; what
 * changes is `source`, which the screen reports and nothing else reads.
 */

import { Money } from '../../domain/money';
import type { Pocket } from '../../domain/models/pocket';
import { applyFilters, SearchFilters } from '../../domain/rules/productSearch';
import { rankOffers, type RankedOffer } from '../../domain/rules/recommendation';
import { reasonsFor } from '../../domain/rules/shopReason';
import { searchCatalogue } from '../../db/catalogue';
import type { Readable } from '../../db/types';
import type { DegradedReason, SearchEnrichment } from '../../lib/searchEnrich';

/** One row: the offer, why it is there, and whether it clears the cap. */
export interface ShopResult {
  readonly ranked: RankedOffer;
  readonly reason: string;
  /** §7.2: over-cap rows keep full ink. This only changes the reason line. */
  readonly overCap: boolean;
}

/** A finished search, with everything the screen needs to explain itself. */
export interface ShopSearchResult {
  readonly query: string;
  readonly results: readonly ShopResult[];
  /** Which path answered, and on what terms. The screen reports this. */
  readonly enrichment: SearchEnrichment;
  /** True when the catalogue matched nothing, as opposed to a filter removing it. */
  readonly matchedNothing: boolean;
}

/**
 * Runs the pipeline for one enrichment.
 *
 * Takes the enrichment rather than the query so that the screen owns the
 * network call and this stays synchronous — the database driver is
 * synchronous, and a function that is half `await` and half not is a function
 * nobody can test without a timer.
 */
export function runShopSearch(
  tx: Readable,
  {
    query,
    enrichment,
    capCents,
    pocket = null,
    limit,
  }: {
    query: string;
    enrichment: SearchEnrichment;
    capCents: number | null;
    /**
     * The pocket this would be paid from (FR8, "Paying from" on Shop). Gives
     * `rankOffers` its budget-fit term — what is left in the pocket, and
     * whether a buy would take it under a tenth — and names the pocket in the
     * reason when that moved a row. Null ranks on value alone.
     */
    pocket?: Pocket | null;
    /**
     * How many rows the caller has room for.
     *
     * Passed in rather than decided here. How long a list may be is a
     * question about the screen it is drawn on, and the answer is a value in
     * `derived.ts` (`shopResultLimit`) like every other one §7 does not give
     * — which this file cannot read, because reading it would drag the theme,
     * and with it Reanimated, into a module whose whole point is that it can
     * be tested without either.
     */
    limit: number;
  }
): ShopSearchResult {
  const { offers, textScores } = searchCatalogue(
    tx,
    enrichment.terms,
    enrichment.categories
  );

  if (offers.length === 0) {
    return { query, results: [], enrichment, matchedNothing: true };
  }

  // Everything except the cap. Stock and radius are the defaults, and the cap
  // is left out on purpose — see the header.
  const kept = applyFilters(offers, new SearchFilters()).kept;
  const byValue = rankOffers({ offers: kept, pocket, textScores });

  // What fits, then what does not. Two passes rather than a comparator,
  // because this has to be stable and two filters cannot be anything else:
  // each group arrives in, and leaves in, the order unit price put it in.
  const sorted =
    capCents === null
      ? byValue
      : [
          ...byValue.filter((entry) => entry.offer.price.cents <= capCents),
          ...byValue.filter((entry) => entry.offer.price.cents > capCents),
        ];

  const ranked = sorted.slice(0, limit);
  // Over the rows that will be shown, so "cheapest per kg" means cheapest
  // among what the student is actually looking at.
  const reasons = reasonsFor(ranked, { capCents, pocketName: pocket?.name ?? null });

  return {
    query,
    results: ranked.map((entry) => ({
      ranked: entry,
      reason: reasons.get(entry.offer.priceId) ?? '',
      overCap: capCents !== null && entry.offer.price.cents > capCents,
    })),
    enrichment,
    matchedNothing: false,
  };
}

/** The cap as the enrichment wants it: cents, or null when unset. */
export function capFor(cap: Money | null): number | null {
  return cap === null ? null : cap.cents;
}

/**
 * What the student is told about the search that just ran.
 *
 * Shop reports which path answered, every time, because the two produce
 * genuinely different result lists and a student comparing prices deserves to
 * know whether the app was working at full strength. §7.11 allows one alert
 * and this is it — informational in both cases, because a degraded search is
 * not a fault and not a warning: the rows underneath are real prices from the
 * real catalogue, matched by the same rules, and the only thing missing is
 * some of the words.
 */
export interface SearchSummary {
  readonly title: string;
  readonly message: string;
  /** Degraded searches offer the call again. An enriched one has nothing to retry. */
  readonly canRetry: boolean;
}

/** Why the local answer was used, in a sentence rather than an enum. */
const DEGRADED_SENTENCE: Record<DegradedReason, string> = {
  emptyQuery: 'There was nothing to search for.',
  offline: 'You are offline.',
  timeout: 'The search helper did not answer in time.',
  functionError: 'The search helper is unavailable.',
  invalidResponse: 'The search helper sent something unusable.',
};

export function summarise({ enrichment }: ShopSearchResult): SearchSummary {
  const terms = `Looking for ${enrichment.terms.join(', ')}.`;

  if (enrichment.source === 'edge') {
    return {
      title: 'Search widened',
      message: enrichment.note === null ? terms : `${terms} ${enrichment.note}`,
      canRetry: false,
    };
  }

  const why =
    enrichment.degradedReason === null
      ? ''
      : `${DEGRADED_SENTENCE[enrichment.degradedReason]} `;
  return {
    title: 'Basic search',
    // Says what still worked, not only what did not: these are the app's own
    // synonyms, they are in the bundle, and the prices below them are real.
    message: `${why}${terms} Matched on your words and the built-in synonyms.`,
    canRetry: true,
  };
}

/**
 * The pocket Shop ranks against when the student has not chosen one here: the
 * one they chose last on this phone, while it is still in the month; else the
 * first essential pocket, which is the one a shop is most likely paid from;
 * else the first pocket. Null only with no pockets at all.
 */
export function defaultPayingPocket(
  pockets: readonly Pocket[],
  rememberedTemplateId: string | null
): Pocket | null {
  const ordered = [...pockets].sort((a, b) => a.displayOrder - b.displayOrder);
  return (
    ordered.find((pocket) => pocket.templateId === rememberedTemplateId) ??
    ordered.find((pocket) => pocket.isEssential) ??
    ordered[0] ??
    null
  );
}
