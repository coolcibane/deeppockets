/// Deciding when two retailer listings are the same physical item.
///
/// `White Star Super Maize Meal 5kg` at one shop is
/// `White Star Maize Meal Super 5 kg` at another. They must resolve to one
/// `product_id` with two `product_price` rows, or the comparison feature has
/// nothing to compare — that split is the whole reason revision 2 of the schema
/// separated `product` from `product_price`.
///
/// The rule is deliberately narrow: same words, any order, any spacing, either
/// decimal convention. A *different* word is a different product as far as
/// identity is concerned. `Amasi` and `Maas` are the same drink, but teaching
/// this function that would mean teaching it every South African synonym, and
/// then a wrong entry in that list would silently merge two products into one
/// row that neither price belongs to. Synonyms are search's problem, where a
/// wrong guess costs a missed result rather than a corrupted catalogue.
library;

/// Collapses a listing name to a key that survives retailer word-order and
/// spacing differences.
///
/// Used by `tool/seed_catalogue.dart` when generating the catalogue and by
/// `CatalogueLoader` when importing it, so the two cannot disagree about what
/// counts as the same product.
String canonicalProductKey(String rawName) {
  // South African decimals use a comma; normalise before anything else, so
  // "2,5kg" and "2.5kg" are one token.
  var text = rawName.toLowerCase().replaceAll(',', '.');

  // "5 kg" and "5kg" are the same size written two ways, and one retailer will
  // use each. Join the number to its unit before tokenising, or the two produce
  // different token bags and the same item lands as two products.
  text = text.replaceAllMapped(
    RegExp(r'(\d)\s+(kg|g|ml|l|lt|pack|pk)\b'),
    (m) => '${m[1]}${m[2]}',
  );

  final tokens = text
      .replaceAll(RegExp(r'[^a-z0-9.]+'), ' ')
      .split(' ')
      .where((token) => token.isNotEmpty)
      .toList()
    // Sorting is what makes word order irrelevant.
    ..sort();

  return tokens.join('-');
}

/// The text the full-text index searches over.
///
/// Lowercased name, brand and category concatenated, exactly as the schema
/// describes `product.search_text`.
String buildSearchText({
  required String name,
  String? brand,
  String? category,
}) {
  return [name, brand, category]
      .where((part) => part != null && part.isNotEmpty)
      .map((part) => part!.toLowerCase())
      .join(' ');
}
