-- ============================================================
-- shopping_list, shopping_list_item
--
-- Lists: a list of things to buy, run against one pocket. schema_v4
-- had no list tables; the local SQLite schema gains the same two in
-- src/db/migrations/0003_shopping_lists.sql, column for column.
--
-- A list is linked to a TEMPLATE, not to a budget_pocket: a list
-- outlives the month it was started in, and next month's Groceries
-- is a different budget_pocket with the same template. The client
-- runs the total against the template's pocket in the current period.
--
-- A list is done when its shop has been logged as a spend:
-- logged_transaction_id and logged_at. Set null if that line is
-- ever deleted — transaction_record rows are voided, not deleted, so
-- in practice it stays.
--
-- product_id and retailer_id on an item are the handset's catalogue
-- ids (e.g. 'prd-white-bread-loaf-700g'), not this database's uuids,
-- so they are text and not foreign keys. The catalogue ships inside
-- the app and is replaced by app migrations; a list must survive that.
-- ============================================================

begin;

create table shopping_list (
  list_id                uuid primary key default gen_random_uuid(),
  user_id                uuid not null references app_user(user_id) on delete cascade,
  template_id            uuid not null references user_pocket_template(template_id) on delete cascade,
  name                   text not null check (length(name) between 1 and 60),
  logged_transaction_id  uuid references transaction_record(transaction_id) on delete set null,
  logged_at              timestamptz,
  created_at             timestamptz not null default now()
);

create index shopping_list_user_idx on shopping_list (user_id, logged_at);

create table shopping_list_item (
  item_id      uuid primary key default gen_random_uuid(),
  list_id      uuid not null references shopping_list(list_id) on delete cascade,
  product_id   text,
  retailer_id  text,
  name         text not null check (length(name) between 1 and 120),
  quantity     integer not null default 1 check (quantity > 0),
  -- Shelf price each, as seen when the line was added. Null for a typed
  -- line with no price given.
  price_cents  bigint check (price_cents is null or price_cents > 0),
  checked_at   timestamptz,
  position     integer not null default 0,
  created_at   timestamptz not null default now()
);

create index shopping_list_item_list_idx on shopping_list_item (list_id, position);

alter table shopping_list      enable row level security;
alter table shopping_list_item enable row level security;

-- A list is its owner's, and may only point at the owner's own template —
-- without the second half, a student could run a list against someone
-- else's pocket id and read nothing, but still write a row naming it.
create policy own_list on shopping_list
  for all using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (select 1 from user_pocket_template t
                 where t.template_id = shopping_list.template_id
                   and t.user_id = auth.uid())
  );

-- An item is its list's owner's.
create policy own_list_item on shopping_list_item
  for all using (
    exists (select 1 from shopping_list l
             where l.list_id = shopping_list_item.list_id
               and l.user_id = auth.uid())
  )
  with check (
    exists (select 1 from shopping_list l
             where l.list_id = shopping_list_item.list_id
               and l.user_id = auth.uid())
  );

commit;
