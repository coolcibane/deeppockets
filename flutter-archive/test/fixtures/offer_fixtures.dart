import 'package:deep_pockets/core/money.dart';
import 'package:deep_pockets/domain/models/enums.dart';
import 'package:deep_pockets/domain/rules/geo.dart';
import 'package:deep_pockets/domain/rules/pack_size_parser.dart';
import 'package:deep_pockets/domain/rules/product_search.dart';

/// Builders for shopping test data.
///
/// The defaults describe a plausible offer, so a test only states the thing it
/// is actually about — the price, the distance, the sponsored flag — and reads
/// as that rather than as a wall of fields.
class OfferBuilder {
  String _productId;
  String? _priceId;
  String _name;
  String? _brand;
  String? _category = 'Staples';
  Money _price = const Money.rands(50);
  String _retailerId = 'ret-shoprite-warwick';
  String _retailerName = 'Shoprite Warwick';
  RetailerType _retailerType = RetailerType.chain;
  GeoPoint _location = const GeoPoint(-29.8570, 31.0035);
  bool _inStock = true;
  bool _sponsored = false;
  DateTime _scrapedAt = DateTime(2026, 9, 3);

  OfferBuilder._(this._productId, this._name);

  /// An offer whose pack size is read from its name, as the loader would.
  factory OfferBuilder.named(String name, {String? productId}) =>
      OfferBuilder._(productId ?? 'prod-${name.hashCode}', name);

  OfferBuilder id(String value) => this.._priceId = value;
  OfferBuilder product(String value) => this.._productId = value;
  OfferBuilder brand(String? value) => this.._brand = value;
  OfferBuilder category(String? value) => this.._category = value;
  OfferBuilder price(Money value) => this.._price = value;
  OfferBuilder rands(num value) => this.._price = Money.fromRands(value);
  OfferBuilder sponsored([bool value = true]) => this.._sponsored = value;
  OfferBuilder outOfStock() => this.._inStock = false;
  OfferBuilder scrapedAt(DateTime value) => this.._scrapedAt = value;

  OfferBuilder at(
    String retailerId, {
    String? name,
    GeoPoint? location,
    RetailerType type = RetailerType.chain,
  }) {
    _retailerId = retailerId;
    _retailerName = name ?? retailerId;
    _retailerType = type;
    if (location != null) _location = location;
    return this;
  }

  /// Places the shop a given distance due east of Steve Biko campus.
  ///
  /// Simpler than picking real coordinates for every test, and exact enough:
  /// one degree of longitude at this latitude is about 96,4 km.
  OfferBuilder kmFromCampus(double km) {
    const kmPerDegreeLongitude = 96.4;
    _location = GeoPoint(
      Campuses.steveBiko.latitude,
      Campuses.steveBiko.longitude + km / kmPerDegreeLongitude,
    );
    return this;
  }

  ProductOffer build() {
    final size = parsePackSize(_name);
    return ProductOffer(
      productId: _productId,
      priceId: _priceId ?? 'price-$_productId-$_retailerId',
      name: _name,
      brand: _brand,
      category: _category,
      packSize: size,
      price: _price,
      unitPrice: size == null ? null : calculateUnitPrice(_price, size),
      retailerId: _retailerId,
      retailerName: _retailerName,
      retailerType: _retailerType,
      location: _location,
      inStock: _inStock,
      isSponsored: _sponsored,
      scrapedAt: _scrapedAt,
    );
  }
}

/// The rice comparison from the approved mockup: the same staple at three
/// shops, where the cheapest shelf price is not the cheapest per kilogram.
List<ProductOffer> riceOffers() => [
      OfferBuilder.named('Tastic Parboiled Rice 2kg', productId: 'prod-tastic')
          .at('ret-shoprite-warwick', name: 'Shoprite')
          .kmFromCampus(0.6)
          .rands(36.80)
          .build(),
      OfferBuilder.named('Spekko Long Grain Rice 5kg', productId: 'prod-spekko')
          .at('ret-checkers-gateway', name: 'Checkers')
          .kmFromCampus(1.2)
          .rands(99.99)
          .build(),
      OfferBuilder.named('House Brand Rice 1kg', productId: 'prod-house')
          .at('ret-picknpay-musgrave', name: 'Pick n Pay')
          .kmFromCampus(0.4)
          .rands(24.99)
          .build(),
    ];
