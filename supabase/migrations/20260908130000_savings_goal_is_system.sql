-- ============================================================
-- savings_goal.is_system
--
-- Marks a goal the app created on the student's behalf rather than
-- one they set themselves. Period close writes one — named
-- "Carried over" — when a retired pocket still holds money and there
-- is no goal to sweep it into, because discarding the balance is not
-- an option and there is nowhere else to put it.
--
-- The flag exists so the UI can tell the two apart. target_amount is
-- CHECK (target_amount > 0) and stays that way, so a system goal has
-- to state a target; the only figure the close knows is the amount
-- swept in, which leaves saved_amount equal to target_amount from the
-- moment the row is written. Rendered as an ordinary goal that reads
-- as 100% complete — an achievement the student never worked for and
-- never asked for. is_system is what lets a consumer suppress that.
--
-- CONSUMERS MUST NOT render progress or completion state for a row
-- with is_system = true. Show the balance alone.
--
-- Backfill: every row that exists today was created by a student
-- through the goals screen — the close could not write one before
-- this release — so the default of false is correct for all of them
-- and no data migration is needed.
-- ============================================================

begin;

alter table savings_goal
  add column is_system boolean not null default false;

comment on column savings_goal.is_system is
  'True for a goal the app created on the student''s behalf (period '
  'close sweeping a retired pocket with nowhere else to go). Consumers '
  'must not render progress or completion state for these: saved_amount '
  'equals target_amount by construction, which is an artefact of the '
  'target_amount > 0 constraint and not an achievement.';

commit;
