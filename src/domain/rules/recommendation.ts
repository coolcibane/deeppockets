/**
 * Ranking the offers a search found.
 *
 * Deterministic and pure. There is no model call anywhere in the scoring path:
 * a ranking a student cannot predict is a ranking they cannot trust, and one
 * that needs the network is one that fails on res wifi. The weights below are
 * the whole of the policy, written down in one place.
 */

import { Money } from '../money';
import { PackUnit } from '../models/enums';
import { Pocket } from '../models/pocket';
import { PocketHealth } from '../models/pocketHealth';
import { GeoPoint, defaultOrigin } from './geo';
import { healthOf, remainingIn } from './pocketCalculations';
import { ProductOffer, defaultRadiusKm } from './productSearch';

/**
 * The weights, and why each is the number it is.
 *
 * They sum to 1.0 before the sponsored penalty, which is applied afterwards as
 * a multiplier so it cannot be traded off against a good unit price.
 */
export const RankingWeights = {
  /**
   * **0.50 — unit price.** The dominant factor, because it is the thing the
   * student cannot work out on the shelf. Everything else in this list is
   * something they could judge for themselves; price per kilogram is the one
   * the app exists to compute. Half the score, so a clearly cheaper option
   * cannot be displaced by a combination of the other three.
   */
  unitPrice: 0.5,

  /**
   * **0.25 — budget fit.** Second, because a cheaper item they cannot afford
   * today is not useful. This is what ties the shopping half to the budgeting
   * half: the same pocket balance that drives the lock on Home decides what
   * ranks here.
   */
  budgetFit: 0.25,

  /**
   * **0.15 — distance.** Real but secondary. A student without taxi fare is
   * not served by the cheapest shop in Pinetown, so distance has to count —
   * but it is a soft penalty inside the radius, not a tie-breaker that beats
   * price.
   */
  distance: 0.15,

  /**
   * **0.10 — purchase history.** Deliberately the smallest. A brand the
   * student already buys gets a nudge, because familiarity is worth something
   * and a recommendation list of nothing but unknowns is not trusted. Small,
   * because the point of the app is to break expensive habits, not entrench
   * them: at 0.10 a habit can break a tie, and nothing more.
   */
  history: 0.1,

  /**
   * **×0.55 — sponsored demotion (FR-09).**
   *
   * A sponsored listing is ranked *down*. Not hidden, because a student
   * looking for the cheapest option should still see it if it genuinely is
   * cheapest, and not neutral, because a paid placement that ranks like an
   * unpaid one is an advertisement pretending to be advice. The multiplier is
   * applied to the final score, after the weighted sum, so no amount of being
   * close or cheap can cancel it out.
   */
  sponsoredMultiplier: 0.55,

  /**
   * Beyond this the distance term is fully spent. Set at the default radius so
   * the penalty is spread across the whole range a student might travel rather
   * than collapsing in the first kilometre.
   */
  distanceFalloffKm: defaultRadiusKm,

  /**
   * How far a product may exceed what is left in the pocket before the budget
   * term reaches zero. Beyond about a fifth over, it is not a near miss.
   */
  budgetOvershootTolerance: 0.2,

  /**
   * The penalty applied when buying this would push the pocket into WARNING.
   *
   * Penalised, not hidden. The student may have a good reason, and the app's
   * job is to tell them what it costs, not to decide for them — the same
   * position the two-step override takes.
   */
  warningMultiplier: 0.7,
} as const;

/**
 * One offer, scored, with the parts that produced the score kept.
 *
 * The breakdown is not decoration: the reason string is built from it, so the
 * sentence a student reads is derived from the same numbers that did the
 * ranking and cannot drift from them.
 */
export class RankedOffer {
  readonly offer: ProductOffer;

  /** 0 to 1, after the sponsored penalty. */
  readonly score: number;

  readonly unitPriceScore: number;
  readonly budgetScore: number;
  readonly distanceScore: number;
  readonly historyScore: number;

  readonly distanceKm: number;

  /** True when buying this would take the pocket into the warning band. */
  readonly pushesPocketIntoWarning: boolean;

  /** True when the pocket cannot cover it at all. */
  readonly exceedsPocket: boolean;

  constructor(props: {
    offer: ProductOffer;
    score: number;
    unitPriceScore: number;
    budgetScore: number;
    distanceScore: number;
    historyScore: number;
    distanceKm: number;
    pushesPocketIntoWarning: boolean;
    exceedsPocket: boolean;
  }) {
    this.offer = props.offer;
    this.score = props.score;
    this.unitPriceScore = props.unitPriceScore;
    this.budgetScore = props.budgetScore;
    this.distanceScore = props.distanceScore;
    this.historyScore = props.historyScore;
    this.distanceKm = props.distanceKm;
    this.pushesPocketIntoWarning = props.pushesPocketIntoWarning;
    this.exceedsPocket = props.exceedsPocket;
  }

  get isSponsored(): boolean {
    return this.offer.isSponsored;
  }

  toString(): string {
    return (
      `RankedOffer(${this.offer.name} at ${this.offer.retailerName}, ` +
      `score ${this.score.toFixed(3)})`
    );
  }
}

/**
 * What the student has bought before and what they have said they like,
 * reduced to what ranking needs (FR14): brands and shops from past spends,
 * plus favourite shops and aisles from Profile.
 */
export class PurchaseAffinity {
  readonly brands: ReadonlySet<string>;
  readonly retailerIds: ReadonlySet<string>;
  /** Favourite aisles, by catalogue category. */
  readonly categories: ReadonlySet<string>;

  constructor(
    props: {
      brands?: ReadonlySet<string>;
      retailerIds?: ReadonlySet<string>;
      categories?: ReadonlySet<string>;
    } = {}
  ) {
    this.brands = props.brands ?? new Set();
    this.retailerIds = props.retailerIds ?? new Set();
    this.categories = props.categories ?? new Set();
  }

  static readonly none = new PurchaseAffinity();

  get isEmpty(): boolean {
    return this.brands.size === 0 && this.retailerIds.size === 0 && this.categories.size === 0;
  }
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/**
 * Ranks offers for a student, in a pocket, from a place.
 *
 * `pocket` is optional: a student browsing without a pocket in mind still gets
 * a sensible ranking, it just has no budget term. When it is absent the budget
 * weight is redistributed to unit price rather than left as dead score, so the
 * totals stay comparable.
 */
export function rankOffers({
  offers,
  pocket = null,
  origin = defaultOrigin,
  affinity = PurchaseAffinity.none,
  textScores = {},
}: {
  offers: readonly ProductOffer[];
  pocket?: Pocket | null;
  origin?: GeoPoint;
  affinity?: PurchaseAffinity;
  textScores?: Readonly<Record<string, number>>;
}): RankedOffer[] {
  if (offers.length === 0) return [];

  // Unit price is scored against the cheapest in the field, per unit. An
  // absolute scale would need a notion of a fair price per kilogram of
  // everything, which nothing here has.
  const comparable = offers.filter((o) => o.hasComparableUnitPrice);
  const cheapestByUnit = new Map<PackUnit, number>();
  for (const unit of Object.values(PackUnit)) {
    const inUnit = comparable
      .filter((o) => o.unitPrice!.unit === unit)
      .map((o) => o.unitPrice!.amount.cents);
    if (inUnit.length === 0) continue;
    cheapestByUnit.set(unit, Math.min(...inUnit));
  }

  const remaining = pocket === null ? null : remainingIn(pocket);
  const ranked: RankedOffer[] = [];

  for (const offer of offers) {
    const distanceKm = offer.distanceKmFrom(origin);

    const unitPriceScore = scoreUnitPrice(offer, cheapestByUnit);
    const {
      score: budgetScore,
      pushesIntoWarning,
      exceeds,
    } = scoreBudget(offer, pocket, remaining);
    const distanceScore = scoreDistance(distanceKm);
    const historyScore = scoreHistory(offer, affinity);

    // With no pocket there is no budget signal, so its weight goes to the
    // factor the app is actually for rather than being lost.
    const unitWeight =
      pocket === null
        ? RankingWeights.unitPrice + RankingWeights.budgetFit
        : RankingWeights.unitPrice;
    const budgetWeight = pocket === null ? 0 : RankingWeights.budgetFit;

    let score =
      unitPriceScore * unitWeight +
      budgetScore * budgetWeight +
      distanceScore * RankingWeights.distance +
      historyScore * RankingWeights.history;

    // Text relevance, where a search supplied it. Multiplicative, because a
    // product that is not what was asked for should not rank at all, however
    // cheap it is.
    const textScore = textScores[offer.productId];
    if (textScore !== undefined) score *= 0.55 + 0.45 * textScore;

    if (pushesIntoWarning) score *= RankingWeights.warningMultiplier;

    // FR-09, last and unconditional.
    if (offer.isSponsored) score *= RankingWeights.sponsoredMultiplier;

    ranked.push(
      new RankedOffer({
        offer,
        score,
        unitPriceScore,
        budgetScore,
        distanceScore,
        historyScore,
        distanceKm,
        pushesPocketIntoWarning: pushesIntoWarning,
        exceedsPocket: exceeds,
      })
    );
  }

  ranked.sort((a, b) => {
    const byScore = b.score - a.score;
    if (byScore !== 0) return byScore;
    // A stable tie-break, so the same catalogue always ranks the same way.
    return a.offer.priceId < b.offer.priceId
      ? -1
      : a.offer.priceId > b.offer.priceId
        ? 1
        : 0;
  });
  return ranked;
}

/**
 * The cheapest in the field scores 1; everything else in proportion to it.
 *
 * A ratio to the cheapest, deliberately not a min-max normalisation across the
 * field. Min-max makes the score depend on how many results there happen to
 * be: two offers 8% apart get scored 1 and 0, which invents a hundred percent
 * difference out of an eight percent one. That is not a rounding quibble — it
 * was enough to let a sponsored listing outrank an honest one on a trivial
 * price edge, which is the exact outcome FR-09 exists to prevent.
 *
 * An offer with no comparable unit price scores at the midpoint rather than
 * zero: it is unranked, not bad, and burying every loose banana under every
 * bag of rice would be its own kind of wrong.
 */
function scoreUnitPrice(
  offer: ProductOffer,
  cheapestByUnit: ReadonlyMap<PackUnit, number>
): number {
  if (!offer.hasComparableUnitPrice) return 0.5;
  const cheapest = cheapestByUnit.get(offer.unitPrice!.unit);
  if (cheapest === undefined) return 0.5;

  const cents = offer.unitPrice!.amount.cents;
  if (cents <= 0) return 1;
  return clamp01(cheapest / cents);
}

/**
 * How well the offer fits what is left in the pocket.
 *
 * Returns the score, whether buying it would push the pocket into the warning
 * band, and whether it exceeds the pocket outright. Dart returned a record;
 * TypeScript gets the same three fields as an object.
 */
function scoreBudget(
  offer: ProductOffer,
  pocket: Pocket | null,
  remaining: Money | null
): { score: number; pushesIntoWarning: boolean; exceeds: boolean } {
  if (pocket === null || remaining === null) {
    return { score: 0.5, pushesIntoWarning: false, exceeds: false };
  }

  const after = remaining.subtract(offer.price);
  const exceeds = after.isNegative;

  // Fits comfortably: full marks. The score only starts falling once the
  // purchase is a real dent in what is left.
  if (!exceeds) {
    const afterPocket = pocket.copyWith({
      spent: pocket.spent.add(offer.price),
    });
    const wouldBeWarning = healthOf(afterPocket) === PocketHealth.warning;
    const share =
      remaining.cents === 0 ? 1 : offer.price.cents / remaining.cents;
    // Spending a tenth of what is left scores near 1; spending all of it
    // scores near 0.
    return { score: clamp01(1 - share), pushesIntoWarning: wouldBeWarning, exceeds: false };
  }

  // Over the pocket. Not hidden — a near miss is worth seeing, because the
  // student may move money or wait a week. Beyond a fifth over, it is not a
  // near miss.
  const overshoot =
    remaining.cents <= 0
      ? 1
      : (offer.price.cents - remaining.cents) / remaining.cents;
  const score =
    overshoot > RankingWeights.budgetOvershootTolerance
      ? 0
      : (1 - overshoot / RankingWeights.budgetOvershootTolerance) * 0.3;
  return { score: clamp01(score), pushesIntoWarning: true, exceeds: true };
}

/**
 * Nearer is better, on a curve rather than a cliff.
 *
 * Linear falloff to the radius edge. A hard cutoff inside the radius would
 * make a shop 1 metre outside a filter behave completely differently from one
 * 1 metre inside it, which is not how a student experiences walking.
 */
function scoreDistance(km: number): number {
  if (km <= 0) return 1;
  return clamp01(1 - km / RankingWeights.distanceFalloffKm);
}

/** A modest lift for something familiar. */
/**
 * The history term, 0..1 inside its tenth of the score. A known brand counts
 * most, a known or favourite shop next; a favourite aisle (FR14) counts as
 * much as a shop. Capped at 1, so the whole term can still only break a tie.
 */
function scoreHistory(offer: ProductOffer, affinity: PurchaseAffinity): number {
  if (affinity.isEmpty) return 0;
  let score = 0;
  const brand = offer.brand;
  if (brand !== null && affinity.brands.has(brand)) score += 0.6;
  if (affinity.retailerIds.has(offer.retailerId)) score += 0.4;
  if (offer.category !== null && affinity.categories.has(offer.category)) score += 0.4;
  return clamp01(score);
}

/**
 * A cheaper way to buy the same kind of thing.
 *
 * Same category, genuinely lower price per unit, inside the radius. This is
 * the feature that actually saves money: not "here is what you searched for"
 * but "here is the same thing for R4,20 per kilogram less".
 *
 * Only ever compares like with like — an offer with no comparable unit price
 * is neither a candidate nor a baseline, because "cheaper" is meaningless
 * without a shared unit.
 */
export function findCheaperAlternatives({
  current,
  candidates,
  pocket = null,
  origin = defaultOrigin,
  radiusKm = defaultRadiusKm,
  affinity = PurchaseAffinity.none,
  limit = 5,
}: {
  current: ProductOffer;
  candidates: readonly ProductOffer[];
  pocket?: Pocket | null;
  origin?: GeoPoint;
  radiusKm?: number;
  affinity?: PurchaseAffinity;
  limit?: number;
}): RankedOffer[] {
  const baseline = current.unitPrice;
  if (baseline === null || !current.hasComparableUnitPrice) return [];

  const cheaper = candidates.filter((candidate) => {
    if (candidate.priceId === current.priceId) return false;
    if (!candidate.inStock) return false;
    if (candidate.category !== current.category) return false;
    const unitPrice = candidate.unitPrice;
    if (unitPrice === null || !candidate.hasComparableUnitPrice) return false;
    // Never across units: rand per kilogram and rand per litre do not compare.
    if (!unitPrice.comparableTo(baseline)) return false;
    if (unitPrice.amount.gte(baseline.amount)) return false;
    return candidate.distanceKmFrom(origin) <= radiusKm;
  });

  return rankOffers({ offers: cheaper, pocket, origin, affinity }).slice(0, limit);
}

/**
 * How much cheaper one offer is than another, per unit.
 *
 * Null when the two cannot be compared, which is the only honest answer across
 * different units.
 */
export function unitPriceSaving(
  cheaper: ProductOffer,
  dearer: ProductOffer
): Money | null {
  const a = cheaper.unitPrice;
  const b = dearer.unitPrice;
  if (a === null || b === null || !a.comparableTo(b)) return null;
  const saving = b.amount.subtract(a.amount);
  return saving.isPositive ? saving : null;
}
