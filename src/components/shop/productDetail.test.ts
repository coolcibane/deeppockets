import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { productDetailFor } from '../../db/catalogue';
import { productPrice } from '../../db/schema';
import { createTestDatabase } from '../../db/testing/nodeSqliteClient';
import type { Database } from '../../db/types';
import { productDetailView } from './productDetail';

/**
 * Against the catalogue as it ships — migration 0002's rows — because the
 * question is what a student sees for a real product, not for a fixture.
 */

let db: Database;
let close: () => void;

beforeEach(() => {
  ({ db, close } = createTestDatabase());
});

afterEach(() => close());

const BREAD = 'prd-white-bread-loaf-700g';

describe('productDetailFor', () => {
  it('is null for an id the catalogue does not hold', () => {
    expect(productDetailFor(db, 'prd-nothing')).toBeNull();
  });

  it('returns every shop’s current price and no history, as the catalogue ships', () => {
    const detail = productDetailFor(db, BREAD)!;
    expect(detail.name).toContain('700g');
    expect(detail.offers.length).toBeGreaterThan(1);
    expect(new Set(detail.offers.map((o) => o.retailerId)).size).toBe(detail.offers.length);
    expect(detail.history).toHaveLength(0);
  });

  it('reads a superseded price as history the day a catalogue ships one', () => {
    const [offer] = productDetailFor(db, BREAD)!.offers;
    db.insert(productPrice)
      .values({
        priceId: 'prc-old',
        productId: BREAD,
        retailerId: offer.retailerId,
        priceCents: 1799,
        observedAt: new Date(2026, 5, 1).getTime(),
        isCurrent: false,
      })
      .run();
    const detail = productDetailFor(db, BREAD)!;
    expect(detail.history.map((h) => h.price.cents)).toEqual([1799]);
  });
});

describe('productDetailView', () => {
  it('leads with the cheapest unit price and orders every shop by it', () => {
    const view = productDetailView(productDetailFor(db, BREAD)!);

    const cents = view.shops.map((shop) => shop.amountCents);
    expect(cents).toEqual([...cents].sort((a, b) => a - b));
    expect(view.shops[0].detail.startsWith('Cheapest · ')).toBe(true);
    expect(view.shops.slice(1).every((shop) => !shop.detail.startsWith('Cheapest'))).toBe(true);

    expect(view.headline!.unit).toBe('/kg');
    expect(view.headline!.sentence).toContain(`Cheapest of ${view.shops.length} shops`);
    // Every line carries a distance in Shop's own format.
    expect(view.shops.every((shop) => / km/.test(shop.detail))).toBe(true);
  });

  it('says plainly that there is no history, rather than drawing an empty one', () => {
    const view = productDetailView(productDetailFor(db, BREAD)!);
    expect(view.history).toHaveLength(0);
    expect(view.historyNote).toContain('no history to show yet');
  });

  it('names the one shop when only one has a price', () => {
    const detail = productDetailFor(db, BREAD)!;
    const view = productDetailView({ ...detail, offers: detail.offers.slice(0, 1) });
    expect(view.headline!.sentence).toBe(`Only ${detail.offers[0].retailerName} has a price for it`);
    expect(view.shops[0].detail.startsWith('Cheapest')).toBe(false);
  });

  it('has no headline and says so when no shop has a price', () => {
    const detail = productDetailFor(db, BREAD)!;
    const view = productDetailView({ ...detail, offers: [] });
    expect(view.headline).toBeNull();
    expect(view.historyNote).toBe('No prices have been seen for it yet.');
  });
});
