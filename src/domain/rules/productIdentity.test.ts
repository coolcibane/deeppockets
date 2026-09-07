import { describe, it, expect } from 'vitest';
import { buildSearchText, canonicalProductKey } from './productIdentity';

/**
 * Product identity.
 *
 * The Dart suite had no `test/domain/product_identity_test.dart`; the only
 * assertion on `canonicalProductKey` lived in the catalogue-loader test
 * (T-200), whose other half asserts against an imported drift database and
 * belongs with the data layer rather than here. T-200's domain half is ported
 * below.
 *
 * The rest of this file checks the three properties the module's own doc
 * comment promises — same words, any order, any spacing, either decimal
 * convention — rather than whatever the implementation happens to produce.
 */

describe('canonicalProductKey', () => {
  it('T-200 the same item under two spellings is one product', () => {
    // The exact case from the brief.
    const spellingA = 'White Star Super Maize Meal 5kg';
    const spellingB = 'White Star Maize Meal Super 5 kg';
    expect(canonicalProductKey(spellingA)).toBe(canonicalProductKey(spellingB));
  });

  it('word order is irrelevant', () => {
    expect(canonicalProductKey('Sunfoil Sunflower Oil 2L')).toBe(
      canonicalProductKey('Oil Sunflower Sunfoil 2L')
    );
  });

  it('a number joins its unit however the retailer spaced it', () => {
    expect(canonicalProductKey('Rice 2 kg')).toBe(canonicalProductKey('Rice 2kg'));
    expect(canonicalProductKey('Rolls 6 pack')).toBe(
      canonicalProductKey('Rolls 6pack')
    );
  });

  it('either decimal convention gives the same key', () => {
    expect(canonicalProductKey('Water 1,5L')).toBe(canonicalProductKey('Water 1.5L'));
  });

  it('a different word is a different product', () => {
    // Synonyms are search's problem. Merging them here would corrupt the
    // catalogue rather than cost a missed result.
    expect(canonicalProductKey('Clover Amasi 2L')).not.toBe(
      canonicalProductKey('Clover Maas 2L')
    );
  });
});

describe('buildSearchText', () => {
  it('concatenates name, brand and category in lower case', () => {
    expect(
      buildSearchText({
        name: 'Super Maize Meal 5kg',
        brand: 'White Star',
        category: 'Grains',
      })
    ).toBe('super maize meal 5kg white star grains');
  });

  it('leaves out the parts that are missing', () => {
    expect(buildSearchText({ name: 'Marmite', brand: null, category: '' })).toBe(
      'marmite'
    );
  });
});
