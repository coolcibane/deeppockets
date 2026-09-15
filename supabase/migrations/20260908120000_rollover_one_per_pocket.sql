-- ============================================================
-- pocket_rollover: one row per pocket, enforced.
--
-- allowance.is_closed is the first half of the period close's
-- idempotency guarantee — it is set inside the same transaction as
-- the rollover rows, so a second close sees it and does nothing.
-- This is the second half: if a close ever runs past that flag,
-- the database still refuses to move a pocket's surplus twice.
--
-- The local SQLite schema has carried UNIQUE (from_pocket_id) since
-- the schema was written (src/db/schema.ts, idx_rollover_from). The
-- server only had a plain index, so the two disagreed about whether
-- a double close was possible. This closes that gap.
-- ============================================================

begin;

-- A duplicate here means a close already ran twice and a surplus was
-- recorded as moving twice. That is a money question, not a schema
-- question, so this stops rather than deleting a financial record on
-- its own initiative. Reconcile the rows, then re-run.
do $$
declare
  duplicate_pockets bigint;
begin
  select count(*) into duplicate_pockets
    from (
      select from_pocket_id
        from pocket_rollover
       group by from_pocket_id
      having count(*) > 1
    ) as duplicates;

  if duplicate_pockets > 0 then
    raise exception
      'pocket_rollover has % pocket(s) with more than one rollover row; '
      'reconcile them before applying this migration '
      '(select from_pocket_id from pocket_rollover group by 1 having count(*) > 1)',
      duplicate_pockets;
  end if;
end;
$$;

alter table pocket_rollover
  add constraint rollover_one_per_pocket unique (from_pocket_id);

-- The unique constraint creates its own index on from_pocket_id, so
-- the old one is now redundant and just costs writes.
drop index if exists rollover_from_idx;

commit;
