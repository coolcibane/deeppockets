import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/rules/recommendation.dart';
import 'package:flutter_test/flutter_test.dart';

import '../fixtures/offer_fixtures.dart';
import '../fixtures/pocket_fixtures.dart';

/// T-256 .. T-280 — ranking (Step 4, FR-06, FR-09).
void main() {
  group('unit price dominates', () {
    test('T-256 the cheapest per kilogram wins, not the cheapest shelf price',
        () {
      // The whole feature in one test. R99,99 for 5 kg is R20,00 per kg;
      // R24,99 for 1 kg is R24,99 per kg. The shelf price says the opposite.
      final ranked = rankOffers(offers: riceOffers());

      expect(ranked.first.offer.name, 'Tastic Parboiled Rice 2kg');
      expect(ranked.first.offer.unitPrice!.label, 'R18,40 per kg');
      expect(ranked.last.offer.name, 'House Brand Rice 1kg');
    });

    test('T-257 unit price carries half the score', () {
      expect(RankingWeights.unitPrice, 0.50);
      // The four weights are a policy, and they add up.
      expect(
        RankingWeights.unitPrice +
            RankingWeights.budgetFit +
            RankingWeights.distance +
            RankingWeights.history,
        closeTo(1.0, 1e-9),
      );
    });

    test('T-258 an offer with no comparable unit price sits mid-field', () {
      final ranked = rankOffers(offers: [
        ...riceOffers(),
        OfferBuilder.named('Fresh Bananas Bunch', productId: 'prod-banana')
            .rands(32)
            .kmFromCampus(0.5)
            .build(),
      ]);

      final banana =
          ranked.firstWhere((r) => r.offer.productId == 'prod-banana');
      // Unranked is not the same as bad: burying every loose banana under
      // every bag of rice would be its own kind of wrong.
      expect(banana.unitPriceScore, 0.5);
    });

    test('T-259 rand per kilogram is never scored against rand per litre', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'kg-cheap').rands(30).build(),
        OfferBuilder.named('Rice 2kg', productId: 'kg-dear').rands(90).build(),
        OfferBuilder.named('Oil 2L', productId: 'l-only').rands(200).build(),
      ]);

      // The only litre offer is the cheapest litre offer, so it scores 1 on
      // unit price despite being the dearest thing in the list.
      final oil = ranked.firstWhere((r) => r.offer.productId == 'l-only');
      expect(oil.unitPriceScore, 1.0);
    });
  });

  group('FR-09 — sponsored listings rank down', () {
    test('T-260 a sponsored offer loses to an identical unsponsored one', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'paid')
            .id('price-paid')
            .rands(36.80)
            .sponsored()
            .build(),
        OfferBuilder.named('Rice 2kg', productId: 'free')
            .id('price-free')
            .rands(36.80)
            .build(),
      ]);

      expect(ranked.first.offer.productId, 'free');
      expect(ranked.last.isSponsored, isTrue);
      // Demoted by a stated multiplier, not by a nudge.
      expect(
        ranked.last.score,
        closeTo(ranked.first.score * RankingWeights.sponsoredMultiplier, 1e-9),
      );
    });

    test('T-261 sponsorship cannot be bought back with a better price', () {
      // A paid listing that is genuinely a bit cheaper still ranks below the
      // honest one. This is the design position, and it has to be visible.
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'paid')
            .id('a')
            .rands(34.00)
            .sponsored()
            .build(),
        OfferBuilder.named('Rice 2kg', productId: 'free')
            .id('b')
            .rands(36.80)
            .build(),
      ]);

      expect(ranked.first.offer.productId, 'free');
    });

    test('T-262 a sponsored offer is demoted, never hidden', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 5kg', productId: 'paid')
            .id('a')
            .rands(60)
            .sponsored()
            .build(),
        OfferBuilder.named('Rice 1kg', productId: 'free').id('b').rands(40).build(),
      ]);

      // Still in the list, because a student looking for the cheapest option
      // should see it when it genuinely is cheapest.
      expect(ranked, hasLength(2));
      expect(ranked.first.offer.productId, 'paid',
          reason: 'R12/kg against R40/kg is cheap enough to survive the '
              'demotion, and hiding it would be dishonest the other way');
    });

    test('T-263 the demotion is applied last, after everything else', () {
      final plain = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'x').id('a').rands(50).build(),
      ]).first;
      final paid = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'x')
            .id('a')
            .rands(50)
            .sponsored()
            .build(),
      ]).first;

      expect(paid.score, closeTo(plain.score * 0.55, 1e-9));
    });
  });

  group('budget fit', () {
    test('T-264 something that fits the pocket ranks above something that does not',
        () {
      final pocket = PocketBuilder.named('Groceries')
          .allocatedRands(500)
          .spentRands(450) // R50 left
          .build();

      final ranked = rankOffers(
        offers: [
          OfferBuilder.named('Rice 2kg', productId: 'affordable')
              .id('a')
              .rands(40)
              .build(),
          OfferBuilder.named('Rice 5kg', productId: 'unaffordable')
              .id('b')
              .rands(120)
              .build(),
        ],
        pocket: pocket,
      );

      final affordable =
          ranked.firstWhere((r) => r.offer.productId == 'affordable');
      final unaffordable =
          ranked.firstWhere((r) => r.offer.productId == 'unaffordable');

      expect(affordable.budgetScore, greaterThan(unaffordable.budgetScore));
      expect(unaffordable.exceedsPocket, isTrue);
    });

    test('T-265 a purchase that would push the pocket acute is penalised', () {
      final pocket = PocketBuilder.named('Groceries')
          .essential()
          .allocatedRands(500)
          .spentRands(400) // R100 left of R500
          .build();

      final ranked = rankOffers(
        offers: [
          // R95 leaves R5 of R500 — one percent, deep in the acute band.
          OfferBuilder.named('Rice 5kg', productId: 'big').id('a').rands(95).build(),
        ],
        pocket: pocket,
      );

      expect(ranked.first.pushesPocketAcute, isTrue);
      // Penalised, not hidden: the student may have a good reason, and the
      // app's job is to say what it costs.
      expect(ranked, hasLength(1));
    });

    test('T-266 with no pocket, the budget weight goes to unit price', () {
      final withoutPocket = rankOffers(offers: riceOffers());
      // Still ranks, and still ranks on price per kilogram.
      expect(withoutPocket.first.offer.name, 'Tastic Parboiled Rice 2kg');
      expect(withoutPocket.first.budgetScore, 0.5);
    });

    test('T-267 a near miss scores above a wild miss', () {
      final pocket = PocketBuilder.named('Groceries')
          .allocatedRands(200)
          .spentRands(100) // R100 left
          .build();

      final ranked = rankOffers(
        offers: [
          OfferBuilder.named('Rice 2kg', productId: 'near').id('a').rands(105).build(),
          OfferBuilder.named('Rice 2kg', productId: 'far').id('b').rands(400).build(),
        ],
        pocket: pocket,
      );

      final near = ranked.firstWhere((r) => r.offer.productId == 'near');
      final far = ranked.firstWhere((r) => r.offer.productId == 'far');
      expect(near.budgetScore, greaterThan(far.budgetScore));
      expect(far.budgetScore, 0);
    });
  });

  group('distance', () {
    test('T-268 nearer scores better', () {
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'near')
            .id('a')
            .rands(50)
            .kmFromCampus(0.5)
            .build(),
        OfferBuilder.named('Rice 2kg', productId: 'far')
            .id('b')
            .rands(50)
            .kmFromCampus(20)
            .build(),
      ]);

      expect(ranked.first.offer.productId, 'near');
      expect(
        ranked.first.distanceScore,
        greaterThan(ranked.last.distanceScore),
      );
    });

    test('T-269 the penalty is soft, not a cliff', () {
      // A shop one metre further away must not behave completely differently
      // from one a metre nearer.
      final a = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg').id('a').kmFromCampus(9.99).build(),
      ]).first;
      final b = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg').id('a').kmFromCampus(10.01).build(),
      ]).first;

      expect((a.distanceScore - b.distanceScore).abs(), lessThan(0.01));
    });

    test('T-270 distance never outweighs unit price', () {
      // The tuckshop next door at twice the price per kilogram must not win.
      final ranked = rankOffers(offers: [
        OfferBuilder.named('Rice 2kg', productId: 'tuckshop')
            .id('a')
            .rands(80)
            .kmFromCampus(0.1)
            .build(),
        OfferBuilder.named('Rice 2kg', productId: 'chain')
            .id('b')
            .rands(40)
            .kmFromCampus(3)
            .build(),
      ]);

      expect(ranked.first.offer.productId, 'chain');
    });
  });

  group('purchase history', () {
    test('T-271 a familiar brand gets a lift', () {
      final offers = [
        OfferBuilder.named('Tastic Rice 2kg', productId: 'known')
            .id('a')
            .brand('Tastic')
            .rands(50)
            .build(),
        OfferBuilder.named('Spekko Rice 2kg', productId: 'new')
            .id('b')
            .brand('Spekko')
            .rands(50)
            .build(),
      ];

      final neutral = rankOffers(offers: offers);
      final withHistory = rankOffers(
        offers: offers,
        affinity: const PurchaseAffinity(brands: {'Tastic'}),
      );

      // Identical on price and distance, so without history the two tie and
      // the stable tie-break on price id decides.
      expect(neutral.first.offer.priceId, 'a');
      expect(withHistory.first.offer.productId, 'known');
      expect(
        withHistory.first.historyScore,
        greaterThan(withHistory.last.historyScore),
      );
    });

    test('T-272 the lift is modest, and cannot beat a real price difference',
        () {
      // The point of the app is to break expensive habits, not entrench them.
      expect(RankingWeights.history, 0.10);

      final ranked = rankOffers(
        offers: [
          OfferBuilder.named('Familiar Rice 2kg', productId: 'known')
              .id('a')
              .brand('Tastic')
              .rands(80)
              .build(),
          OfferBuilder.named('Unfamiliar Rice 2kg', productId: 'new')
              .id('b')
              .brand('Spekko')
              .rands(40)
              .build(),
        ],
        affinity: const PurchaseAffinity(brands: {'Tastic'}),
      );

      expect(ranked.first.offer.productId, 'new');
    });

    test('T-273 no history means no history term', () {
      final ranked = rankOffers(offers: riceOffers());
      expect(ranked.every((r) => r.historyScore == 0), isTrue);
    });
  });

  group('determinism', () {
    test('T-274 the same input always ranks the same way', () {
      final a = rankOffers(offers: riceOffers()).map((r) => r.offer.priceId);
      final b = rankOffers(offers: riceOffers()).map((r) => r.offer.priceId);
      expect(a, b);
    });

    test('T-275 ties break stably', () {
      final offers = [
        OfferBuilder.named('Rice 2kg', productId: 'x').id('price-b').rands(50).build(),
        OfferBuilder.named('Rice 2kg', productId: 'y').id('price-a').rands(50).build(),
      ];
      expect(
        rankOffers(offers: offers).map((r) => r.offer.priceId),
        ['price-a', 'price-b'],
      );
    });

    test('T-276 an empty list ranks to an empty list', () {
      expect(rankOffers(offers: const []), isEmpty);
    });
  });

  group('findCheaperAlternatives', () {
    test('T-277 finds the same category at a lower unit price', () {
      final current = OfferBuilder.named('House Brand Rice 1kg', productId: 'cur')
          .id('cur')
          .rands(24.99)
          .build();

      final alternatives = findCheaperAlternatives(
        current: current,
        candidates: riceOffers(),
      );

      expect(alternatives, isNotEmpty);
      // Every alternative really is cheaper per kilogram.
      for (final alternative in alternatives) {
        expect(
          alternative.offer.unitPrice!.amount < current.unitPrice!.amount,
          isTrue,
        );
      }
    });

    test('T-278 never suggests a different unit as an alternative', () {
      final current =
          OfferBuilder.named('Rice 2kg', productId: 'cur').id('cur').rands(90).build();

      final alternatives = findCheaperAlternatives(
        current: current,
        candidates: [
          // Cheaper per litre, but litres and kilograms do not compare.
          OfferBuilder.named('Oil 2L', productId: 'oil').id('oil').rands(20).build(),
        ],
      );

      expect(alternatives, isEmpty);
    });

    test('T-279 respects the radius and stock', () {
      final current = OfferBuilder.named('Rice 1kg', productId: 'cur')
          .id('cur')
          .rands(40)
          .build();

      final alternatives = findCheaperAlternatives(
        current: current,
        candidates: [
          OfferBuilder.named('Rice 5kg', productId: 'far')
              .id('far')
              .rands(60)
              .kmFromCampus(40)
              .build(),
          OfferBuilder.named('Rice 5kg', productId: 'gone')
              .id('gone')
              .rands(60)
              .outOfStock()
              .build(),
        ],
      );

      expect(alternatives, isEmpty);
    });

    test('T-280 an unrankable product has no alternatives', () {
      final banana = OfferBuilder.named('Fresh Bananas Bunch').rands(32).build();
      expect(
        findCheaperAlternatives(current: banana, candidates: riceOffers()),
        isEmpty,
      );
    });

    test('T-281 the saving is only reported within one unit', () {
      final cheap = OfferBuilder.named('Rice 5kg').id('a').rands(99.99).build();
      final dear = OfferBuilder.named('Rice 1kg').id('b').rands(24.99).build();
      final oil = OfferBuilder.named('Oil 2L').id('c').rands(20).build();

      expect(unitPriceSaving(cheap, dear), Money(499));
      expect(unitPriceSaving(dear, cheap), isNull, reason: 'not a saving');
      expect(unitPriceSaving(cheap, oil), isNull, reason: 'different units');
    });
  });
}
