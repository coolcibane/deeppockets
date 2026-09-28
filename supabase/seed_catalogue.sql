-- ============================================================
-- Deep Pockets — seed_catalogue.sql
-- Run after schema_v4.sql, in the Supabase SQL Editor.
--
-- Retailers near the DUT Durban campuses, and a starter catalogue
-- of products students actually buy, with realistic 2026 prices.
--
-- Prices are per retailer and deliberately differ: a chain is
-- cheaper per unit than a tuckshop, but the tuckshop sells smaller
-- packs. That difference is the whole point of FR6 — the cheapest
-- shelf price is often not the cheapest unit price.
--
-- Section 3 generates filler rows for the scalability evidence.
-- Read the note there before running it.
-- ============================================================

-- ============================================================
-- SECTION 1 — RETAILERS
-- ============================================================

insert into retailer (name, retailer_type, latitude, longitude, campus_note) values
  ('Shoprite Berea',        'CHAIN',    -29.8489, 31.0089, 'Berea Centre, ~1.2km from Steve Biko campus'),
  ('Pick n Pay Musgrave',   'CHAIN',    -29.8422, 31.0006, 'Musgrave Centre, ~2km from Steve Biko campus'),
  ('Checkers Overport',     'CHAIN',    -29.8385, 31.0106, 'Overport City, ~1.8km from ML Sultan campus'),
  ('Boxer Superstores CBD', 'CHAIN',    -29.8587, 31.0218, 'Durban CBD, walkable from ML Sultan campus'),
  ('Res Corner Tuckshop',   'TUCKSHOP', -29.8501, 31.0074, 'On-campus, Steve Biko residence block'),
  ('Campus Spaza',          'TUCKSHOP', -29.8579, 31.0201, 'Opposite ML Sultan campus gate');

-- ============================================================
-- SECTION 2 — PRODUCTS
-- ============================================================
-- pack_size is expressed in the pack_unit's base unit: KG for dry
-- goods, L for liquids, UNIT for countable items. A 700g loaf is
-- 0.700 KG. This is what makes unit_price_cents comparable.

insert into product (name, brand, category, pack_size, pack_unit) values
  -- Staples
  ('White Bread Loaf 700g',            'Albany',        'Bakery',    0.700, 'KG'),
  ('Brown Bread Loaf 700g',            'Albany',        'Bakery',    0.700, 'KG'),
  ('Maize Meal 2.5kg',                 'Iwisa',         'Staples',   2.500, 'KG'),
  ('Maize Meal 5kg',                   'Iwisa',         'Staples',   5.000, 'KG'),
  ('Maize Meal 10kg',                  'Ace',           'Staples',  10.000, 'KG'),
  ('White Rice 2kg',                   'Tastic',        'Staples',   2.000, 'KG'),
  ('White Rice 5kg',                   'Tastic',        'Staples',   5.000, 'KG'),
  ('Brown Rice 1kg',                   'Spekko',        'Staples',   1.000, 'KG'),
  ('Samp and Beans 1kg',               'Imbo',          'Staples',   1.000, 'KG'),
  ('Cake Flour 2.5kg',                 'Snowflake',     'Staples',   2.500, 'KG'),
  ('Spaghetti 500g',                   'Fatti''s',      'Staples',   0.500, 'KG'),
  ('Macaroni 500g',                    'Fatti''s',      'Staples',   0.500, 'KG'),
  ('Instant Noodles 70g',              'Maggi',         'Staples',   0.070, 'KG'),
  ('Instant Noodles 5-pack',           'Maggi',         'Staples',   0.350, 'KG'),

  -- Protein
  ('Eggs 6-pack',                      'Nulaid',        'Protein',   6.000, 'UNIT'),
  ('Eggs 18-pack',                     'Nulaid',        'Protein',  18.000, 'UNIT'),
  ('Eggs 30-pack',                     'Nulaid',        'Protein',  30.000, 'UNIT'),
  ('Chicken Braai Pack 1kg',           'Rainbow',       'Protein',   1.000, 'KG'),
  ('Chicken Portions 2kg',             'Rainbow',       'Protein',   2.000, 'KG'),
  ('Frozen Chicken Livers 500g',       'County Fair',   'Protein',   0.500, 'KG'),
  ('Russians 500g',                    'Eskort',        'Protein',   0.500, 'KG'),
  ('Polony 1kg',                       'Eskort',        'Protein',   1.000, 'KG'),
  ('Pilchards in Tomato Sauce 400g',   'Lucky Star',    'Protein',   0.400, 'KG'),
  ('Tuna Shredded 170g',               'John West',     'Protein',   0.170, 'KG'),
  ('Baked Beans 410g',                 'Koo',           'Protein',   0.410, 'KG'),
  ('Peanut Butter 400g',               'Black Cat',     'Protein',   0.400, 'KG'),
  ('Peanut Butter 800g',               'Black Cat',     'Protein',   0.800, 'KG'),

  -- Dairy
  ('Full Cream Milk 1L',               'Clover',        'Dairy',     1.000, 'L'),
  ('Full Cream Milk 2L',               'Clover',        'Dairy',     2.000, 'L'),
  ('Long Life Milk 1L',                'Long Life',     'Dairy',     1.000, 'L'),
  ('Maas 2L',                          'Clover',        'Dairy',     2.000, 'L'),
  ('Cheddar Cheese 400g',              'Clover',        'Dairy',     0.400, 'KG'),
  ('Margarine 500g',                   'Rama',          'Dairy',     0.500, 'KG'),

  -- Produce
  ('Potatoes 2kg',                     null,            'Produce',   2.000, 'KG'),
  ('Potatoes 7kg',                     null,            'Produce',   7.000, 'KG'),
  ('Onions 2kg',                       null,            'Produce',   2.000, 'KG'),
  ('Tomatoes 1kg',                     null,            'Produce',   1.000, 'KG'),
  ('Cabbage Head',                     null,            'Produce',   1.000, 'UNIT'),
  ('Butternut 1kg',                    null,            'Produce',   1.000, 'KG'),
  ('Bananas 1kg',                      null,            'Produce',   1.000, 'KG'),
  ('Apples 1.5kg',                     null,            'Produce',   1.500, 'KG'),
  ('Carrots 1kg',                      null,            'Produce',   1.000, 'KG'),

  -- Cooking
  ('Sunflower Oil 750ml',              'Sunfoil',       'Cooking',   0.750, 'L'),
  ('Sunflower Oil 2L',                 'Sunfoil',       'Cooking',   2.000, 'L'),
  ('Salt 1kg',                         'Cerebos',       'Cooking',   1.000, 'KG'),
  ('White Sugar 1kg',                  'Huletts',       'Cooking',   1.000, 'KG'),
  ('White Sugar 2.5kg',                'Huletts',       'Cooking',   2.500, 'KG'),
  ('Tomato Sauce 700ml',               'All Gold',      'Cooking',   0.700, 'L'),
  ('Chakalaka 410g',                   'Koo',           'Cooking',   0.410, 'KG'),
  ('Aromat 200g',                      'Robertsons',    'Cooking',   0.200, 'KG'),
  ('Curry Powder 100g',                'Rajah',         'Cooking',   0.100, 'KG'),
  ('Soup Powder 50g',                  'Knorr',         'Cooking',   0.050, 'KG'),

  -- Beverages
  ('Rooibos Teabags 80s',              'Freshpak',      'Beverages', 80.000, 'UNIT'),
  ('Ceylon Teabags 100s',              'Five Roses',    'Beverages', 100.000, 'UNIT'),
  ('Instant Coffee 200g',              'Ricoffy',       'Beverages', 0.200, 'KG'),
  ('Instant Coffee 750g',              'Ricoffy',       'Beverages', 0.750, 'KG'),
  ('Cold Drink 2L',                    'Coca-Cola',     'Beverages', 2.000, 'L'),
  ('Cold Drink 500ml',                 'Coca-Cola',     'Beverages', 0.500, 'L'),
  ('Orange Squash 2L',                 'Oros',          'Beverages', 2.000, 'L'),
  ('Bottled Water 5L',                 'Aquelle',       'Beverages', 5.000, 'L'),

  -- Toiletries
  ('Bath Soap 175g',                   'Lifebuoy',      'Toiletries', 0.175, 'KG'),
  ('Bath Soap 4-pack',                 'Lifebuoy',      'Toiletries', 4.000, 'UNIT'),
  ('Toothpaste 100ml',                 'Colgate',       'Toiletries', 0.100, 'L'),
  ('Toilet Paper 9-roll',              'Baby Soft',     'Toiletries', 9.000, 'UNIT'),
  ('Toilet Paper 4-roll',              'Twinsaver',     'Toiletries', 4.000, 'UNIT'),
  ('Roll-On Deodorant 50ml',           'Shield',        'Toiletries', 0.050, 'L'),
  ('Washing Powder 1kg',               'Sunlight',      'Toiletries', 1.000, 'KG'),
  ('Washing Powder 2kg',               'Omo',           'Toiletries', 2.000, 'KG'),
  ('Dishwashing Liquid 750ml',         'Sunlight',      'Toiletries', 0.750, 'L'),
  ('Shampoo 400ml',                    'Dove',          'Toiletries', 0.400, 'L'),

  -- Learning materials (the LMA pocket)
  ('A4 Exam Pad 72 page',              'Croxley',       'Stationery', 1.000, 'UNIT'),
  ('A4 Lever Arch File',               'Croxley',       'Stationery', 1.000, 'UNIT'),
  ('Ballpoint Pens 10-pack',           'BIC',           'Stationery', 10.000, 'UNIT'),
  ('USB Flash Drive 32GB',             'Kingston',      'Stationery', 1.000, 'UNIT'),
  ('Scientific Calculator',            'Casio',         'Stationery', 1.000, 'UNIT');

-- ============================================================
-- SECTION 2b — PRICES
-- ============================================================
-- Rather than hand-writing 450 price rows, prices are derived from
-- a base price per product and a per-retailer multiplier. This
-- keeps the seed readable and the relationships realistic:
-- Boxer undercuts, tuckshops charge a convenience premium.
--
-- Tuckshops only stock a subset — the small packs a student buys
-- mid-week — which is itself a realistic constraint for FR6.

with base_price as (
  select p.product_id, p.name, p.category,
         case p.name
           when 'White Bread Loaf 700g'          then 2050
           when 'Brown Bread Loaf 700g'          then 1850
           when 'Maize Meal 2.5kg'               then 3999
           when 'Maize Meal 5kg'                 then 6999
           when 'Maize Meal 10kg'                then 12999
           when 'White Rice 2kg'                 then 4599
           when 'White Rice 5kg'                 then 10499
           when 'Brown Rice 1kg'                 then 3299
           when 'Samp and Beans 1kg'             then 2899
           when 'Cake Flour 2.5kg'               then 3799
           when 'Spaghetti 500g'                 then 1899
           when 'Macaroni 500g'                  then 1899
           when 'Instant Noodles 70g'            then 899
           when 'Instant Noodles 5-pack'         then 3499
           when 'Eggs 6-pack'                    then 2499
           when 'Eggs 18-pack'                   then 6499
           when 'Eggs 30-pack'                   then 9999
           when 'Chicken Braai Pack 1kg'         then 8999
           when 'Chicken Portions 2kg'           then 15999
           when 'Frozen Chicken Livers 500g'     then 3299
           when 'Russians 500g'                  then 5499
           when 'Polony 1kg'                     then 5999
           when 'Pilchards in Tomato Sauce 400g' then 2999
           when 'Tuna Shredded 170g'             then 2799
           when 'Baked Beans 410g'               then 1899
           when 'Peanut Butter 400g'             then 3999
           when 'Peanut Butter 800g'             then 6999
           when 'Full Cream Milk 1L'             then 2199
           when 'Full Cream Milk 2L'             then 3999
           when 'Long Life Milk 1L'              then 2099
           when 'Maas 2L'                        then 3499
           when 'Cheddar Cheese 400g'            then 7999
           when 'Margarine 500g'                 then 3499
           when 'Potatoes 2kg'                   then 3499
           when 'Potatoes 7kg'                   then 9999
           when 'Onions 2kg'                     then 2999
           when 'Tomatoes 1kg'                   then 2499
           when 'Cabbage Head'                   then 1999
           when 'Butternut 1kg'                  then 2299
           when 'Bananas 1kg'                    then 2199
           when 'Apples 1.5kg'                   then 3499
           when 'Carrots 1kg'                    then 1899
           when 'Sunflower Oil 750ml'            then 3499
           when 'Sunflower Oil 2L'               then 8499
           when 'Salt 1kg'                       then 1299
           when 'White Sugar 1kg'                then 2399
           when 'White Sugar 2.5kg'              then 5499
           when 'Tomato Sauce 700ml'             then 3499
           when 'Chakalaka 410g'                 then 1999
           when 'Aromat 200g'                    then 3299
           when 'Curry Powder 100g'              then 1699
           when 'Soup Powder 50g'                then 899
           when 'Rooibos Teabags 80s'            then 3999
           when 'Ceylon Teabags 100s'            then 4499
           when 'Instant Coffee 200g'            then 5999
           when 'Instant Coffee 750g'            then 17999
           when 'Cold Drink 2L'                  then 2699
           when 'Cold Drink 500ml'               then 1499
           when 'Orange Squash 2L'               then 4999
           when 'Bottled Water 5L'               then 2999
           when 'Bath Soap 175g'                 then 1599
           when 'Bath Soap 4-pack'               then 5499
           when 'Toothpaste 100ml'               then 2999
           when 'Toilet Paper 9-roll'            then 7999
           when 'Toilet Paper 4-roll'            then 3999
           when 'Roll-On Deodorant 50ml'         then 2999
           when 'Washing Powder 1kg'             then 4499
           when 'Washing Powder 2kg'             then 7999
           when 'Dishwashing Liquid 750ml'       then 3299
           when 'Shampoo 400ml'                  then 5999
           when 'A4 Exam Pad 72 page'            then 1899
           when 'A4 Lever Arch File'             then 4999
           when 'Ballpoint Pens 10-pack'         then 3999
           when 'USB Flash Drive 32GB'           then 14999
           when 'Scientific Calculator'          then 29999
         end as cents
    from product p
),
retailer_factor as (
  select retailer_id, name, retailer_type,
         case name
           when 'Boxer Superstores CBD' then 0.92
           when 'Shoprite Berea'        then 0.96
           when 'Checkers Overport'     then 1.00
           when 'Pick n Pay Musgrave'   then 1.06
           when 'Res Corner Tuckshop'   then 1.28
           when 'Campus Spaza'          then 1.24
         end as factor
    from retailer
)
insert into product_price (product_id, retailer_id, price_cents, is_current)
select b.product_id,
       r.retailer_id,
       -- round to the nearest 99c, the way shelf prices actually sit
       (round(b.cents * r.factor / 100.0)::bigint * 100) - 1,
       true
  from base_price b
  cross join retailer_factor r
 where b.cents is not null
   -- tuckshops stock only small, high-turnover items
   and (
     r.retailer_type = 'CHAIN'
     or b.name in (
       'White Bread Loaf 700g', 'Brown Bread Loaf 700g', 'Maize Meal 2.5kg',
       'Instant Noodles 70g', 'Eggs 6-pack', 'Pilchards in Tomato Sauce 400g',
       'Baked Beans 410g', 'Full Cream Milk 1L', 'Cold Drink 500ml',
       'Cold Drink 2L', 'Bath Soap 175g', 'Toilet Paper 4-roll',
       'Soup Powder 50g', 'Sunflower Oil 750ml', 'White Sugar 1kg',
       'Instant Coffee 200g', 'A4 Exam Pad 72 page'
     )
   );

-- FR9 DEMO DATA: three offers marked sponsored so the demotion shows. No
-- retailer has paid for anything; see
-- supabase/migrations/20260928120000_sponsored_offers.sql.
update product_price pp
   set is_sponsored = true
  from product p, retailer r
 where pp.product_id = p.product_id
   and pp.retailer_id = r.retailer_id
   and (p.name, r.name) in (
     ('Maize Meal 5kg', 'Pick n Pay Musgrave'),
     ('White Bread Loaf 700g', 'Pick n Pay Musgrave'),
     ('Full Cream Milk 1L', 'Checkers Overport')
   );

-- ============================================================
-- CHECKS
-- ============================================================

-- Every product should have at least one current price.
select count(*) as products_without_price
  from product p
 where not exists (
   select 1 from product_price pp
    where pp.product_id = p.product_id and pp.is_current
 );

-- The unit-price view is what FR6 ranks on. Spot-check maize meal:
-- the 10kg bag should win on R/kg even though it costs the most.
select name, retailer_name,
       price_cents, unit_price_cents, unit_label
  from product_unit_price
 where category = 'Staples' and name like 'Maize Meal%'
 order by unit_price_cents
 limit 10;

-- ============================================================
-- SECTION 3 — SCALABILITY FILLER (rubric evidence)
-- ============================================================
-- NFR7 claims the architecture supports 100,000+ SKUs. This
-- generates 50,000 synthetic products and one price each so you can
-- run a search and screenshot the measured latency.
--
-- Takes roughly 30-60 seconds. The rows are obviously synthetic
-- ('Test Product 40231') so they are easy to spot and easy to
-- delete before the demo.
--
-- UNCOMMENT TO RUN.

-- insert into product (name, brand, category, pack_size, pack_unit)
-- select
--   'Test Product ' || g,
--   'Brand ' || (g % 200),
--   (array['Staples','Protein','Dairy','Produce','Cooking',
--          'Beverages','Toiletries','Stationery'])[1 + (g % 8)],
--   round((1 + (g % 50) * 0.1)::numeric, 3),
--   (array['KG','L','UNIT'])[1 + (g % 3)]
-- from generate_series(1, 50000) g;
--
-- insert into product_price (product_id, retailer_id, price_cents, is_current)
-- select p.product_id,
--        (select retailer_id from retailer order by random() limit 1),
--        999 + (random() * 20000)::bigint,
--        true
--   from product p
--  where p.name like 'Test Product %';
--
-- -- Now measure. Run this and screenshot the plan's execution time.
-- explain analyze
-- select p.name, pp.price_cents
--   from product p
--   join product_price pp on pp.product_id = p.product_id and pp.is_current
--  where p.search_vector @@ plainto_tsquery('english', 'maize meal')
--  limit 20;
--
-- -- Fuzzy path, for a misspelled query (FR7):
-- explain analyze
-- select name, similarity(name, 'mielie meal') as score
--   from product
--  where name % 'mielie meal'
--  order by score desc
--  limit 20;
--
-- -- Remove the filler when you are done:
-- -- delete from product where name like 'Test Product %';