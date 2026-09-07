import { Money } from '../money';
import { RetailerType } from '../models/enums';
import { Campuses, GeoPoint } from '../rules/geo';
import { calculateUnitPrice, parsePackSize } from '../rules/packSizeParser';
import { ProductOffer } from '../rules/productSearch';

/**
 * Builders for shopping test data.
 *
 * The defaults describe a plausible offer, so a test only states the thing it
 * is actually about — the price, the distance, the sponsored flag — and reads
 * as that rather than as a wall of fields.
 */
export class OfferBuilder {
  private _productId: string;
  private _priceId: string | null = null;
  private _name: string;
  private _brand: string | null = null;
  private _category: string | null = 'Staples';
  private _price: Money = Money.rands(50);
  private _retailerId = 'ret-shoprite-warwick';
  private _retailerName = 'Shoprite Warwick';
  private _retailerType: RetailerType = RetailerType.chain;
  private _location: GeoPoint = new GeoPoint(-29.857, 31.0035);
  private _inStock = true;
  private _sponsored = false;
  private _scrapedAt: Date = new Date(2026, 8, 3);

  private constructor(productId: string, name: string) {
    this._productId = productId;
    this._name = name;
  }

  /** An offer whose pack size is read from its name, as the loader would. */
  static named(name: string, opts: { productId?: string } = {}): OfferBuilder {
    return new OfferBuilder(
      opts.productId ?? `prod-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name
    );
  }

  id(value: string): this {
    this._priceId = value;
    return this;
  }

  product(value: string): this {
    this._productId = value;
    return this;
  }

  brand(value: string | null): this {
    this._brand = value;
    return this;
  }

  category(value: string | null): this {
    this._category = value;
    return this;
  }

  price(value: Money): this {
    this._price = value;
    return this;
  }

  rands(value: number): this {
    this._price = Money.fromRands(value);
    return this;
  }

  sponsored(value = true): this {
    this._sponsored = value;
    return this;
  }

  outOfStock(): this {
    this._inStock = false;
    return this;
  }

  scrapedAt(value: Date): this {
    this._scrapedAt = value;
    return this;
  }

  at(
    retailerId: string,
    opts: {
      name?: string;
      location?: GeoPoint;
      type?: RetailerType;
    } = {}
  ): this {
    this._retailerId = retailerId;
    this._retailerName = opts.name ?? retailerId;
    this._retailerType = opts.type ?? RetailerType.chain;
    if (opts.location !== undefined) this._location = opts.location;
    return this;
  }

  /**
   * Places the shop a given distance due east of Steve Biko campus.
   *
   * Simpler than picking real coordinates for every test, and exact enough:
   * one degree of longitude at this latitude is about 96,4 km.
   */
  kmFromCampus(km: number): this {
    const kmPerDegreeLongitude = 96.4;
    this._location = new GeoPoint(
      Campuses.steveBiko.latitude,
      Campuses.steveBiko.longitude + km / kmPerDegreeLongitude
    );
    return this;
  }

  build(): ProductOffer {
    const size = parsePackSize(this._name);
    return new ProductOffer({
      productId: this._productId,
      priceId: this._priceId ?? `price-${this._productId}-${this._retailerId}`,
      name: this._name,
      brand: this._brand,
      category: this._category,
      packSize: size,
      price: this._price,
      unitPrice: size === null ? null : calculateUnitPrice(this._price, size),
      retailerId: this._retailerId,
      retailerName: this._retailerName,
      retailerType: this._retailerType,
      location: this._location,
      inStock: this._inStock,
      isSponsored: this._sponsored,
      scrapedAt: this._scrapedAt,
    });
  }
}

/**
 * The rice comparison from the approved mockup: the same staple at three
 * shops, where the cheapest shelf price is not the cheapest per kilogram.
 */
export function riceOffers(): ProductOffer[] {
  return [
    OfferBuilder.named('Tastic Parboiled Rice 2kg', { productId: 'prod-tastic' })
      .at('ret-shoprite-warwick', { name: 'Shoprite' })
      .kmFromCampus(0.6)
      .rands(36.8)
      .build(),
    OfferBuilder.named('Spekko Long Grain Rice 5kg', { productId: 'prod-spekko' })
      .at('ret-checkers-gateway', { name: 'Checkers' })
      .kmFromCampus(1.2)
      .rands(99.99)
      .build(),
    OfferBuilder.named('House Brand Rice 1kg', { productId: 'prod-house' })
      .at('ret-picknpay-musgrave', { name: 'Pick n Pay' })
      .kmFromCampus(0.4)
      .rands(24.99)
      .build(),
  ];
}
