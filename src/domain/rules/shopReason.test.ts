import { describe, expect, it } from 'vitest';

import { Money } from '../money';
import { Pocket } from '../models/pocket';
import { OfferBuilder } from '../testing/offerFixtures';
import { rankOffers } from './recommendation';
import { formatKm, reasonsFor } from './shopReason';

/** The field a student sees when they search for maize meal. */
function field() {
  return [
    OfferBuilder.named('Maize Meal 10kg').id('p-10kg').rands(124.99).kmFromCampus(1.2).build(),
    OfferBuilder.named('Maize Meal 2.5kg').id('p-2-5kg').rands(37.99).kmFromCampus(1.2).build(),
    OfferBuilder.named('Maize Meal 5kg').id('p-5kg').rands(66.99).kmFromCampus(3.4).build(),
  ];
}

function reasons(offers: ReturnType<typeof field>, capCents: number | null = null) {
  return reasonsFor(rankOffers({ offers }), { capCents });
}

describe('the line under a result', () => {
  it('names the cheapest per unit as the cheapest', () => {
    // The 10kg bag costs the most and is cheapest per kilogram. That inversion
    // is the entire feature, so it is the line the row leads with.
    const said = reasons(field());

    expect(said.get('p-10kg')).toBe('Cheapest per kg within 1,2 km');
  });

  it('says how far off the cheapest everything else is', () => {
    const said = reasons(field());

    expect(said.get('p-2-5kg')).toMatch(/^R\d+,\d\d per kg more than the cheapest · 1,2 km$/);
    expect(said.get('p-5kg')).toMatch(/more than the cheapest · 3,4 km$/);
  });

  it('is arithmetic, not opinion', () => {
    // R124,99 / 10kg = R12,50/kg. R37,99 / 2.5kg = R15,20/kg. Difference R2,70.
    const said = reasons(field());

    expect(said.get('p-2-5kg')).toBe('R2,70 per kg more than the cheapest · 1,2 km');
  });

  it('leads with the cap when the row is over it', () => {
    // §7.19: the cap explains and never blocks, so the row is still here.
    const said = reasons(field(), Money.rands(50).cents);

    expect(said.get('p-10kg')).toBe('R74,99 over your cap · 1,2 km');
    expect(said.get('p-5kg')).toBe('R16,99 over your cap · 3,4 km');
    // Under the cap, the comparison goes back to being the useful thing.
    expect(said.get('p-2-5kg')).toMatch(/per kg/);
  });

  it('will not call an offer cheapest when there was nothing to beat', () => {
    const alone = [OfferBuilder.named('Maize Meal 10kg').id('only').rands(124.99).kmFromCampus(2).build()];
    const said = reasonsFor(rankOffers({ offers: alone }));

    expect(said.get('only')).toBe('R12,50 per kg · 2,0 km');
  });

  it('says plainly when an offer cannot join the comparison', () => {
    const unsized = OfferBuilder.named('Cabbage Head').id('p-cabbage').rands(19.99).kmFromCampus(0.4).build();
    const said = reasonsFor(rankOffers({ offers: [...field(), unsized] }));

    expect(said.get('p-cabbage')).toBe('No pack size to compare · 0,4 km');
  });

  it('never compares a litre against a kilogram', () => {
    const oil = OfferBuilder.named('Sunflower Oil 2L').id('p-oil').rands(84.99).kmFromCampus(1).build();
    const said = reasonsFor(rankOffers({ offers: [...field(), oil] }));

    // One comparable litre offer in the field, so no "cheapest" claim and no
    // number borrowed from the kilogram scale.
    expect(said.get('p-oil')).toBe('R42,50 per L · 1,0 km');
    expect(said.get('p-10kg')).toBe('Cheapest per kg within 1,2 km');
  });

  it('has a line for every offer it was given', () => {
    const offers = field();
    const said = reasons(offers);

    expect(said.size).toBe(offers.length);
    for (const offer of offers) expect(said.get(offer.priceId)).toBeTruthy();
  });
});

describe('distance', () => {
  it('reads in South African decimals, like the money beside it', () => {
    expect(formatKm(2.14)).toBe('2,1 km');
    expect(formatKm(0)).toBe('0,0 km');
    expect(formatKm(12.96)).toBe('13,0 km');
  });
});

describe('the pocket it would be paid from (FR8)', () => {
  const pocket = (spentRands: number) =>
    new Pocket({
      pocketId: 'pocket-groc',
      templateId: 'tpl-groc',
      name: 'Groceries',
      isEssential: true,
      colourIndex: 0,
      displayOrder: 0,
      allocated: Money.rands(500),
      spent: Money.rands(spentRands),
    });

  it('says when a buy is more than the pocket has left', () => {
    // R100 left: the 10kg bag at R124,99 is more than that.
    const said = reasonsFor(rankOffers({ offers: field(), pocket: pocket(400) }), {
      capCents: null,
      pocketName: 'Groceries',
    });

    expect(said.get('p-10kg')).toBe('More than Groceries has left · 1,2 km');
  });

  it('says when a buy would take the pocket under a tenth', () => {
    // R160 left: the 10kg bag leaves R35,01 of R500, 7% — under a tenth.
    const said = reasonsFor(rankOffers({ offers: field(), pocket: pocket(340) }), {
      capCents: null,
      pocketName: 'Groceries',
    });

    expect(said.get('p-10kg')).toBe('Leaves Groceries under a tenth · 1,2 km');
    expect(said.get('p-2-5kg')).toMatch(/more than the cheapest/);
  });

  it('gives way to the cap, which is the student’s own number', () => {
    const said = reasonsFor(rankOffers({ offers: field(), pocket: pocket(400) }), {
      capCents: 10000,
      pocketName: 'Groceries',
    });

    expect(said.get('p-10kg')).toMatch(/over your cap/);
  });
});
