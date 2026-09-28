-- ============================================================
-- updated_at on every table the handset pushes.
--
-- The app writes locally first (NFR3) and pushes later. To push safely
-- it has to be able to tell when the server's copy of a row is newer
-- than the phone's — the same student on a second phone, say — and
-- refuse to overwrite it. That needs something to compare, and until
-- now the server had nothing: no table carried a modification time.
--
-- The phone stamps updated_at on every local write (src/db/schema.ts,
-- syncColumns) and sends it with the row. The rule is last writer
-- wins by that stamp: a row whose server copy has a later updated_at
-- is not overwritten; the phone marks it CONFLICT and says so.
--
-- Backfill: existing rows take created_at (closed_at for a rollover,
-- which has no created_at), not now(). A backfill of now() would make
-- every existing row newer than the phone's copy of it, and the first
-- push from every handset would be all conflicts.
--
-- No trigger bumps updated_at on the server: the only writer is the
-- app, and the app sends the time of the student's own change. A
-- trigger stamping now() would move every pushed row past the phone's
-- copy, and the next change from that phone would look like a conflict.
-- ============================================================

begin;

alter table app_user             add column updated_at timestamptz;
alter table user_pocket_template add column updated_at timestamptz;
alter table allowance            add column updated_at timestamptz;
alter table budget_pocket        add column updated_at timestamptz;
alter table savings_goal         add column updated_at timestamptz;
alter table pocket_rollover      add column updated_at timestamptz;
alter table transaction_record   add column updated_at timestamptz;
alter table shopping_list        add column updated_at timestamptz;
alter table shopping_list_item   add column updated_at timestamptz;

update app_user             set updated_at = created_at;
update user_pocket_template set updated_at = created_at;
update allowance            set updated_at = created_at;
update budget_pocket        set updated_at = created_at;
update savings_goal         set updated_at = created_at;
update pocket_rollover      set updated_at = closed_at;
update transaction_record   set updated_at = created_at;
update shopping_list        set updated_at = created_at;
update shopping_list_item   set updated_at = created_at;

alter table app_user             alter column updated_at set not null, alter column updated_at set default now();
alter table user_pocket_template alter column updated_at set not null, alter column updated_at set default now();
alter table allowance            alter column updated_at set not null, alter column updated_at set default now();
alter table budget_pocket        alter column updated_at set not null, alter column updated_at set default now();
alter table savings_goal         alter column updated_at set not null, alter column updated_at set default now();
alter table pocket_rollover      alter column updated_at set not null, alter column updated_at set default now();
alter table transaction_record   alter column updated_at set not null, alter column updated_at set default now();
alter table shopping_list        alter column updated_at set not null, alter column updated_at set default now();
alter table shopping_list_item   alter column updated_at set not null, alter column updated_at set default now();

commit;
