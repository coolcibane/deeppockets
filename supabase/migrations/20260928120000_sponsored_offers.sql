-- FR9: sponsored offers, so the demotion in src/domain/rules/recommendation.ts
-- (x0.55, applied last) has data to bite on. Per offer, not per product: a
-- retailer pays for its own shelf.
alter table product_price
  add column if not exists is_sponsored boolean not null default false;

-- DEMO DATA. These three are marked sponsored to show the demotion working;
-- no retailer has paid for anything. None is the cheapest per unit for its
-- product, so the demotion is visible rather than hidden by price. The app's
-- bundled catalogue sets the same three (src/db/migrations/0005).
update product_price pp
   set is_sponsored = true
  from product p, retailer r
 where pp.product_id = p.product_id
   and pp.retailer_id = r.retailer_id
   and pp.is_current
   and (p.name, r.name) in (
     ('Maize Meal 5kg', 'Pick n Pay Musgrave'),
     ('White Bread Loaf 700g', 'Pick n Pay Musgrave'),
     ('Full Cream Milk 1L', 'Checkers Overport')
   );

-- The unit-price view carries it too. A view can only gain columns at the
-- end, so it goes last.
create or replace view product_unit_price as
select
  pp.price_id,
  p.product_id,
  p.name,
  p.brand,
  p.category,
  r.retailer_id,
  r.name           as retailer_name,
  r.retailer_type,
  pp.price_cents,
  p.pack_size,
  p.pack_unit,
  case
    when p.pack_size is null then null
    else round(pp.price_cents / p.pack_size)
  end              as unit_price_cents,
  case p.pack_unit
    when 'KG'   then 'kg'
    when 'L'    then 'L'
    when 'UNIT' then 'unit'
  end              as unit_label,
  pp.observed_at,
  pp.is_sponsored
from product_price pp
  join product  p on p.product_id  = pp.product_id
  join retailer r on r.retailer_id = pp.retailer_id
where pp.is_current;
