/// One plain sentence saying why a product was recommended.
///
/// # The template path is the product, not the fallback
///
/// The ranking already knows why it scored something highly — that is what the
/// breakdown on [RankedOffer] is for — so the sentence is assembled from the
/// same numbers that did the ranking. It cannot drift from the ranking, it
/// cannot hallucinate a price, it costs nothing, and it is instant. A language
/// model is offered below as an optional rewrite for phrasing only, and the
/// screen never waits on it.
///
/// This ordering is deliberate and is the whole design position of this file:
/// a recommendation a student cannot see the reason for is a recommendation
/// they cannot check, and one that needs the campus wifi to explain itself is
/// one that is silent exactly when they are standing in the shop.
library;

import '../../core/money.dart';
import '../../domain/models/pocket.dart';
import '../../domain/rules/geo.dart';
import '../../domain/rules/pack_size_parser.dart';
import '../../domain/rules/pocket_calculations.dart';
import '../../domain/rules/product_search.dart';
import '../../domain/rules/recommendation.dart';

// ── Facts ───────────────────────────────────────────────────────────────────

/// Everything the sentence is allowed to say, pulled out of the ranking.
///
/// Structured rather than pre-formatted, because these are also what gets sent
/// to the model on the enrichment path. A rewrite can only be checked against
/// the facts if the facts exist as data.
class ReasonFacts {
  final String productName;
  final String? brand;
  final String retailerName;

  final Money price;
  final PackSize? packSize;

  /// Null when the pack size could not be parsed, which is also when this offer
  /// is excluded from unit-price ranking rather than ranked on a guess.
  final UnitPrice? unitPrice;

  /// True when nothing comparable in the field is cheaper per unit.
  final bool isCheapestPerUnit;

  /// The difference per unit between this offer and [comparatorLabel]'s, always
  /// positive. Null when there is nothing comparable to measure against.
  final Money? unitPriceGap;

  /// How the offer being compared against reads in a sentence: `the Checkers
  /// option`.
  final String? comparatorLabel;

  final double distanceKm;

  /// True when no other offer in the field is closer.
  final bool isNearest;

  /// The pocket the student is shopping against, if any. Never sent to the
  /// model — see [ReasonService.redact].
  final String? pocketName;

  /// What would be left in that pocket after buying this. Negative when the
  /// offer costs more than the pocket has.
  final Money? remainingAfter;

  final bool exceedsPocket;
  final bool pushesPocketAcute;

  final bool inStock;

  /// FR-09. Present in the sentence, not just in the score.
  final bool isSponsored;

  /// The student has bought this brand or shopped here before.
  final bool isFamiliar;

  const ReasonFacts({
    required this.productName,
    this.brand,
    required this.retailerName,
    required this.price,
    this.packSize,
    this.unitPrice,
    this.isCheapestPerUnit = false,
    this.unitPriceGap,
    this.comparatorLabel,
    this.distanceKm = 0,
    this.isNearest = false,
    this.pocketName,
    this.remainingAfter,
    this.exceedsPocket = false,
    this.pushesPocketAcute = false,
    this.inStock = true,
    this.isSponsored = false,
    this.isFamiliar = false,
  });

  /// The facts as a flat map, for the model prompt.
  ///
  /// Deliberately not the whole object: no coordinates, no identifiers, no
  /// pocket name. What crosses the network is a product, a shop, two prices and
  /// a distance — nothing that says who is asking. NFR-05.
  Map<String, Object?> toPromptJson() => {
        'product': productName,
        if (brand != null) 'brand': brand,
        'retailer': retailerName,
        'shelf_price': price.format(),
        if (unitPrice != null) 'unit_price': unitPrice!.label,
        if (unitPriceGap != null && comparatorLabel != null) ...{
          'compared_with': comparatorLabel,
          'per_unit_difference': unitPriceGap!.format(),
          'is_cheaper': isCheapestPerUnit,
        },
        'distance': formatDistance(distanceKm),
        'in_stock': inStock,
        'is_sponsored': isSponsored,
        if (remainingAfter != null)
          'leaves_in_budget': remainingAfter!.format(showCents: false),
        'over_budget': exceedsPocket,
      };
}

/// Reduces a ranked offer, and the field it was ranked in, to [ReasonFacts].
///
/// [field] is the list the offer was ranked against; pass the whole result set.
/// An empty field is treated as an offer standing alone, which is a real state
/// — a single search hit — and not an error.
ReasonFacts factsFor(
  RankedOffer ranked, {
  List<RankedOffer> field = const [],
  Pocket? pocket,
}) {
  final offer = ranked.offer;
  final others =
      field.where((other) => other.offer.priceId != offer.priceId).toList();

  final (comparator, isCheapest) = _comparator(offer, others);
  final gap = comparator == null
      ? null
      : (offer.unitPrice!.amount - comparator.offer.unitPrice!.amount).abs;

  final nearest = others.isNotEmpty &&
      others.every((other) => other.distanceKm >= ranked.distanceKm - 1e-9);

  final remaining = pocket == null ? null : remainingIn(pocket);

  return ReasonFacts(
    productName: offer.name,
    brand: offer.brand,
    retailerName: offer.retailerName,
    price: offer.price,
    packSize: offer.packSize,
    unitPrice: offer.hasComparableUnitPrice ? offer.unitPrice : null,
    isCheapestPerUnit: isCheapest,
    // A gap of nothing is not a reason. Two shops at the same price per kilo
    // are the same offer as far as the sentence is concerned.
    unitPriceGap: gap == null || gap.isZero ? null : gap,
    comparatorLabel: gap == null || gap.isZero
        ? null
        : _comparatorLabel(offer, comparator!.offer),
    distanceKm: ranked.distanceKm,
    isNearest: nearest,
    pocketName: pocket?.name,
    remainingAfter: remaining == null ? null : remaining - offer.price,
    exceedsPocket: ranked.exceedsPocket,
    pushesPocketAcute: ranked.pushesPocketAcute,
    inStock: offer.inStock,
    isSponsored: offer.isSponsored,
    isFamiliar: ranked.historyScore > 0,
  );
}

/// The offer worth comparing against, and whether this one beats it.
///
/// The cheapest of everything else priced in the same unit. When this offer is
/// the cheapest, that makes the comparator the runner-up — the option the
/// student would otherwise have taken, which is the comparison that means
/// something. Rand per kilogram is never measured against rand per litre.
(RankedOffer?, bool) _comparator(ProductOffer offer, List<RankedOffer> others) {
  if (!offer.hasComparableUnitPrice) return (null, false);
  final unit = offer.unitPrice!.unit;

  RankedOffer? cheapest;
  for (final other in others) {
    if (!other.offer.hasComparableUnitPrice) continue;
    if (other.offer.unitPrice!.unit != unit) continue;
    if (cheapest == null ||
        other.offer.unitPrice!.amount < cheapest.offer.unitPrice!.amount) {
      cheapest = other;
    }
  }

  if (cheapest == null) return (null, true);
  return (cheapest, offer.unitPrice!.amount <= cheapest.offer.unitPrice!.amount);
}

/// `the Checkers option`, or the product itself when both are the same shop.
///
/// Naming the shop is what makes the sentence useful — it tells the student
/// where the money is going. When the comparison is between two products on the
/// same shelf the shop name says nothing, so the product name carries it.
String _comparatorLabel(ProductOffer offer, ProductOffer comparator) =>
    comparator.retailerName == offer.retailerName
        ? 'the ${comparator.name}'
        : 'the ${comparator.retailerName} option';

// ── Templates ───────────────────────────────────────────────────────────────

/// Builds the sentence.
///
/// A prefix for the things that change what the offer *is* — out of stock, paid
/// placement — then up to [_maxClauses] clauses in the order a student cares
/// about them: price, then budget, then distance, then familiarity. Capped,
/// because a sentence listing five reasons is one nobody reads.
/// [includeUnitPrice] is false where the caller already shows the unit price.
///
/// The shop result card leads with rand-per-kilogram as its headline, so a
/// sentence underneath that opens by repeating it reads as a stutter. Everywhere
/// the sentence has to stand alone — a notification, a list with no price on it
/// — the default keeps the figure in.
String buildReason(ReasonFacts facts, {bool includeUnitPrice = true}) {
  final clauses = <String>[
    ..._priceClauses(facts, includeUnitPrice),
    ?_budgetClause(facts),
    _distanceClause(facts),
    ?_familiarityClause(facts),
  ];

  final body = clauses.take(_maxClauses).join(', ');
  final prefix = _prefixes(facts);
  if (prefix.isEmpty) return '$body.';
  // The fragments are written lower case and the capital is applied once, here.
  // Pre-capitalising them puts an upper case letter mid-sentence as soon as
  // there are two.
  return '${_sentenceCase(prefix.join(', and '))}: $body.';
}

String _sentenceCase(String text) =>
    text.isEmpty ? text : text[0].toUpperCase() + text.substring(1);

/// Three reasons is the most a single sentence carries.
const int _maxClauses = 3;

/// The facts that come before everything else, because they change what the
/// student is looking at rather than how well it scored.
List<String> _prefixes(ReasonFacts facts) => [
      if (!facts.inStock) 'out of stock at ${facts.retailerName}',
      // FR-09 in words. The demotion is in the score, but a paid placement the
      // student cannot see is still a paid placement pretending to be advice.
      if (facts.isSponsored) 'sponsored, so ranked down',
    ];

/// The price, and what it is cheaper or dearer than.
///
/// One clause when this is the best in the field, two when it is not — because
/// an offer that is not the cheapest has to say what it is being ranked above,
/// or the sentence is just a number.
List<String> _priceClauses(ReasonFacts facts, bool includeUnitPrice) {
  final unitPrice = facts.unitPrice;
  if (unitPrice == null) {
    // Honest about being unranked. A student who sees a bare price and no
    // comparison should be told why there is none, not left to assume the app
    // checked and found nothing better.
    return ['${facts.price.format()}, with no pack size to compare'];
  }

  final gap = facts.unitPriceGap;
  final comparator = facts.comparatorLabel;
  final unit = unitPrice.unit.label;

  if (gap == null || comparator == null) {
    return includeUnitPrice ? [unitPrice.label] : const [];
  }

  if (facts.isCheapestPerUnit) {
    return ['${gap.format()} per $unit cheaper than $comparator'];
  }
  final comparison = '${gap.format()} per $unit more than $comparator';
  return includeUnitPrice ? [unitPrice.label, comparison] : [comparison];
}

/// What buying it does to the pocket. Null when no pocket was in play.
String? _budgetClause(ReasonFacts facts) {
  final pocket = facts.pocketName;
  final after = facts.remainingAfter;
  if (pocket == null || after == null) return null;

  if (facts.exceedsPocket) {
    return '${after.abs.format()} more than $pocket has left';
  }
  // "At limit" is the words the pocket row uses for the acute state; the
  // sentence uses the same ones so the two agree on screen.
  if (facts.pushesPocketAcute) return 'leaves $pocket at its limit';
  return 'leaves ${after.format(showCents: false)} in $pocket';
}

String _distanceClause(ReasonFacts facts) {
  final distance = formatDistance(facts.distanceKm);
  return facts.isNearest ? '$distance away, the nearest here' : '$distance away';
}

/// A nudge, said out loud.
///
/// History is the smallest weight in the ranking and it is the last clause
/// here, for the same reason: it is worth mentioning and it is not worth much.
String? _familiarityClause(ReasonFacts facts) {
  if (!facts.isFamiliar) return null;
  return facts.brand == null
      ? 'a shop you have used before'
      : 'the ${facts.brand} you usually buy';
}

/// Why one offer is a cheaper alternative to another.
///
/// The sentence for `findCheaperAlternatives`, which is a different question
/// from "why is this in the results" — it is always a comparison against one
/// named thing. Null when the two cannot be compared, which is the only honest
/// answer across different units.
String? alternativeReason({
  required ProductOffer current,
  required RankedOffer alternative,
}) {
  final saving = unitPriceSaving(alternative.offer, current);
  if (saving == null) return null;

  final unit = alternative.offer.unitPrice!.unit.label;
  return '${saving.format()} per $unit less than the ${current.name} '
      'at ${current.retailerName}, '
      '${formatDistance(alternative.distanceKm)} away.';
}

// ── Optional enrichment ─────────────────────────────────────────────────────

/// Something that can rephrase a reason more naturally.
///
/// An interface rather than a direct call, so the service has no dependency on
/// HTTP or on Groq, and a test can supply a rewriter that is slow, broken, or
/// lying without a network.
abstract class ReasonRewriter {
  /// Returns a rephrasing, or null when it cannot produce one.
  ///
  /// Must not throw for an expected failure; the service catches anyway.
  Future<String?> rewrite(ReasonFacts facts, String template);
}

/// Turns a ranked offer into the sentence shown on its card.
///
/// Construct it with no rewriter for the template path, which is the default
/// and is complete on its own. `GroqReasonRewriter.fromEnv()` supplies one when
/// a key is configured and null when it is not, so the same line of wiring
/// works either way.
class ReasonService {
  const ReasonService({this.rewriter, this.timeout = defaultTimeout});

  final ReasonRewriter? rewriter;

  /// How long a rewrite may take before the template is used instead.
  ///
  /// Injectable so a test can prove the fallback in milliseconds instead of
  /// sitting out the real budget; [defaultTimeout] is what the app uses.
  final Duration timeout;

  /// Two seconds, the brief's number, and generous: this is a phrasing
  /// improvement on a sentence that already exists, so all the waiting buys is
  /// a nicer version of something the student can already read.
  static const Duration defaultTimeout = Duration(seconds: 2);

  /// The token that stands in for the pocket's name on the wire.
  static const String pocketToken = '{pocket}';

  /// The reason, immediately. Never fails, never touches the network.
  ///
  /// This is the method the results list calls. It is synchronous on purpose:
  /// a card that has to await its own explanation is a card that renders empty
  /// first, and there is nothing to await.
  String reasonFor(
    RankedOffer ranked, {
    List<RankedOffer> field = const [],
    Pocket? pocket,
    bool includeUnitPrice = true,
  }) =>
      buildReason(
        factsFor(ranked, field: field, pocket: pocket),
        includeUnitPrice: includeUnitPrice,
      );

  /// The reason, rephrased if that is possible within [timeout].
  ///
  /// Falls back to the template on a timeout, an error, an empty answer, or an
  /// answer that fails [isFaithful]. There is no path through this method that
  /// returns nothing, and none that returns something the template did not say.
  Future<String> enrichedReasonFor(
    RankedOffer ranked, {
    List<RankedOffer> field = const [],
    Pocket? pocket,
  }) async {
    final facts = factsFor(ranked, field: field, pocket: pocket);
    return enrich(facts, buildReason(facts));
  }

  /// The enrichment step on its own, for a card that already has its template.
  Future<String> enrich(ReasonFacts facts, String template) async {
    final rewriter = this.rewriter;
    if (rewriter == null) return template;

    // The pocket's name is the student's own words and can be anything —
    // "Mom's money", a nickname, a person. It is replaced before the sentence
    // leaves the device and put back after. NFR-05.
    final redacted = redact(template, facts.pocketName);

    try {
      // The timeout is applied here rather than trusted to the rewriter. A
      // rewriter that hangs must not be able to hold up a results list, whoever
      // wrote it.
      final candidate = await rewriter
          .rewrite(facts, redacted)
          .timeout(timeout, onTimeout: () => null);

      if (candidate == null) return template;
      final cleaned = candidate.trim();
      if (!isFaithful(redacted, cleaned, facts)) return template;
      return restore(cleaned, facts.pocketName);
    } catch (_) {
      // Any failure at all is the template. Deliberately broad: this is an
      // enhancement, and there is no error here worth showing a student.
      return template;
    }
  }

  /// Replaces the pocket's name with [pocketToken].
  static String redact(String sentence, String? pocketName) =>
      pocketName == null || pocketName.isEmpty
          ? sentence
          : sentence.replaceAll(pocketName, pocketToken);

  /// Puts the pocket's name back.
  static String restore(String sentence, String? pocketName) =>
      pocketName == null || pocketName.isEmpty
          ? sentence
          : sentence.replaceAll(pocketToken, pocketName);

  /// Whether a rewrite says only what the template said.
  ///
  /// This is the guard that makes the model path safe to ship. A rephrasing is
  /// welcome; a new number is not. Every figure in the candidate must already
  /// appear in the template, so the model can move words around and cannot
  /// invent a saving, a distance or a discount.
  ///
  /// It also refuses a rewrite that drops the sponsored disclosure, because
  /// FR-09 is not a matter of phrasing.
  static bool isFaithful(String template, String candidate, ReasonFacts facts) {
    if (candidate.isEmpty) return false;
    if (candidate.contains('\n')) return false;
    // A rewrite that is much longer than the template has stopped rephrasing
    // and started writing copy.
    if (candidate.length > template.length * 1.6 + 24) return false;
    // A leaked placeholder means the model edited the token, and the name would
    // not go back in.
    if (facts.pocketName != null &&
        template.contains(pocketToken) &&
        !candidate.contains(pocketToken)) {
      return false;
    }
    if (facts.isSponsored &&
        !candidate.toLowerCase().contains('sponsor')) {
      return false;
    }

    final allowed = _numbersIn(template);
    for (final number in _numbersIn(candidate)) {
      if (!allowed.contains(number)) return false;
    }
    return true;
  }
}

/// Every number in a sentence, normalised.
///
/// `R4,20`, `4.20` and `4,20` are the same figure; `1,2 km` and `600 m` are
/// not, so `600` counts as its own number and a rewrite cannot convert units
/// and slip a new one past. Grouping spaces are removed so `R2 340,50` is one
/// number rather than two.
Set<String> _numbersIn(String sentence) {
  final withoutGrouping =
      sentence.replaceAll(RegExp(r'(?<=\d)[\u0020\u00A0](?=\d{3}\b)'), '');
  return RegExp(r'\d+(?:[.,]\d+)?')
      .allMatches(withoutGrouping)
      .map((m) => m.group(0)!.replaceAll('.', ','))
      .toSet();
}
