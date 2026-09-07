/// Ranking the offers a search found.
///
/// Deterministic and pure. There is no model call anywhere in the scoring path:
/// a ranking a student cannot predict is a ranking they cannot trust, and one
/// that needs the network is one that fails on res wifi. The weights below are
/// the whole of the policy, written down in one place.
library;

import '../../core/money.dart';
import '../models/enums.dart';
import '../models/pocket.dart';
import '../models/pocket_health.dart';
import 'geo.dart';
import 'pocket_calculations.dart';
import 'product_search.dart';

/// The weights, and why each is the number it is.
///
/// They sum to 1.0 before the sponsored penalty, which is applied afterwards as
/// a multiplier so it cannot be traded off against a good unit price.
class RankingWeights {
  const RankingWeights._();

  /// **0.50 — unit price.** The dominant factor, because it is the thing the
  /// student cannot work out on the shelf. Everything else in this list is
  /// something they could judge for themselves; price per kilogram is the one
  /// the app exists to compute. Half the score, so a clearly cheaper option
  /// cannot be displaced by a combination of the other three.
  static const double unitPrice = 0.50;

  /// **0.25 — budget fit.** Second, because a cheaper item they cannot afford
  /// today is not useful. This is what ties the shopping half to the budgeting
  /// half: the same pocket balance that drives the lock on Home decides what
  /// ranks here.
  static const double budgetFit = 0.25;

  /// **0.15 — distance.** Real but secondary. A student without taxi fare is
  /// not served by the cheapest shop in Pinetown, so distance has to count —
  /// but it is a soft penalty inside the radius, not a tie-breaker that beats
  /// price.
  static const double distance = 0.15;

  /// **0.10 — purchase history.** Deliberately the smallest. A brand the
  /// student already buys gets a nudge, because familiarity is worth something
  /// and a recommendation list of nothing but unknowns is not trusted. Small,
  /// because the point of the app is to break expensive habits, not entrench
  /// them: at 0.10 a habit can break a tie, and nothing more.
  static const double history = 0.10;

  /// **×0.55 — sponsored demotion (FR-09).**
  ///
  /// A sponsored listing is ranked *down*. Not hidden, because a student
  /// looking for the cheapest option should still see it if it genuinely is
  /// cheapest, and not neutral, because a paid placement that ranks like an
  /// unpaid one is an advertisement pretending to be advice. The multiplier is
  /// applied to the final score, after the weighted sum, so no amount of being
  /// close or cheap can cancel it out.
  static const double sponsoredMultiplier = 0.55;

  /// Beyond this the distance term is fully spent. Set at the default radius so
  /// the penalty is spread across the whole range a student might travel rather
  /// than collapsing in the first kilometre.
  static const double distanceFalloffKm = SearchFilters.defaultRadiusKm;

  /// How far a product may exceed what is left in the pocket before the budget
  /// term reaches zero. Beyond about a fifth over, it is not a near miss.
  static const double budgetOvershootTolerance = 0.20;

  /// The penalty applied when buying this would push the pocket into ACUTE.
  ///
  /// Penalised, not hidden. The student may have a good reason, and the app's
  /// job is to tell them what it costs, not to decide for them — the same
  /// position the two-step override takes.
  static const double acuteMultiplier = 0.70;
}

/// One offer, scored, with the parts that produced the score kept.
///
/// The breakdown is not decoration: the reason string is built from it, so the
/// sentence a student reads is derived from the same numbers that did the
/// ranking and cannot drift from them.
class RankedOffer {
  final ProductOffer offer;

  /// 0 to 1, after the sponsored penalty.
  final double score;

  final double unitPriceScore;
  final double budgetScore;
  final double distanceScore;
  final double historyScore;

  final double distanceKm;

  /// True when buying this would take the pocket into the acute band.
  final bool pushesPocketAcute;

  /// True when the pocket cannot cover it at all.
  final bool exceedsPocket;

  const RankedOffer({
    required this.offer,
    required this.score,
    required this.unitPriceScore,
    required this.budgetScore,
    required this.distanceScore,
    required this.historyScore,
    required this.distanceKm,
    required this.pushesPocketAcute,
    required this.exceedsPocket,
  });

  bool get isSponsored => offer.isSponsored;

  @override
  String toString() => 'RankedOffer(${offer.name} at ${offer.retailerName}, '
      'score ${score.toStringAsFixed(3)})';
}

/// What the student has bought before, reduced to what ranking needs.
class PurchaseAffinity {
  final Set<String> brands;
  final Set<String> retailerIds;

  const PurchaseAffinity({this.brands = const {}, this.retailerIds = const {}});

  static const PurchaseAffinity none = PurchaseAffinity();

  bool get isEmpty => brands.isEmpty && retailerIds.isEmpty;
}

/// Ranks offers for a student, in a pocket, from a place.
///
/// [pocket] is optional: a student browsing without a pocket in mind still gets
/// a sensible ranking, it just has no budget term. When it is absent the budget
/// weight is redistributed to unit price rather than left as dead score, so the
/// totals stay comparable.
List<RankedOffer> rankOffers({
  required List<ProductOffer> offers,
  Pocket? pocket,
  GeoPoint origin = Campuses.defaultOrigin,
  PurchaseAffinity affinity = PurchaseAffinity.none,
  Map<String, double> textScores = const {},
}) {
  if (offers.isEmpty) return const [];

  // Unit price is scored against the cheapest in the field, per unit. An
  // absolute scale would need a notion of a fair price per kilogram of
  // everything, which nothing here has.
  final comparable = offers.where((o) => o.hasComparableUnitPrice).toList();
  final cheapestByUnit = <PackUnit, int>{};
  for (final unit in PackUnit.values) {
    final inUnit = comparable
        .where((o) => o.unitPrice!.unit == unit)
        .map((o) => o.unitPrice!.amount.cents)
        .toList();
    if (inUnit.isEmpty) continue;
    cheapestByUnit[unit] = inUnit.reduce((a, b) => a < b ? a : b);
  }

  final remaining = pocket == null ? null : remainingIn(pocket);
  final ranked = <RankedOffer>[];

  for (final offer in offers) {
    final distanceKm = offer.distanceKmFrom(origin);

    final unitPriceScore = _unitPriceScore(offer, cheapestByUnit);
    final (budgetScore, pushesAcute, exceeds) =
        _budgetScore(offer, pocket, remaining);
    final distanceScore = _distanceScore(distanceKm);
    final historyScore = _historyScore(offer, affinity);

    // With no pocket there is no budget signal, so its weight goes to the
    // factor the app is actually for rather than being lost.
    final unitWeight = pocket == null
        ? RankingWeights.unitPrice + RankingWeights.budgetFit
        : RankingWeights.unitPrice;
    final budgetWeight = pocket == null ? 0.0 : RankingWeights.budgetFit;

    var score = unitPriceScore * unitWeight +
        budgetScore * budgetWeight +
        distanceScore * RankingWeights.distance +
        historyScore * RankingWeights.history;

    // Text relevance, where a search supplied it. Multiplicative, because a
    // product that is not what was asked for should not rank at all, however
    // cheap it is.
    final textScore = textScores[offer.productId];
    if (textScore != null) score *= (0.55 + 0.45 * textScore);

    if (pushesAcute) score *= RankingWeights.acuteMultiplier;

    // FR-09, last and unconditional.
    if (offer.isSponsored) score *= RankingWeights.sponsoredMultiplier;

    ranked.add(RankedOffer(
      offer: offer,
      score: score,
      unitPriceScore: unitPriceScore,
      budgetScore: budgetScore,
      distanceScore: distanceScore,
      historyScore: historyScore,
      distanceKm: distanceKm,
      pushesPocketAcute: pushesAcute,
      exceedsPocket: exceeds,
    ));
  }

  ranked.sort((a, b) {
    final byScore = b.score.compareTo(a.score);
    if (byScore != 0) return byScore;
    // A stable tie-break, so the same catalogue always ranks the same way.
    return a.offer.priceId.compareTo(b.offer.priceId);
  });
  return ranked;
}

/// The cheapest in the field scores 1; everything else in proportion to it.
///
/// A ratio to the cheapest, deliberately not a min-max normalisation across the
/// field. Min-max makes the score depend on how many results there happen to
/// be: two offers 8% apart get scored 1 and 0, which invents a hundred percent
/// difference out of an eight percent one. That is not a rounding quibble — it
/// was enough to let a sponsored listing outrank an honest one on a trivial
/// price edge, which is the exact outcome FR-09 exists to prevent.
///
/// An offer with no comparable unit price scores at the midpoint rather than
/// zero: it is unranked, not bad, and burying every loose banana under every
/// bag of rice would be its own kind of wrong.
double _unitPriceScore(ProductOffer offer, Map<PackUnit, int> cheapestByUnit) {
  if (!offer.hasComparableUnitPrice) return 0.5;
  final cheapest = cheapestByUnit[offer.unitPrice!.unit];
  if (cheapest == null) return 0.5;

  final cents = offer.unitPrice!.amount.cents;
  if (cents <= 0) return 1;
  return (cheapest / cents).clamp(0.0, 1.0);
}

/// How well the offer fits what is left in the pocket.
///
/// Returns the score, whether buying it would push the pocket into the acute
/// band, and whether it exceeds the pocket outright.
(double, bool, bool) _budgetScore(
  ProductOffer offer,
  Pocket? pocket,
  Money? remaining,
) {
  if (pocket == null || remaining == null) return (0.5, false, false);

  final after = remaining - offer.price;
  final exceeds = after.isNegative;

  // Fits comfortably: full marks. The score only starts falling once the
  // purchase is a real dent in what is left.
  if (!exceeds) {
    final afterPocket = pocket.copyWith(spent: pocket.spent + offer.price);
    final wouldBeAcute = healthOf(afterPocket) == PocketHealth.acute;
    final share = remaining.cents == 0 ? 1.0 : offer.price.cents / remaining.cents;
    // Spending a tenth of what is left scores near 1; spending all of it
    // scores near 0.
    final score = (1 - share).clamp(0.0, 1.0);
    return (score, wouldBeAcute, false);
  }

  // Over the pocket. Not hidden — a near miss is worth seeing, because the
  // student may move money or wait a week. Beyond a fifth over, it is not a
  // near miss.
  final overshoot = remaining.cents <= 0
      ? 1.0
      : (offer.price.cents - remaining.cents) / remaining.cents;
  final score = overshoot > RankingWeights.budgetOvershootTolerance
      ? 0.0
      : (1 - overshoot / RankingWeights.budgetOvershootTolerance) * 0.3;
  return (score.clamp(0.0, 1.0), true, true);
}

/// Nearer is better, on a curve rather than a cliff.
///
/// Linear falloff to the radius edge. A hard cutoff inside the radius would
/// make a shop 1 metre outside a filter behave completely differently from one
/// 1 metre inside it, which is not how a student experiences walking.
double _distanceScore(double km) {
  if (km <= 0) return 1;
  return (1 - km / RankingWeights.distanceFalloffKm).clamp(0.0, 1.0);
}

/// A modest lift for something familiar.
double _historyScore(ProductOffer offer, PurchaseAffinity affinity) {
  if (affinity.isEmpty) return 0;
  var score = 0.0;
  final brand = offer.brand;
  if (brand != null && affinity.brands.contains(brand)) score += 0.6;
  if (affinity.retailerIds.contains(offer.retailerId)) score += 0.4;
  return score.clamp(0.0, 1.0);
}

/// A cheaper way to buy the same kind of thing.
///
/// Same category, genuinely lower price per unit, inside the radius. This is
/// the feature that actually saves money: not "here is what you searched for"
/// but "here is the same thing for R4,20 per kilogram less".
///
/// Only ever compares like with like — an offer with no comparable unit price
/// is neither a candidate nor a baseline, because "cheaper" is meaningless
/// without a shared unit.
List<RankedOffer> findCheaperAlternatives({
  required ProductOffer current,
  required List<ProductOffer> candidates,
  Pocket? pocket,
  GeoPoint origin = Campuses.defaultOrigin,
  double radiusKm = SearchFilters.defaultRadiusKm,
  PurchaseAffinity affinity = PurchaseAffinity.none,
  int limit = 5,
}) {
  final baseline = current.unitPrice;
  if (baseline == null || !current.hasComparableUnitPrice) return const [];

  final cheaper = candidates.where((candidate) {
    if (candidate.priceId == current.priceId) return false;
    if (!candidate.inStock) return false;
    if (candidate.category != current.category) return false;
    final unitPrice = candidate.unitPrice;
    if (unitPrice == null || !candidate.hasComparableUnitPrice) return false;
    // Never across units: rand per kilogram and rand per litre do not compare.
    if (!unitPrice.comparableTo(baseline)) return false;
    if (unitPrice.amount >= baseline.amount) return false;
    return candidate.distanceKmFrom(origin) <= radiusKm;
  }).toList(growable: false);

  return rankOffers(
    offers: cheaper,
    pocket: pocket,
    origin: origin,
    affinity: affinity,
  ).take(limit).toList(growable: false);
}

/// How much cheaper one offer is than another, per unit.
///
/// Null when the two cannot be compared, which is the only honest answer across
/// different units.
Money? unitPriceSaving(ProductOffer cheaper, ProductOffer dearer) {
  final a = cheaper.unitPrice;
  final b = dearer.unitPrice;
  if (a == null || b == null || !a.comparableTo(b)) return null;
  final saving = b.amount - a.amount;
  return saving.isPositive ? saving : null;
}
