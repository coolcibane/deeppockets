-- ============================================================
-- Deep Pockets — schema_v4.sql
-- Target: Supabase (PostgreSQL 15+)
-- Group 25 | SODM401 / SFEN301
--
-- v4 = v3's Postgres port, RLS and search work, applied to the
-- full entity model the domain code actually uses.
--
-- Added over v3:
--   * user_pocket_template  — stable pocket identity across periods,
--                             which is what lets a carry-over land in
--                             the right pocket next month
--   * budget_pocket.carried_in_amount, rollover_policy
--   * pocket_rollover.action_taken
--   * savings_goal + sweep destination            (FR12)
--   * transaction_record.voided_at (soft delete), sync_status
--   * allowance.payout_status, source
--   * user_preference                             (FR14)
--   * shared_ledger / shared_ledger_member / shared_expense  (FR11)
--   * search_query_log                            (FR7 evidence)
--
-- Amended since:
--   * pocket_rollover UNIQUE (from_pocket_id)     — see
--     supabase/migrations/20260908120000_rollover_one_per_pocket.sql
--   * savings_goal.is_system                      — see
--     supabase/migrations/20260908130000_savings_goal_is_system.sql
--   * user_pocket_template.icon_key               — see
--     supabase/migrations/20260916090000_pocket_template_icon_key.sql
--   * shopping_list, shopping_list_item + RLS     — see
--     supabase/migrations/20260928100000_shopping_lists.sql (section 5b)
--   * updated_at on every table the app pushes    — see
--     supabase/migrations/20260928110000_sync_updated_at.sql
--   * product_price.is_sponsored (FR9)            — see
--     supabase/migrations/20260928120000_sponsored_offers.sql
--   * user_preference CATEGORY type + updated_at (FR14) — see
--     supabase/migrations/20260928130000_user_preference_sync.sql
--
-- Conventions:
--   * All money is BIGINT cents. Never float, never numeric.
--   * All enum-ish columns use CHECK (x IN (...)) with the exact
--     wire values in src/domain/models/enums.ts.
--   * Derived columns are maintained by trigger, never by the client.
--   * Tables use full words; transaction_record is not abbreviated.
-- ============================================================

create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- ============================================================
-- SECTION 1 — IDENTITY
-- ============================================================

-- Profile row. Identity itself lives in auth.users; this holds
-- app-level data only. No student number is stored: it is not
-- needed for any feature and collecting it would be an
-- unnecessary privacy risk (NFR6).
create table app_user (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  display_name  text not null check (length(display_name) between 1 and 60),
  onboarded_at  timestamptz,
  created_at    timestamptz not null default now()
);

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.app_user (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', 'Student')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- FR14. Preferences that feed recommendation ranking.
create table user_preference (
  preference_id  uuid primary key default gen_random_uuid(),
  user_id        uuid not null references app_user(user_id) on delete cascade,
  pref_type      text not null
                 check (pref_type in ('STYLE','COLOUR','STORE','HOBBY','QUESTIONNAIRE','CATEGORY')),
  pref_key       text not null,
  pref_value     text not null,
  created_at     timestamptz not null default now(),

  constraint preference_unique_per_user unique (user_id, pref_type, pref_key)
);

create index preference_user_idx on user_preference (user_id, pref_type);

-- ============================================================
-- SECTION 2 — POCKET TEMPLATES
-- ============================================================

-- FR3. The student's pocket configuration, independent of any one
-- period. budget_pocket is the per-period instance of a template.
--
-- This split is what makes carry-over work: "Groceries" in October
-- is a different budget_pocket row from "Groceries" in September,
-- but the same template_id, so period close knows where to send
-- the surplus.
create table user_pocket_template (
  template_id      uuid primary key default gen_random_uuid(),
  user_id          uuid not null references app_user(user_id) on delete cascade,
  name             text not null check (length(name) between 1 and 40),

  -- Decides FR5's lock (revised 2026-09-28, to the deck's rule): while any
  -- essential pocket is under a tenth remaining -- spent out or over
  -- included -- every non-essential pocket is locked, and spending from one
  -- takes the consent override. Essential pockets are never locked. Derived
  -- in the app at read time; nothing here stores it. User-settable,
  -- including on pockets the student invented: there is no fixed list of
  -- essentials.
  is_essential     boolean not null default false,

  -- Index into the ten-hue category ramp.
  colour_index     smallint not null default 0
                   check (colour_index between 0 and 9),

  -- The pocket's glyph, as a key from the frozen identity contract
  -- (docs/DESIGN_SYSTEM.md 7.14). The key is stored rather than the
  -- contract's index, so that a renumbering cannot silently repoint every
  -- pocket at a different glyph.
  --
  -- Not constrained to the 28 names: the contract is append-only, and a check
  -- listing them would need a migration every time one is added. The default
  -- is the contract's first entry, matching colour_index defaulting to 0.
  icon_key         text not null default 'shopping-basket'
                   check (length(icon_key) between 1 and 40),

  display_order    smallint not null default 0,

  rollover_policy  text not null default 'CARRY_OVER'
                   check (rollover_policy in ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET')),

  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),

  constraint template_name_unique_per_user unique (user_id, name)
);

create index template_user_idx on user_pocket_template (user_id) where is_active;

-- ============================================================
-- SECTION 3 — ALLOWANCE AND POCKETS
-- ============================================================

-- One row per monthly allowance period. Periods run first-Friday to
-- first-Friday, matching the NSFAS disbursement cycle, so they are
-- 28 to 35 days long. Nothing may assume 30.
create table allowance (
  allowance_id    uuid primary key default gen_random_uuid(),
  user_id         uuid not null references app_user(user_id) on delete cascade,
  amount_cents    bigint not null check (amount_cents > 0),
  period_start    date not null,
  period_end      date not null,

  payout_status   text not null default 'ACTIVE'
                  check (payout_status in ('ACTIVE','PENDING','DELAYED')),
  source          text not null default 'MANUAL'
                  check (source in ('MANUAL','IMPORTED')),

  is_closed       boolean not null default false,
  closed_at       timestamptz,
  created_at      timestamptz not null default now(),

  constraint allowance_period_valid check (period_end > period_start),
  constraint allowance_one_per_period unique (user_id, period_start)
);

create index allowance_user_idx on allowance (user_id, period_start desc);

-- The per-period instance of a template.
create table budget_pocket (
  pocket_id           uuid primary key default gen_random_uuid(),
  allowance_id        uuid not null references allowance(allowance_id) on delete cascade,
  template_id         uuid not null references user_pocket_template(template_id) on delete cascade,

  -- What the student assigned to this pocket this period.
  allocated_amount    bigint not null default 0 check (allocated_amount >= 0),

  -- What last period's close carried in. Counts toward BR-01's
  -- available total alongside the allowance itself.
  carried_in_amount   bigint not null default 0 check (carried_in_amount >= 0),

  -- Derived from the ledger. Maintained by trigger only; never
  -- written by the client. Denormalised deliberately so the home
  -- screen renders without aggregating the ledger (NFR2).
  spent_amount        bigint not null default 0 check (spent_amount >= 0),

  created_at          timestamptz not null default now(),

  constraint pocket_one_per_template_per_period unique (allowance_id, template_id)
);

create index pocket_allowance_idx on budget_pocket (allowance_id);
create index pocket_template_idx  on budget_pocket (template_id);

-- FR12. Savings goals, and the destination of a SWEEP_TO_SAVINGS
-- rollover.
create table savings_goal (
  goal_id           uuid primary key default gen_random_uuid(),
  user_id           uuid not null references app_user(user_id) on delete cascade,
  name              text not null check (length(name) between 1 and 60),
  target_amount     bigint not null check (target_amount > 0),
  saved_amount      bigint not null default 0 check (saved_amount >= 0),

  -- Where a sweep goes when the student nominated no goal. Partial
  -- unique index below enforces at most one per user.
  is_default_sweep  boolean not null default false,

  -- A holding pot the app created on the student's behalf, not a goal
  -- they set. Period close writes one of these when a retired pocket
  -- still holds money and there is no goal to sweep it into.
  --
  -- CONSUMERS MUST NOT render progress or completion state for a row
  -- with is_system = true: no progress bar, no percentage, no "goal
  -- reached". target_amount is CHECK (> 0) so a system goal still has
  -- to state a target, and the only figure available when one is
  -- created is the amount swept in — which makes saved_amount equal
  -- target_amount on day one. That is an artefact of the constraint,
  -- not an achievement, and showing it as one would be a lie about
  -- money the student never chose to save. Show the balance alone.
  is_system         boolean not null default false,

  target_date       date,
  achieved_at       timestamptz,
  created_at        timestamptz not null default now()
);

create unique index savings_goal_one_default_per_user
  on savings_goal (user_id) where is_default_sweep;

create index savings_goal_user_idx on savings_goal (user_id);

-- Recorded at period close: what actually happened to each pocket's
-- surplus. Distinct from rollover_policy, which is the intent — a
-- sweep with no goal configured is written down as the carry-over
-- it actually became.
create table pocket_rollover (
  rollover_id        uuid primary key default gen_random_uuid(),
  from_pocket_id     uuid not null references budget_pocket(pocket_id) on delete cascade,
  to_pocket_id       uuid references budget_pocket(pocket_id) on delete set null,
  to_goal_id         uuid references savings_goal(goal_id) on delete set null,
  amount_cents       bigint not null check (amount_cents > 0),

  action_taken       text not null
                     check (action_taken in ('CARRY_OVER','SWEEP_TO_SAVINGS','RESET')),

  closed_at          timestamptz not null default now(),

  -- A carry-over needs a destination pocket; a sweep needs a goal;
  -- a reset needs neither. This is the rule that stops a rollover
  -- row being written with nowhere for the money to have gone.
  constraint rollover_destination_matches_action check (
    (action_taken = 'CARRY_OVER'       and to_pocket_id is not null and to_goal_id is null) or
    (action_taken = 'SWEEP_TO_SAVINGS' and to_goal_id  is not null and to_pocket_id is null) or
    (action_taken = 'RESET'            and to_pocket_id is null    and to_goal_id is null)
  ),
  constraint rollover_distinct_pockets check (
    to_pocket_id is null or from_pocket_id <> to_pocket_id
  ),

  -- The second half of the idempotency guarantee. allowance.is_closed is the
  -- first half and is set in the same transaction as these rows; this is what
  -- holds if a close somehow runs past it. A pocket's surplus is moved once.
  constraint rollover_one_per_pocket unique (from_pocket_id)
);

-- No separate index on from_pocket_id: the unique constraint above already
-- creates one, and it serves the same lookups.

-- ============================================================
-- SECTION 4 — RETAIL CATALOGUE
-- ============================================================

create table retailer (
  retailer_id    uuid primary key default gen_random_uuid(),
  name           text not null unique,
  retailer_type  text not null default 'CHAIN'
                 check (retailer_type in ('CHAIN','TUCKSHOP')),
  latitude       double precision,
  longitude      double precision,
  campus_note    text,            -- e.g. 'Steve Biko campus, 400m'
  created_at     timestamptz not null default now()
);

create table product (
  product_id     uuid primary key default gen_random_uuid(),
  name           text not null,
  brand          text,
  category       text not null,

  -- Parsed pack size for unit-price standardisation (FR6). Null when
  -- the parser could not read a size, in which case the item is
  -- excluded from unit-price ranking rather than guessed at.
  pack_size      numeric(10,3) check (pack_size is null or pack_size > 0),
  pack_unit      text check (pack_unit in ('KG','L','UNIT')),

  created_at     timestamptz not null default now(),

  search_vector  tsvector generated always as (
    to_tsvector('english',
      coalesce(name,'') || ' ' ||
      coalesce(brand,'') || ' ' ||
      coalesce(category,'')
    )
  ) stored,

  -- Either both size fields are present or neither is.
  constraint product_pack_size_complete check (
    (pack_size is null and pack_unit is null) or
    (pack_size is not null and pack_unit is not null)
  )
);

create index product_search_idx   on product using gin (search_vector);
create index product_trgm_idx     on product using gin (name gin_trgm_ops);
create index product_category_idx on product (category);

-- Price is per retailer and changes over time, so it is split out of
-- product. Only one row per product/retailer may be current.
create table product_price (
  price_id      uuid primary key default gen_random_uuid(),
  product_id    uuid not null references product(product_id) on delete cascade,
  retailer_id   uuid not null references retailer(retailer_id) on delete cascade,
  price_cents   bigint not null check (price_cents > 0),
  observed_at   timestamptz not null default now(),
  is_current    boolean not null default true,
  -- FR9: a paid placement, demoted by the ranking and labelled on the row.
  -- See supabase/migrations/20260928120000_sponsored_offers.sql.
  is_sponsored  boolean not null default false
);

create unique index price_one_current_per_pair
  on product_price (product_id, retailer_id) where is_current;

create index price_lookup_idx  on product_price (product_id, retailer_id);
create index price_current_idx on product_price (is_current, price_cents);

-- FR7 evidence. Logging queries lets you show measured search
-- latency against NFR2 rather than claiming it.
create table search_query_log (
  query_id      uuid primary key default gen_random_uuid(),
  user_id       uuid not null references app_user(user_id) on delete cascade,
  raw_query     text not null,
  rewritten     text,
  result_count  integer not null default 0,
  latency_ms    integer,
  used_ai       boolean not null default false,
  created_at    timestamptz not null default now()
);

create index search_log_user_idx on search_query_log (user_id, created_at desc);

-- ============================================================
-- SECTION 5 — LEDGER
-- ============================================================

-- BR-02: every expense maps to exactly one pocket. Enforced by
-- NOT NULL on pocket_id. There is no user_id column: ownership
-- derives through pocket -> allowance -> user, which removes the
-- transitive dependency flagged in the v2 review.
create table transaction_record (
  transaction_id   uuid primary key default gen_random_uuid(),
  pocket_id        uuid not null references budget_pocket(pocket_id) on delete cascade,
  product_id       uuid references product(product_id) on delete set null,
  retailer_id      uuid references retailer(retailer_id) on delete set null,

  amount_cents     bigint not null check (amount_cents > 0),
  description      text check (description is null or length(description) <= 120),
  occurred_at      timestamptz not null default now(),

  entry_method     text not null default 'MANUAL'
                   check (entry_method in ('MANUAL','OCR')),

  -- FR4. Below 0.80 the app must have shown the manual fallback form.
  ocr_confidence   numeric(4,3) check (ocr_confidence between 0 and 1),

  -- BR-05. Set when the student used the two-step override to spend
  -- from a locked pocket. Surfaced back to them in the monthly review.
  was_override     boolean not null default false,
  override_reason  text,

  -- Soft delete. A voided line stays in the ledger so that the
  -- recomputation of spent_amount stays auditable, and so that
  -- FR15's right-to-delete can be honoured without destroying the
  -- integrity of past periods.
  voided_at        timestamptz,

  -- NFR3. Offline-first: rows are written locally first and
  -- reconciled on sync.
  sync_status      text not null default 'SYNCED'
                   check (sync_status in ('PENDING','SYNCED','CONFLICT')),

  created_at       timestamptz not null default now(),

  constraint override_reason_required
    check (not was_override or override_reason is not null),
  constraint ocr_confidence_present_for_ocr
    check (entry_method <> 'OCR' or ocr_confidence is not null)
);

create index txn_pocket_idx  on transaction_record (pocket_id, occurred_at desc)
  where voided_at is null;
create index txn_product_idx on transaction_record (product_id)
  where product_id is not null;
create index txn_sync_idx    on transaction_record (sync_status)
  where sync_status <> 'SYNCED';

-- ------------------------------------------------------------
-- spent_amount maintenance. This is the explicit update rule that
-- prevents the derived column drifting from the ledger. Voiding a
-- row is treated as a removal, which is what makes soft delete
-- safe.
-- ------------------------------------------------------------
create or replace function sync_pocket_spent()
returns trigger
language plpgsql
as $$
declare
  old_effect bigint := 0;
  new_effect bigint := 0;
begin
  -- A voided row contributes nothing.
  if (tg_op in ('UPDATE','DELETE')) then
    old_effect := case when old.voided_at is null then old.amount_cents else 0 end;
  end if;

  if (tg_op in ('INSERT','UPDATE')) then
    new_effect := case when new.voided_at is null then new.amount_cents else 0 end;
  end if;

  if (tg_op = 'UPDATE' and old.pocket_id <> new.pocket_id) then
    update budget_pocket
       set spent_amount = greatest(0, spent_amount - old_effect)
     where pocket_id = old.pocket_id;
    update budget_pocket
       set spent_amount = spent_amount + new_effect
     where pocket_id = new.pocket_id;
  else
    update budget_pocket
       set spent_amount = greatest(0, spent_amount - old_effect + new_effect)
     where pocket_id = coalesce(new.pocket_id, old.pocket_id);
  end if;

  return null;
end;
$$;

create trigger txn_sync_spent
  after insert or update or delete on transaction_record
  for each row execute function sync_pocket_spent();

-- ------------------------------------------------------------
-- BR-01: total allocation across a period's pockets cannot exceed
-- the allowance plus everything carried in.
-- ------------------------------------------------------------
create or replace function check_allocation_ceiling()
returns trigger
language plpgsql
as $$
declare
  other_allocated bigint;
  total_carried   bigint;
  period_amount   bigint;
begin
  select coalesce(sum(allocated_amount), 0),
         coalesce(sum(carried_in_amount), 0)
    into other_allocated, total_carried
    from budget_pocket
   where allowance_id = new.allowance_id
     and pocket_id is distinct from new.pocket_id;

  select amount_cents into period_amount
    from allowance where allowance_id = new.allowance_id;

  if other_allocated + new.allocated_amount
     > period_amount + total_carried + new.carried_in_amount then
    raise exception
      'BR-01 violated: allocating % would exceed the % available for this period',
      new.allocated_amount,
      period_amount + total_carried + new.carried_in_amount;
  end if;

  return new;
end;
$$;

create trigger pocket_allocation_ceiling
  before insert or update on budget_pocket
  for each row execute function check_allocation_ceiling();

-- ============================================================
-- SECTION 5b — SHOPPING LISTS (added 2026-09-28)
-- ============================================================
-- Defined, with their RLS policies, in
-- supabase/migrations/20260928100000_shopping_lists.sql; not repeated
-- here so there is one copy to keep right. A list runs against a
-- template (so it survives period close), and its items carry the
-- handset catalogue's text ids rather than foreign keys.

-- ============================================================
-- SECTION 6 — SHARED LEDGER (FR11, Res-Mate)
-- ============================================================

-- BR-03 and FR11: roommates share a cost-splitting ledger and have
-- zero visibility into each other's pockets, balances or private
-- transactions. Nothing in this section joins to budget_pocket or
-- transaction_record — the isolation is structural, not a filter
-- somebody remembered to apply.
create table shared_ledger (
  ledger_id   uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 1 and 60),
  created_by  uuid not null references app_user(user_id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table shared_ledger_member (
  ledger_id  uuid not null references shared_ledger(ledger_id) on delete cascade,
  user_id    uuid not null references app_user(user_id) on delete cascade,
  joined_at  timestamptz not null default now(),
  primary key (ledger_id, user_id)
);

create index ledger_member_user_idx on shared_ledger_member (user_id);

create table shared_expense (
  expense_id    uuid primary key default gen_random_uuid(),
  ledger_id     uuid not null references shared_ledger(ledger_id) on delete cascade,
  paid_by       uuid not null references app_user(user_id) on delete cascade,
  amount_cents  bigint not null check (amount_cents > 0),
  description   text not null check (length(description) between 1 and 120),
  occurred_at   timestamptz not null default now(),
  settled_at    timestamptz,
  created_at    timestamptz not null default now()
);

create index shared_expense_ledger_idx on shared_expense (ledger_id, occurred_at desc);

-- ============================================================
-- SECTION 7 — WELFARE (FR10)
-- ============================================================

create table welfare_service (
  service_id    uuid primary key default gen_random_uuid(),
  name          text not null,
  service_type  text not null
                check (service_type in ('FOOD_GARDEN','MEAL_VOUCHER','PEER_TUTORING')),
  description   text,
  contact_info  text,
  is_active     boolean not null default true
);

-- BR-03: welfare activity must never surface to peers. There is no
-- join from this table to shared_ledger or any social feature, and
-- RLS restricts every row to its own requester.
create table welfare_request (
  request_id   uuid primary key default gen_random_uuid(),
  user_id      uuid not null references app_user(user_id) on delete cascade,
  service_id   uuid not null references welfare_service(service_id) on delete cascade,
  status       text not null default 'SUBMITTED'
               check (status in ('SUBMITTED','RECEIVED','ACTIONED','CLOSED')),
  note         text,
  created_at   timestamptz not null default now()
);

create index welfare_request_user_idx on welfare_request (user_id, created_at desc);

-- ============================================================
-- SECTION 8 — ROW LEVEL SECURITY
-- ============================================================

alter table app_user             enable row level security;
alter table user_preference      enable row level security;
alter table user_pocket_template enable row level security;
alter table allowance            enable row level security;
alter table budget_pocket        enable row level security;
alter table savings_goal         enable row level security;
alter table pocket_rollover      enable row level security;
alter table transaction_record   enable row level security;
alter table search_query_log     enable row level security;
alter table shared_ledger        enable row level security;
alter table shared_ledger_member enable row level security;
alter table shared_expense       enable row level security;
alter table welfare_request      enable row level security;
alter table retailer             enable row level security;
alter table product              enable row level security;
alter table product_price        enable row level security;
alter table welfare_service      enable row level security;

-- --- Direct ownership -----------------------------------------
create policy own_profile on app_user
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy own_preferences on user_preference
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy own_templates on user_pocket_template
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy own_allowance on allowance
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy own_savings_goal on savings_goal
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy own_search_log on search_query_log
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy own_welfare_request on welfare_request
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- --- Ownership through a join ---------------------------------
create policy own_pocket on budget_pocket
  for all using (
    exists (select 1 from allowance a
             where a.allowance_id = budget_pocket.allowance_id
               and a.user_id = auth.uid())
  )
  with check (
    exists (select 1 from allowance a
             where a.allowance_id = budget_pocket.allowance_id
               and a.user_id = auth.uid())
  );

create policy own_rollover on pocket_rollover
  for all using (
    exists (select 1 from budget_pocket p
              join allowance a on a.allowance_id = p.allowance_id
             where p.pocket_id = pocket_rollover.from_pocket_id
               and a.user_id = auth.uid())
  );

create policy own_transaction on transaction_record
  for all using (
    exists (select 1 from budget_pocket p
              join allowance a on a.allowance_id = p.allowance_id
             where p.pocket_id = transaction_record.pocket_id
               and a.user_id = auth.uid())
  )
  with check (
    exists (select 1 from budget_pocket p
              join allowance a on a.allowance_id = p.allowance_id
             where p.pocket_id = transaction_record.pocket_id
               and a.user_id = auth.uid())
  );

-- --- Shared ledger: visible to members only -------------------
-- Membership is checked through a SECURITY DEFINER helper. A policy
-- on shared_ledger_member that queries shared_ledger_member would
-- recurse; the function breaks that cycle.
create or replace function is_ledger_member(target_ledger uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from shared_ledger_member
     where ledger_id = target_ledger
       and user_id = auth.uid()
  );
$$;

create policy member_sees_ledger on shared_ledger
  for select using (is_ledger_member(ledger_id));

create policy creator_manages_ledger on shared_ledger
  for all using (auth.uid() = created_by) with check (auth.uid() = created_by);

create policy own_membership on shared_ledger_member
  for select using (user_id = auth.uid() or is_ledger_member(ledger_id));

create policy member_sees_expense on shared_expense
  for all using (is_ledger_member(ledger_id))
  with check (is_ledger_member(ledger_id) and paid_by = auth.uid());

-- --- Public reference data: read-only to signed-in users -------
-- No insert/update/delete policy exists, so the client physically
-- cannot write to these tables. Catalogue changes are server-side
-- only.
create policy catalogue_read_retailer on retailer
  for select to authenticated using (true);

create policy catalogue_read_product on product
  for select to authenticated using (true);

create policy catalogue_read_price on product_price
  for select to authenticated using (true);

create policy welfare_services_read on welfare_service
  for select to authenticated using (is_active);

-- ============================================================
-- SECTION 9 — HELPER VIEW
-- ============================================================

-- FR6. Normalises every current price to R/kg, R/L or R/unit so
-- products of different pack sizes are comparable. Computed, not
-- stored, so it can never disagree with price and pack size.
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

-- ============================================================
-- SECTION 10 — WELFARE SEED
-- ============================================================
-- Contact details are placeholders until confirmed with the
-- relevant DUT offices. The literal string is deliberate: it is
-- visible in the app, so placeholder contacts cannot ship by
-- accident.

insert into welfare_service (name, service_type, description, contact_info) values
  ('Campus Food Garden', 'FOOD_GARDEN',
   'Student-run food garden providing fresh produce at no cost to registered students.',
   'PENDING VERIFICATION — DUT Student Services'),
  ('Emergency Meal Voucher', 'MEAL_VOUCHER',
   'Short-term grocery voucher for students facing immediate food insecurity. Applications are confidential.',
   'PENDING VERIFICATION — DUT Financial Aid Office'),
  ('Peer Tutoring Programme', 'PEER_TUTORING',
   'Paid tutoring work for senior students, and free academic support for those who need it.',
   'PENDING VERIFICATION — Faculty Office');

-- ============================================================
-- END
-- ============================================================