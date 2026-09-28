import { describe, it, expect } from 'vitest';
import { Money } from '../money';
import { OfferBuilder, riceOffers } from '../testing/offerFixtures';
import { PocketBuilder } from '../testing/pocketFixtures';
import {
  PurchaseAffinity,
  RankingWeights,
  findCheaperAlternatives,
  rankOffers,
  unitPriceSaving,
} from './recommendation';

/** T-256 .. T-281 — ranking (Step 4, FR-06, FR-09). */

describe('unit price dominates', () => {
  it('T-256 the cheapest per kilogram wins, not the cheapest shelf price', () => {
    // The whole feature in one test. R99,99 for 5 kg is R20,00 per kg;
    // R24,99 for 1 kg is R24,99 per kg. The shelf price says the opposite.
    const ranked = rankOffers({ offers: riceOffers() });

    expect(ranked[0].offer.name).toBe('Tastic Parboiled Rice 2kg');
    expect(ranked[0].offer.unitPrice!.label).toBe('R18,40 per kg');
    expect(ranked[ranked.length - 1].offer.name).toBe('House Brand Rice 1kg');
  });

  it('T-257 unit price carries half the score', () => {
    expect(RankingWeights.unitPrice).toBe(0.5);
    // The four weights are a policy, and they add up.
    expect(
      Math.abs(
        RankingWeights.unitPrice +
          RankingWeights.budgetFit +
          RankingWeights.distance +
          RankingWeights.history -
          1.0
      )
    ).toBeLessThanOrEqual(1e-9);
  });

  it('T-258 an offer with no comparable unit price sits mid-field', () => {
    const ranked = rankOffers({
      offers: [
        ...riceOffers(),
        OfferBuilder.named('Fresh Bananas Bunch', { productId: 'prod-banana' })
          .rands(32)
          .kmFromCampus(0.5)
          .build(),
      ],
    });

    const banana = ranked.find((r) => r.offer.productId === 'prod-banana')!;
    // Unranked is not the same as bad: burying every loose banana under
    // every bag of rice would be its own kind of wrong.
    expect(banana.unitPriceScore).toBe(0.5);
  });

  it('T-259 rand per kilogram is never scored against rand per litre', () => {
    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'kg-cheap' }).rands(30).build(),
        OfferBuilder.named('Rice 2kg', { productId: 'kg-dear' }).rands(90).build(),
        OfferBuilder.named('Oil 2L', { productId: 'l-only' }).rands(200).build(),
      ],
    });

    // The only litre offer is the cheapest litre offer, so it scores 1 on
    // unit price despite being the dearest thing in the list.
    const oil = ranked.find((r) => r.offer.productId === 'l-only')!;
    expect(oil.unitPriceScore).toBe(1.0);
  });
});

describe('FR-09 — sponsored listings rank down', () => {
  it('T-260 a sponsored offer loses to an identical unsponsored one', () => {
    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'paid' })
          .id('price-paid')
          .rands(36.8)
          .sponsored()
          .build(),
        OfferBuilder.named('Rice 2kg', { productId: 'free' })
          .id('price-free')
          .rands(36.8)
          .build(),
      ],
    });

    expect(ranked[0].offer.productId).toBe('free');
    expect(ranked[ranked.length - 1].isSponsored).toBe(true);
    // Demoted by a stated multiplier, not by a nudge.
    expect(
      Math.abs(
        ranked[ranked.length - 1].score -
          ranked[0].score * RankingWeights.sponsoredMultiplier
      )
    ).toBeLessThanOrEqual(1e-9);
  });

  it('T-261 sponsorship cannot be bought back with a better price', () => {
    // A paid listing that is genuinely a bit cheaper still ranks below the
    // honest one. This is the design position, and it has to be visible.
    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'paid' })
          .id('a')
          .rands(34.0)
          .sponsored()
          .build(),
        OfferBuilder.named('Rice 2kg', { productId: 'free' })
          .id('b')
          .rands(36.8)
          .build(),
      ],
    });

    expect(ranked[0].offer.productId).toBe('free');
  });

  it('T-262 a sponsored offer is demoted, never hidden', () => {
    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 5kg', { productId: 'paid' })
          .id('a')
          .rands(60)
          .sponsored()
          .build(),
        OfferBuilder.named('Rice 1kg', { productId: 'free' })
          .id('b')
          .rands(40)
          .build(),
      ],
    });

    // Still in the list, because a student looking for the cheapest option
    // should see it when it genuinely is cheapest.
    expect(ranked).toHaveLength(2);
    // R12/kg against R40/kg is cheap enough to survive the demotion, and
    // hiding it would be dishonest the other way.
    expect(ranked[0].offer.productId).toBe('paid');
  });

  it('T-263 the demotion is applied last, after everything else', () => {
    const plain = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'x' }).id('a').rands(50).build(),
      ],
    })[0];
    const paid = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'x' })
          .id('a')
          .rands(50)
          .sponsored()
          .build(),
      ],
    })[0];

    expect(Math.abs(paid.score - plain.score * 0.55)).toBeLessThanOrEqual(1e-9);
  });
});

describe('budget fit', () => {
  it('T-264 something that fits the pocket ranks above something that does not', () => {
    const pocket = PocketBuilder.named('Groceries')
      .allocatedRands(500)
      .spentRands(450) // R50 left
      .build();

    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'affordable' })
          .id('a')
          .rands(40)
          .build(),
        OfferBuilder.named('Rice 5kg', { productId: 'unaffordable' })
          .id('b')
          .rands(120)
          .build(),
      ],
      pocket,
    });

    const affordable = ranked.find((r) => r.offer.productId === 'affordable')!;
    const unaffordable = ranked.find(
      (r) => r.offer.productId === 'unaffordable'
    )!;

    expect(affordable.budgetScore).toBeGreaterThan(unaffordable.budgetScore);
    expect(unaffordable.exceedsPocket).toBe(true);
  });

  it('T-265 a purchase that would push the pocket into warning is penalised', () => {
    const pocket = PocketBuilder.named('Groceries')
      .essential()
      .allocatedRands(500)
      .spentRands(400) // R100 left of R500
      .build();

    const ranked = rankOffers({
      offers: [
        // R95 leaves R5 of R500 — one percent, deep in the warning band.
        OfferBuilder.named('Rice 5kg', { productId: 'big' })
          .id('a')
          .rands(95)
          .build(),
      ],
      pocket,
    });

    expect(ranked[0].pushesPocketIntoWarning).toBe(true);
    // Penalised, not hidden: the student may have a good reason, and the
    // app's job is to say what it costs.
    expect(ranked).toHaveLength(1);
  });

  it('T-266 with no pocket, the budget weight goes to unit price', () => {
    const withoutPocket = rankOffers({ offers: riceOffers() });
    // Still ranks, and still ranks on price per kilogram.
    expect(withoutPocket[0].offer.name).toBe('Tastic Parboiled Rice 2kg');
    expect(withoutPocket[0].budgetScore).toBe(0.5);
  });

  it('T-267 a near miss scores above a wild miss', () => {
    const pocket = PocketBuilder.named('Groceries')
      .allocatedRands(200)
      .spentRands(100) // R100 left
      .build();

    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'near' })
          .id('a')
          .rands(105)
          .build(),
        OfferBuilder.named('Rice 2kg', { productId: 'far' })
          .id('b')
          .rands(400)
          .build(),
      ],
      pocket,
    });

    const near = ranked.find((r) => r.offer.productId === 'near')!;
    const far = ranked.find((r) => r.offer.productId === 'far')!;
    expect(near.budgetScore).toBeGreaterThan(far.budgetScore);
    expect(far.budgetScore).toBe(0);
  });
});

describe('distance', () => {
  it('T-268 nearer scores better', () => {
    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'near' })
          .id('a')
          .rands(50)
          .kmFromCampus(0.5)
          .build(),
        OfferBuilder.named('Rice 2kg', { productId: 'far' })
          .id('b')
          .rands(50)
          .kmFromCampus(20)
          .build(),
      ],
    });

    expect(ranked[0].offer.productId).toBe('near');
    expect(ranked[0].distanceScore).toBeGreaterThan(
      ranked[ranked.length - 1].distanceScore
    );
  });

  it('T-269 the penalty is soft, not a cliff', () => {
    // A shop one metre further away must not behave completely differently
    // from one a metre nearer.
    const a = rankOffers({
      offers: [OfferBuilder.named('Rice 2kg').id('a').kmFromCampus(9.99).build()],
    })[0];
    const b = rankOffers({
      offers: [OfferBuilder.named('Rice 2kg').id('a').kmFromCampus(10.01).build()],
    })[0];

    expect(Math.abs(a.distanceScore - b.distanceScore)).toBeLessThan(0.01);
  });

  it('T-270 distance never outweighs unit price', () => {
    // The tuckshop next door at twice the price per kilogram must not win.
    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Rice 2kg', { productId: 'tuckshop' })
          .id('a')
          .rands(80)
          .kmFromCampus(0.1)
          .build(),
        OfferBuilder.named('Rice 2kg', { productId: 'chain' })
          .id('b')
          .rands(40)
          .kmFromCampus(3)
          .build(),
      ],
    });

    expect(ranked[0].offer.productId).toBe('chain');
  });
});

describe('purchase history', () => {
  it('T-271 a familiar brand gets a lift', () => {
    const offers = [
      OfferBuilder.named('Tastic Rice 2kg', { productId: 'known' })
        .id('a')
        .brand('Tastic')
        .rands(50)
        .build(),
      OfferBuilder.named('Spekko Rice 2kg', { productId: 'new' })
        .id('b')
        .brand('Spekko')
        .rands(50)
        .build(),
    ];

    const neutral = rankOffers({ offers });
    const withHistory = rankOffers({
      offers,
      affinity: new PurchaseAffinity({ brands: new Set(['Tastic']) }),
    });

    // Identical on price and distance, so without history the two tie and
    // the stable tie-break on price id decides.
    expect(neutral[0].offer.priceId).toBe('a');
    expect(withHistory[0].offer.productId).toBe('known');
    expect(withHistory[0].historyScore).toBeGreaterThan(
      withHistory[withHistory.length - 1].historyScore
    );
  });

  it('T-272 the lift is modest, and cannot beat a real price difference', () => {
    // The point of the app is to break expensive habits, not entrench them.
    expect(RankingWeights.history).toBe(0.1);

    const ranked = rankOffers({
      offers: [
        OfferBuilder.named('Familiar Rice 2kg', { productId: 'known' })
          .id('a')
          .brand('Tastic')
          .rands(80)
          .build(),
        OfferBuilder.named('Unfamiliar Rice 2kg', { productId: 'new' })
          .id('b')
          .brand('Spekko')
          .rands(40)
          .build(),
      ],
      affinity: new PurchaseAffinity({ brands: new Set(['Tastic']) }),
    });

    expect(ranked[0].offer.productId).toBe('new');
  });

  it('T-273 no history means no history term', () => {
    const ranked = rankOffers({ offers: riceOffers() });
    expect(ranked.every((r) => r.historyScore === 0)).toBe(true);
  });
});

describe('determinism', () => {
  it('T-274 the same input always ranks the same way', () => {
    const a = rankOffers({ offers: riceOffers() }).map((r) => r.offer.priceId);
    const b = rankOffers({ offers: riceOffers() }).map((r) => r.offer.priceId);
    expect(a).toEqual(b);
  });

  it('T-275 ties break stably', () => {
    const offers = [
      OfferBuilder.named('Rice 2kg', { productId: 'x' })
        .id('price-b')
        .rands(50)
        .build(),
      OfferBuilder.named('Rice 2kg', { productId: 'y' })
        .id('price-a')
        .rands(50)
        .build(),
    ];
    expect(rankOffers({ offers }).map((r) => r.offer.priceId)).toEqual([
      'price-a',
      'price-b',
    ]);
  });

  it('T-276 an empty list ranks to an empty list', () => {
    expect(rankOffers({ offers: [] })).toEqual([]);
  });
});

describe('findCheaperAlternatives', () => {
  it('T-277 finds the same category at a lower unit price', () => {
    const current = OfferBuilder.named('House Brand Rice 1kg', {
      productId: 'cur',
    })
      .id('cur')
      .rands(24.99)
      .build();

    const alternatives = findCheaperAlternatives({
      current,
      candidates: riceOffers(),
    });

    expect(alternatives.length).toBeGreaterThan(0);
    // Every alternative really is cheaper per kilogram.
    for (const alternative of alternatives) {
      expect(
        alternative.offer.unitPrice!.amount.lt(current.unitPrice!.amount)
      ).toBe(true);
    }
  });

  it('T-278 never suggests a different unit as an alternative', () => {
    const current = OfferBuilder.named('Rice 2kg', { productId: 'cur' })
      .id('cur')
      .rands(90)
      .build();

    const alternatives = findCheaperAlternatives({
      current,
      candidates: [
        // Cheaper per litre, but litres and kilograms do not compare.
        OfferBuilder.named('Oil 2L', { productId: 'oil' }).id('oil').rands(20).build(),
      ],
    });

    expect(alternatives).toEqual([]);
  });

  it('T-279 respects the radius and stock', () => {
    const current = OfferBuilder.named('Rice 1kg', { productId: 'cur' })
      .id('cur')
      .rands(40)
      .build();

    const alternatives = findCheaperAlternatives({
      current,
      candidates: [
        OfferBuilder.named('Rice 5kg', { productId: 'far' })
          .id('far')
          .rands(60)
          .kmFromCampus(40)
          .build(),
        OfferBuilder.named('Rice 5kg', { productId: 'gone' })
          .id('gone')
          .rands(60)
          .outOfStock()
          .build(),
      ],
    });

    expect(alternatives).toEqual([]);
  });

  it('T-280 an unrankable product has no alternatives', () => {
    const banana = OfferBuilder.named('Fresh Bananas Bunch').rands(32).build();
    expect(
      findCheaperAlternatives({ current: banana, candidates: riceOffers() })
    ).toEqual([]);
  });

  it('T-281 the saving is only reported within one unit', () => {
    const cheap = OfferBuilder.named('Rice 5kg').id('a').rands(99.99).build();
    const dear = OfferBuilder.named('Rice 1kg').id('b').rands(24.99).build();
    const oil = OfferBuilder.named('Oil 2L').id('c').rands(20).build();

    expect(unitPriceSaving(cheap, dear)).toEqual(new Money(499));
    // Not a saving.
    expect(unitPriceSaving(dear, cheap)).toBeNull();
    // Different units.
    expect(unitPriceSaving(cheap, oil)).toBeNull();
  });
});

describe('FR14 — a favourite aisle', () => {
  it('breaks a tie between two equally good offers, and nothing more', () => {
    const a = OfferBuilder.named('Rice 2kg').id('rice-a').category('Staples').rands(40).kmFromCampus(1.2).build();
    const b = OfferBuilder.named('Rice 2kg').id('rice-b').category('Pantry').rands(40).kmFromCampus(1.2).build();

    const plain = rankOffers({ offers: [a, b] });
    const liked = rankOffers({ offers: [a, b], affinity: new PurchaseAffinity({ categories: new Set(['Pantry']) }) });

    expect(plain[0].score).toBeCloseTo(plain[1].score);
    expect(liked[0].offer.priceId).toBe('rice-b');
    expect(liked[0].historyScore).toBeGreaterThan(0);
  });
});
