/**
 * What the product detail screen says, as data.
 *
 * `productDetailFor` reads one product and every shop's price for it; this
 * orders the shops and words each line. Free of React and the theme, so the
 * comparison — the thing the screen exists for — is tested.
 *
 * # Ordered by what it costs
 *
 * One product has one pack size, so every shop's unit price and shelf price
 * rank the same way; unit price leads anyway, because it is the figure the
 * student cannot work out on the shelf (§7.2) and the one the Shop row they
 * tapped led with. A tie goes to the nearer shop.
 *
 * Distances are measured from the same campus Shop measures from, with the
 * same formatter, so "1,2 km" here is the "1,2 km" on the row just tapped.
 */

import { packUnitLabel } from '../../domain/models/enums';
import { CalendarMonth } from '../../domain/rules/calendar';
import { defaultOrigin, haversineKm, type GeoPoint } from '../../domain/rules/geo';
import type { ProductOffer } from '../../domain/rules/productSearch';
import { formatKm } from '../../domain/rules/shopReason';
import type { ProductDetail } from '../../db/catalogue';

export interface ShopLine {
  readonly key: string;
  readonly title: string;
  readonly detail: string;
  readonly amountCents: number;
}

export interface ProductDetailView {
  /** The best unit price, which the screen draws at `figure-sm` (§3.1). */
  readonly headline: {
    readonly amountCents: number;
    /** "/kg", or empty when the pack size is unknown and the figure is a shelf price. */
    readonly unit: string;
    readonly sentence: string;
  } | null;
  /** Brand and aisle. The name already carries the size. */
  readonly subLine: string;
  readonly shops: readonly ShopLine[];
  readonly originNote: string;
  readonly history: readonly ShopLine[];
  /** Said instead of a history when there is none. */
  readonly historyNote: string | null;
}

export function productDetailView(
  detail: ProductDetail,
  { origin = defaultOrigin, originName = 'Steve Biko campus' }: { origin?: GeoPoint; originName?: string } = {}
): ProductDetailView {
  const ranked = detail.offers
    .map((offer) => ({ offer, km: haversineKm(origin, offer.location) }))
    .sort(
      (a, b) =>
        costOf(a.offer) - costOf(b.offer) ||
        a.km - b.km ||
        a.offer.retailerName.localeCompare(b.offer.retailerName)
    );

  const best = ranked[0]?.offer ?? null;
  const shops = ranked.map(({ offer, km }, index) => {
    const parts = [
      // FR9: labelled wherever it is shown. Not demoted here — this list is
      // sorted on price alone, so a paid place cannot move it.
      offer.isSponsored ? 'Sponsored' : null,
      index === 0 && ranked.length > 1 ? 'Cheapest' : null,
      offer.unitPrice === null ? 'No pack size to compare' : offer.unitPrice.label,
      formatKm(km),
      detail.campusNotes.get(offer.retailerId) ?? null,
    ].filter((part): part is string => part !== null);
    return {
      key: offer.priceId,
      title: offer.retailerName,
      detail: parts.join(' · '),
      amountCents: offer.price.cents,
    };
  });

  const headline =
    best === null
      ? null
      : {
          amountCents: (best.unitPrice?.amount ?? best.price).cents,
          unit: best.unitPrice === null ? '' : `/${packUnitLabel[best.unitPrice.unit]}`,
          sentence:
            ranked.length === 1
              ? `Only ${best.retailerName} has a price for it`
              : `Cheapest of ${ranked.length} shops, at ${best.retailerName}`,
        };

  const history = detail.history.map((seen, index) => ({
    key: `${seen.retailerId}-${seen.observedAt.getTime()}-${index}`,
    title: seen.retailerName,
    detail: `Seen ${dayMonthYear(seen.observedAt)}`,
    amountCents: seen.price.cents,
  }));

  const newest = detail.offers.reduce<Date | null>(
    (latest, offer) => (latest === null || offer.scrapedAt > latest ? offer.scrapedAt : latest),
    null
  );

  return {
    headline,
    subLine: [detail.brand, detail.category].filter((part) => part !== null && part !== '').join(' · '),
    shops,
    originNote: `Distances are from ${originName}, as the crow flies.`,
    history,
    historyNote:
      history.length > 0
        ? null
        : newest === null
          ? 'No prices have been seen for it yet.'
          : `Prices were seen on ${dayMonthYear(newest)}. The catalogue keeps one price per shop, so there is no history to show yet.`,
  };
}

/** Unit price where there is one, so the ranking matches Shop's; shelf price otherwise. */
function costOf(offer: ProductOffer): number {
  return (offer.unitPrice?.amount ?? offer.price).cents;
}

function dayMonthYear(date: Date): string {
  return `${date.getDate()} ${CalendarMonth.monthNames[date.getMonth()]} ${date.getFullYear()}`;
}
