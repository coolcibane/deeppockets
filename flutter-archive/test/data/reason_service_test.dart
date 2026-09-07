import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/data/services/reason_service.dart';
import 'package:deep_pockets/domain/models/pocket.dart';
import 'package:deep_pockets/domain/rules/recommendation.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/offer_fixtures.dart';
import '../fixtures/pocket_fixtures.dart';

/// T-327 .. T-366 — reason strings (Step 5, FR-06, FR-09, NFR-05).
///
/// The template path is tested as the product it is, not as a fallback: every
/// sentence a student can see is asserted here in full, because a reason string
/// that is nearly right is a reason string that misleads.
void main() {
  /// The rice comparison, ranked, with the offer under test first.
  ///
  /// R36,80 for 2 kg is R18,40 per kg; R113,00 for 5 kg is R22,60 per kg. The
  /// gap is exactly R4,20, which is the brief's own example.
  ({RankedOffer subject, RankedOffer rival, List<RankedOffer> field}) field({
    Pocket? pocket,
    PurchaseAffinity affinity = PurchaseAffinity.none,
    bool sponsored = false,
  }) {
    final ranked = rankOffers(
      offers: [
        OfferBuilder.named('Tastic Parboiled Rice 2kg', productId: 'prod-tastic')
            .id('price-tastic')
            .brand('Tastic')
            .at('ret-shoprite', name: 'Shoprite')
            .kmFromCampus(1.2)
            .rands(36.80)
            .sponsored(sponsored)
            .build(),
        OfferBuilder.named('Spekko Long Grain Rice 5kg', productId: 'prod-spekko')
            .id('price-spekko')
            .brand('Spekko')
            .at('ret-checkers', name: 'Checkers')
            .kmFromCampus(0.5)
            .rands(113)
            .build(),
      ],
      pocket: pocket,
      affinity: affinity,
    );
    return (
      subject: ranked.firstWhere((r) => r.offer.productId == 'prod-tastic'),
      rival: ranked.firstWhere((r) => r.offer.productId == 'prod-spekko'),
      field: ranked,
    );
  }

  const service = ReasonService();

  group('the sentence a card shows', () {
    test('T-327 the brief\'s own example, exactly', () {
      final f = field();

      expect(
        service.reasonFor(f.subject, field: f.field),
        'R4,20 per kg cheaper than the Checkers option, 1,2 km away.',
      );
    });

    test('T-328 the comparison is against the runner-up, not the field', () {
      // Three offers, and the sentence still names one: the option the student
      // would otherwise have taken. A sentence that lists everything it beat is
      // a table, not a reason.
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'best')
            .id('a')
            .at('ret-a', name: 'Shoprite')
            .kmFromCampus(2)
            .rands(36.80)
            .build(),
        OfferBuilder.named('Rice 5kg', productId: 'mid')
            .id('b')
            .at('ret-b', name: 'Checkers')
            .kmFromCampus(1)
            .rands(113)
            .build(),
        OfferBuilder.named('Rice 1kg', productId: 'worst')
            .id('c')
            .at('ret-c', name: 'Pick n Pay')
            .kmFromCampus(1)
            .rands(40)
            .build(),
      ]);

      final reason = service.reasonFor(ranked.first, field: ranked);
      expect(reason, contains('the Checkers option'));
      expect(reason, isNot(contains('Pick n Pay')));
    });

    test('T-329 an offer that is not the cheapest says what it is dearer than',
        () {
      final f = field();

      expect(
        service.reasonFor(f.rival, field: f.field),
        'R22,60 per kg, R4,20 per kg more than the Shoprite option, '
        '500 m away, the nearest here.',
      );
    });

    test('T-330 the same price per kilogram is not a reason', () {
      // Two shops at R18,40 per kg. There is no saving to report, so the
      // sentence reports the price rather than inventing a comparison.
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'a')
            .id('a')
            .at('ret-a', name: 'Shoprite')
            .kmFromCampus(1)
            .rands(36.80)
            .build(),
        OfferBuilder.named('Rice 5kg', productId: 'b')
            .id('b')
            .at('ret-b', name: 'Checkers')
            .kmFromCampus(2)
            .rands(92)
            .build(),
      ]);

      expect(
        service.reasonFor(ranked.first, field: ranked),
        'R18,40 per kg, 1,0 km away, the nearest here.',
      );
    });

    test('T-331 an offer with nothing to compare against states its price', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'alone')
            .id('alone')
            .kmFromCampus(3)
            .rands(36.80)
            .build(),
      ]);

      expect(
        service.reasonFor(ranked.single, field: ranked),
        'R18,40 per kg, 3,0 km away.',
      );
    });

    test('T-332 no parseable pack size says so rather than guessing one', () {
      // The parser returning null is correct behaviour, and the sentence has to
      // carry that through: a student who sees no comparison should be told
      // there was none to make.
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Fresh Bananas Bunch', productId: 'banana')
            .id('banana')
            .kmFromCampus(0.4)
            .rands(32)
            .build(),
      ]);

      expect(
        service.reasonFor(ranked.single, field: ranked),
        'R32,00, with no pack size to compare, 400 m away.',
      );
    });

    test('T-333 rand per kilogram is never compared with rand per litre', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'kg')
            .id('kg')
            .at('ret-a', name: 'Shoprite')
            .kmFromCampus(1)
            .rands(36.80)
            .build(),
        OfferBuilder.named('Sunflower Oil 2L', productId: 'litre')
            .id('litre')
            .at('ret-b', name: 'Checkers')
            .kmFromCampus(2)
            .rands(80)
            .build(),
      ]);

      final rice = ranked.firstWhere((r) => r.offer.productId == 'kg');
      // Nothing else is priced per kilogram, so there is no comparison to draw
      // and the sentence draws none.
      expect(service.reasonFor(rice, field: ranked), isNot(contains('than')));
    });

    test('T-334 a comparison on the same shelf is named by product', () {
      // Both offers are at Shoprite, so "the Shoprite option" would tell the
      // student nothing about which one.
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Tastic Rice 2kg', productId: 'a')
            .id('a')
            .at('ret-shoprite', name: 'Shoprite')
            .kmFromCampus(1)
            .rands(36.80)
            .build(),
        OfferBuilder.named('Spekko Rice 5kg', productId: 'b')
            .id('b')
            .at('ret-shoprite', name: 'Shoprite')
            .kmFromCampus(1)
            .rands(113)
            .build(),
      ]);

      expect(
        service.reasonFor(ranked.first, field: ranked),
        contains('cheaper than the Spekko Rice 5kg'),
      );
    });
  });

  group('what it does to the pocket', () {
    Pocket groceries({int allocated = 1400, int spent = 880}) =>
        PocketBuilder.named('Groceries')
            .essential()
            .allocatedRands(allocated)
            .spentRands(spent)
            .build();

    test('T-335 a comfortable fit says what is left afterwards', () {
      final f = field(pocket: groceries());

      expect(
        service.reasonFor(f.subject, field: f.field, pocket: groceries()),
        'R4,20 per kg cheaper than the Checkers option, '
        'leaves R483 in Groceries, 1,2 km away.',
      );
    });

    test('T-336 a purchase that takes the pocket to its limit says so', () {
      // R520 left, R113 of it spent here would leave R407 — comfortable. R150
      // left is a different sentence: buying the R113 pack leaves R37, under a
      // tenth of the pocket, which is the acute band FR-05 defines.
      final pocket = groceries(allocated: 500, spent: 350);
      final f = field(pocket: pocket);

      expect(
        service.reasonFor(f.rival, field: f.field, pocket: pocket),
        contains('leaves Groceries at its limit'),
      );
    });

    test('T-337 an offer the pocket cannot cover says by how much', () {
      final pocket = groceries(allocated: 500, spent: 420);
      final f = field(pocket: pocket);

      expect(
        service.reasonFor(f.rival, field: f.field, pocket: pocket),
        contains('R33,00 more than Groceries has left'),
      );
    });

    test('T-338 no pocket means no budget clause', () {
      final f = field();
      final reason = service.reasonFor(f.subject, field: f.field);

      expect(reason, isNot(contains('leaves')));
      expect(reason, isNot(contains('Groceries')));
    });
  });

  group('distance and familiarity', () {
    test('T-339 the nearest offer is called out as the nearest', () {
      final f = field();
      expect(
        service.reasonFor(f.rival, field: f.field),
        contains('the nearest here'),
      );
      expect(
        service.reasonFor(f.subject, field: f.field),
        isNot(contains('the nearest')),
      );
    });

    test('T-340 under a kilometre reads in metres', () {
      // "500 m" is walkable in a way "0,5 km" does not feel, and the sentence
      // uses the same formatter the shop screen does.
      final f = field();
      expect(service.reasonFor(f.rival, field: f.field), contains('500 m away'));
    });

    test('T-341 a familiar brand is mentioned last, and modestly', () {
      final f = field(
        affinity: const PurchaseAffinity(brands: {'Tastic'}),
      );

      // Two price clauses are not in play here, so history gets the third slot.
      expect(
        service.reasonFor(f.subject, field: f.field),
        'R4,20 per kg cheaper than the Checkers option, 1,2 km away, '
        'the Tastic you usually buy.',
      );
    });

    test('T-342 a sentence carries at most three reasons', () {
      // Everything at once: cheaper, in budget, near, familiar. The sentence
      // still stops at three, because one nobody reads is worth nothing.
      final pocket = PocketBuilder.named('Groceries')
          .allocatedRands(1400)
          .spentRands(880)
          .build();
      final f = field(
        pocket: pocket,
        affinity: const PurchaseAffinity(brands: {'Tastic'}),
      );

      final reason = service.reasonFor(
        f.subject,
        field: f.field,
        pocket: pocket,
      );

      expect(', '.allMatches(reason).length, 2);
      expect(reason, isNot(contains('usually buy')));
    });
  });

  group('FR-09 and stock, said out loud', () {
    test('T-343 a sponsored listing says it is sponsored', () {
      final f = field(sponsored: true);

      expect(
        service.reasonFor(f.subject, field: f.field),
        'Sponsored, so ranked down: R4,20 per kg cheaper than the Checkers '
        'option, 1,2 km away.',
      );
    });

    test('T-344 an out-of-stock offer leads with that', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'gone')
            .id('gone')
            .at('ret-boxer', name: 'Boxer')
            .kmFromCampus(2)
            .rands(36.80)
            .outOfStock()
            .build(),
      ]);

      expect(
        service.reasonFor(ranked.single, field: ranked),
        'Out of stock at Boxer: R18,40 per kg, 2,0 km away.',
      );
    });

    test('T-345 both facts survive together', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'gone')
            .id('gone')
            .at('ret-boxer', name: 'Boxer')
            .kmFromCampus(2)
            .rands(36.80)
            .outOfStock()
            .sponsored()
            .build(),
      ]);

      final reason = service.reasonFor(ranked.single, field: ranked);
      expect(reason, startsWith('Out of stock at Boxer, and sponsored, '
          'so ranked down: '));
    });
  });

  group('cheaper alternatives', () {
    test('T-346 an alternative names the saving and what it replaces', () {
      final current = OfferBuilder.named('Spekko Long Grain Rice 5kg')
          .id('current')
          .at('ret-checkers', name: 'Checkers')
          .kmFromCampus(0.5)
          .rands(113)
          .build();

      final alternatives = findCheaperAlternatives(
        current: current,
        candidates: [
          OfferBuilder.named('Tastic Parboiled Rice 2kg', productId: 'tastic')
              .id('alt')
              .at('ret-shoprite', name: 'Shoprite')
              .kmFromCampus(1.2)
              .rands(36.80)
              .build(),
        ],
      );

      expect(
        alternativeReason(current: current, alternative: alternatives.single),
        'R4,20 per kg less than the Spekko Long Grain Rice 5kg at Checkers, '
        '1,2 km away.',
      );
    });

    test('T-347 there is no sentence across two different units', () {
      final oil =
          OfferBuilder.named('Sunflower Oil 2L').id('oil').rands(80).build();
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg').id('rice').rands(36.80).build(),
      ]);

      // "Cheaper" is meaningless between rand per litre and rand per kilogram,
      // and saying nothing is the only honest answer.
      expect(
        alternativeReason(current: oil, alternative: ranked.single),
        isNull,
      );
    });
  });

  group('the facts behind the sentence', () {
    test('T-348 the model prompt carries no pocket name and no coordinates',
        () {
      // NFR-05. What crosses the network is a product, a shop, two prices and a
      // distance — nothing that says who is asking.
      final pocket = PocketBuilder.named("Mom's money")
          .allocatedRands(1400)
          .spentRands(880)
          .build();
      final f = field(pocket: pocket);
      final facts = factsFor(f.subject, field: f.field, pocket: pocket);

      expect(facts.pocketName, "Mom's money");
      final json = facts.toPromptJson().toString();
      expect(json, isNot(contains("Mom's money")));
      expect(json, isNot(contains('29.8')));
      expect(json, contains('R18,40 per kg'));
    });

    test('T-349 the facts come from the ranking, not from a second pass', () {
      final f = field(affinity: const PurchaseAffinity(brands: {'Tastic'}));
      final facts = factsFor(f.subject, field: f.field);

      expect(facts.isCheapestPerUnit, isTrue);
      expect(facts.unitPriceGap, const Money(420));
      expect(facts.comparatorLabel, 'the Checkers option');
      expect(facts.isFamiliar, isTrue,
          reason: 'derived from the history score the ranking already found');
      expect(facts.distanceKm, closeTo(1.2, 0.01));
    });
  });

  group('the optional rewrite', () {
    test('T-350 with no rewriter the enriched sentence is the template',
        () async {
      final f = field();
      expect(
        await service.enrichedReasonFor(f.subject, field: f.field),
        service.reasonFor(f.subject, field: f.field),
      );
    });

    test('T-351 a faithful rewrite is used', () async {
      final f = field();
      const rewritten =
          'Cheaper by R4,20 per kg than Checkers, and just 1,2 km away.';
      final enriched = await const ReasonService(
        rewriter: _FakeRewriter(rewritten),
      ).enrichedReasonFor(f.subject, field: f.field);

      expect(enriched, rewritten);
    });

    test('T-352 a rewriter that throws falls back to the template', () async {
      final f = field();
      final enriched = await const ReasonService(rewriter: _ThrowingRewriter())
          .enrichedReasonFor(f.subject, field: f.field);

      expect(enriched, service.reasonFor(f.subject, field: f.field));
    });

    test('T-353 a rewriter that hangs falls back once the budget is spent',
        () async {
      final f = field();
      final started = DateTime.now();
      final enriched = const ReasonService(
        rewriter: _HangingRewriter(),
        timeout: Duration(milliseconds: 20),
      ).enrichedReasonFor(f.subject, field: f.field);

      expect(await enriched, service.reasonFor(f.subject, field: f.field));
      // The point is that it returns at all: the results list is never held up
      // by a call that is only ever an improvement.
      expect(DateTime.now().difference(started).inSeconds, lessThan(2));
    });

    test('T-354 the real budget is the brief\'s two seconds', () {
      expect(ReasonService.defaultTimeout, const Duration(seconds: 2));
      expect(const ReasonService().timeout, ReasonService.defaultTimeout);
    });

    test('T-355 a rewrite that invents a number is rejected', () async {
      final f = field();
      // "30% off" is a fact the ranking never established. This is the guard
      // that makes the model path safe to ship: a prompt is a request, a check
      // is a guarantee.
      final enriched = await const ReasonService(
        rewriter: _FakeRewriter(
          'R4,20 per kg cheaper than Checkers, 1,2 km away, 30% off.',
        ),
      ).enrichedReasonFor(f.subject, field: f.field);

      expect(enriched, service.reasonFor(f.subject, field: f.field));
    });

    test('T-356 a rewrite that drops the sponsored disclosure is rejected',
        () async {
      final f = field(sponsored: true);
      final enriched = await const ReasonService(
        rewriter: _FakeRewriter(
          'R4,20 per kg cheaper than the Checkers option, 1,2 km away.',
        ),
      ).enrichedReasonFor(f.subject, field: f.field);

      // FR-09 is not a matter of phrasing.
      expect(enriched, startsWith('Sponsored, so ranked down:'));
    });

    test('T-357 a rewrite that has grown into copy is rejected', () async {
      final f = field();
      final enriched = await const ReasonService(
        rewriter: _FakeRewriter(
          'Great news for smart shoppers everywhere! This excellent option is '
          'R4,20 per kg cheaper than the Checkers option and it is only 1,2 km '
          'away from where you are standing right now, so hurry along.',
        ),
      ).enrichedReasonFor(f.subject, field: f.field);

      expect(enriched, service.reasonFor(f.subject, field: f.field));
    });

    test('T-358 the pocket name is replaced before the sentence leaves, and put '
        'back after', () async {
      final pocket = PocketBuilder.named("Mom's money")
          .allocatedRands(1400)
          .spentRands(880)
          .build();
      final f = field(pocket: pocket);
      final spy = _SpyRewriter('R4,20 per kg cheaper, leaves R483 in {pocket}.');

      final enriched = await ReasonService(rewriter: spy)
          .enrichedReasonFor(f.subject, field: f.field, pocket: pocket);

      expect(spy.sawTemplate, isNot(contains("Mom's money")));
      expect(spy.sawTemplate, contains('{pocket}'));
      expect(enriched, 'R4,20 per kg cheaper, leaves R483 in Mom\'s money.');
    });

    test('T-359 a rewrite that loses the placeholder is rejected', () async {
      final pocket = PocketBuilder.named("Mom's money")
          .allocatedRands(1400)
          .spentRands(880)
          .build();
      final f = field(pocket: pocket);
      final enriched = await const ReasonService(
        rewriter: _FakeRewriter('R4,20 per kg cheaper, leaves R483 in savings.'),
      ).enrichedReasonFor(f.subject, field: f.field, pocket: pocket);

      // Without the token the name cannot go back, and the sentence would name
      // the wrong pocket.
      expect(enriched, contains("Mom's money"));
    });

    test('T-360 an empty or blank answer falls back', () async {
      final f = field();
      for (final answer in ['', '   ', null]) {
        final enriched = await ReasonService(rewriter: _FakeRewriter(answer))
            .enrichedReasonFor(f.subject, field: f.field);
        expect(enriched, service.reasonFor(f.subject, field: f.field));
      }
    });

    test('T-361 a number written the other way round is still the same number',
        () async {
      final f = field();
      // A model that writes 4.20 for R4,20 has not invented anything, and
      // rejecting it would throw away good rewrites over punctuation.
      const rewritten = 'Cheaper by 4.20 per kg than Checkers, 1.2 km away.';
      final enriched = await const ReasonService(
        rewriter: _FakeRewriter(rewritten),
      ).enrichedReasonFor(f.subject, field: f.field);

      expect(enriched, rewritten);
    });

    test('T-362 a number that is nearly right is still wrong', () async {
      final f = field();
      final enriched = await const ReasonService(
        rewriter: _FakeRewriter(
          'R4,21 per kg cheaper than the Checkers option, 1,2 km away.',
        ),
      ).enrichedReasonFor(f.subject, field: f.field);

      expect(enriched, service.reasonFor(f.subject, field: f.field));
    });

    test('T-363 a grouped thousand is one number, not two', () {
      // R2 340,50 must not read as "2" and "340,50", or a rewrite that says
      // R2 340,50 would look like it invented a 2.
      const facts = ReasonFacts(
        productName: 'Bulk order',
        retailerName: 'Boxer',
        price: Money(234050),
      );
      expect(
        ReasonService.isFaithful(
          'R2 340,50 for the lot.',
          'The lot costs R2 340,50.',
          facts,
        ),
        isTrue,
      );
      expect(
        ReasonService.isFaithful(
          'R2 340,50 for the lot.',
          'The lot costs R2 340,50, down from R2 999,00.',
          facts,
        ),
        isFalse,
      );
    });
  });
}

class _FakeRewriter implements ReasonRewriter {
  const _FakeRewriter(this.answer);

  final String? answer;

  @override
  Future<String?> rewrite(ReasonFacts facts, String template) async => answer;
}

class _ThrowingRewriter implements ReasonRewriter {
  const _ThrowingRewriter();

  @override
  Future<String?> rewrite(ReasonFacts facts, String template) async =>
      throw StateError('no network');
}

class _HangingRewriter implements ReasonRewriter {
  const _HangingRewriter();

  @override
  Future<String?> rewrite(ReasonFacts facts, String template) =>
      Future.delayed(const Duration(seconds: 30), () => 'too late');
}

class _SpyRewriter implements ReasonRewriter {
  _SpyRewriter(this.answer);

  final String answer;
  late String sawTemplate;

  @override
  Future<String?> rewrite(ReasonFacts facts, String template) async {
    sawTemplate = template;
    return answer;
  }
}
