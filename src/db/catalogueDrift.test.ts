/**
 * The bundled catalogue and the server's seed must say the same thing.
 *
 * They drifted once (the audit, 2026-09-28: 75/334 on the server, 74/330 in
 * the bundle — a missing Scientific Calculator). This reads
 * `supabase/seed_catalogue.sql` itself — its products, base prices, retailer
 * factors, tuckshop stock list and FR9 sponsored flags — works out every price
 * row the seed produces, and holds the bundled catalogue (every migration, as
 * the app runs them) to exactly those rows. A product, price, shop or flag
 * added to one and not the other fails here, in CI, before a phone and the
 * server can disagree about what something costs.
 *
 * The live server is checked by the last block here, which is opt-in because
 * it needs the Supabase CLI linked to the project:
 *
 *   npm run check:catalogue-live
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import { createTestDatabase } from './testing/nodeSqliteClient';
import { product, productPrice, retailer } from './schema';
import { eq } from 'drizzle-orm';

const seed = readFileSync(fileURLToPath(new URL('../../supabase/seed_catalogue.sql', import.meta.url)), 'utf8');

function between(text: string, start: string, end: string): string {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  if (from < 0 || to < 0) throw new Error(`seed_catalogue.sql has changed shape: no "${start}" … "${end}"`);
  return text.slice(from + start.length, to);
}

const unquote = (value: string) => value.replace(/''/g, "'");

/** Section 1: name → type. */
const seedRetailers = new Map(
  [...between(seed, 'insert into retailer', ';').matchAll(/\(\s*'((?:[^']|'')+)',\s*'([A-Z]+)'/g)].map((m) => [unquote(m[1]), m[2]])
);

/** Section 2: every product and what it declares. */
const seedProducts = [
  ...between(seed, 'SECTION 2 — PRODUCTS', 'SECTION 2b').matchAll(
    /\(\s*'((?:[^']|'')+)',\s*(null|'((?:[^']|'')*)'),\s*'([^']+)',\s*(null|[\d.]+),\s*(null|'([A-Z]+)')\s*\)/g
  ),
].map((m) => ({
  name: unquote(m[1]),
  brand: m[3] === undefined ? null : unquote(m[3]),
  category: m[4],
  packSize: m[5] === 'null' ? null : Number(m[5]),
  packUnit: m[7] ?? null,
}));

/** Section 2b: base price per product, in cents. */
const basePrice = new Map(
  [...between(seed, 'case p.name', 'end as cents').matchAll(/when '((?:[^']|'')+)'\s+then (\d+)/g)].map((m) => [
    unquote(m[1]),
    Number(m[2]),
  ])
);

/** Section 2b: each retailer's multiplier, in hundredths so the arithmetic stays exact. */
const factorHundredths = new Map(
  [...between(seed, 'case name', 'end as factor').matchAll(/when '((?:[^']|'')+)'\s+then ([\d.]+)/g)].map((m) => [
    unquote(m[1]),
    Math.round(Number(m[2]) * 100),
  ])
);

/** What the tuckshops stock. */
const tuckshopStock = new Set(
  [...between(seed, 'or b.name in (', ')').matchAll(/'((?:[^']|'')+)'/g)].map((m) => unquote(m[1]))
);

/** FR9's demo flags: (product, retailer). */
const seedSponsored = new Set(
  [...between(seed, 'FR9 DEMO DATA', 'CHECKS').matchAll(/\('((?:[^']|'')+)',\s*'((?:[^']|'')+)'\)/g)].map(
    (m) => `${unquote(m[1])}|${unquote(m[2])}`
  )
);

/**
 * The seed's own formula: round(cents × factor / 100) × 100 − 1, at every
 * chain, and at a tuckshop only for what it stocks. Postgres rounds numeric
 * halves away from zero; for positive figures that is `Math.round`.
 */
function seedPriceRows(): Set<string> {
  const rows = new Set<string>();
  for (const { name } of seedProducts) {
    const cents = basePrice.get(name);
    if (cents === undefined) continue;
    for (const [shop, type] of seedRetailers) {
      if (type !== 'CHAIN' && !tuckshopStock.has(name)) continue;
      const factor = factorHundredths.get(shop)!;
      rows.add(`${name}|${shop}|${Math.round((cents * factor) / 10000) * 100 - 1}`);
    }
  }
  return rows;
}

describe('the bundled catalogue matches supabase/seed_catalogue.sql', () => {
  const { db, close } = createTestDatabase();
  const localProducts = db.select().from(product).all();
  const localRows = db
    .select({
      name: product.name,
      shop: retailer.name,
      cents: productPrice.priceCents,
      sponsored: productPrice.isSponsored,
    })
    .from(productPrice)
    .innerJoin(product, eq(product.productId, productPrice.productId))
    .innerJoin(retailer, eq(retailer.retailerId, productPrice.retailerId))
    .where(eq(productPrice.isCurrent, true))
    .all();
  const localShops = db.select({ name: retailer.name, type: retailer.retailerType }).from(retailer).all();
  close();

  it('read the seed at all (a parse that finds nothing would pass everything)', () => {
    expect(seedProducts.length).toBeGreaterThan(70);
    expect(seedRetailers.size).toBe(6);
    expect(factorHundredths.size).toBe(6);
    expect(seedSponsored.size).toBe(3);
  });

  it('has the same shops', () => {
    expect(new Map(localShops.map((s) => [s.name, s.type]))).toEqual(seedRetailers);
  });

  it('has the same products, each declaring the same brand, aisle and size', () => {
    const local = new Map(localProducts.map((p) => [p.name, p]));
    expect(new Set(local.keys())).toEqual(new Set(seedProducts.map((p) => p.name)));
    for (const expected of seedProducts) {
      const found = local.get(expected.name)!;
      expect({ name: found.name, brand: found.brand, category: found.category, packSize: found.packSize, packUnit: found.packUnit }).toEqual(expected);
    }
  });

  it('has exactly the price rows the seed makes', () => {
    expect(new Set(localRows.map((r) => `${r.name}|${r.shop}|${r.cents}`))).toEqual(seedPriceRows());
  });

  it('marks the same offers sponsored', () => {
    expect(new Set(localRows.filter((r) => r.sponsored).map((r) => `${r.name}|${r.shop}`))).toEqual(seedSponsored);
  });
});

/**
 * The live project against the bundle, read with the linked Supabase CLI —
 * a read-only query, run by hand (`npm run check:catalogue-live`), never in
 * CI. Matched by names, since the server's ids are uuids and the bundle's are
 * text.
 */
describe.skipIf(!process.env.LIVE_DRIFT)('the live server matches the bundled catalogue', () => {
  it('has the same products and the same current prices', () => {
    const query = (sql: string) =>
      (JSON.parse(execFileSync('supabase', ['db', 'query', '--linked', sql, '-o', 'json'], { encoding: 'utf8' })) as {
        rows: Record<string, unknown>[];
      }).rows;

    const live = query(
      'select p.name, r.name as shop, pp.price_cents, pp.is_sponsored from product_price pp join product p using (product_id) join retailer r using (retailer_id) where pp.is_current'
    ).map((row) => `${row.name}|${row.shop}|${row.price_cents}|${row.is_sponsored}`);

    const { db, close } = createTestDatabase();
    const bundled = db
      .select({ name: product.name, shop: retailer.name, cents: productPrice.priceCents, sponsored: productPrice.isSponsored })
      .from(productPrice)
      .innerJoin(product, eq(product.productId, productPrice.productId))
      .innerJoin(retailer, eq(retailer.retailerId, productPrice.retailerId))
      .where(eq(productPrice.isCurrent, true))
      .all()
      .map((row) => `${row.name}|${row.shop}|${row.cents}|${row.sponsored}`);
    close();

    expect(new Set(live)).toEqual(new Set(bundled));
  });
});
