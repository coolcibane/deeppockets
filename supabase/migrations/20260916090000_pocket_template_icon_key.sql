-- ============================================================
-- user_pocket_template.icon_key
--
-- The pocket's glyph. Until now a pocket carried a colour but no
-- icon, so the picker's second choice ("Colour, then icon" —
-- docs/DESIGN_SYSTEM.md 7.14) had nowhere to be saved and every
-- screen had to supply a glyph of its own.
--
-- Stored as the key from the identity contract rather than the
-- contract's index. The contract is frozen and append-only so an
-- index would be stable in theory, but a key cannot be repointed by
-- a renumbering at all, and it reads in a query.
--
-- No check against the 28 names: the contract is append-only, and
-- listing them here would mean a migration each time one is added.
-- The length check is the same one name carries.
--
-- Backfill: existing rows take the default, which is the contract's
-- first entry and matches colour_index defaulting to 0. A student's
-- existing pockets therefore all show shopping-basket until they
-- choose otherwise, which is visible and correctable rather than
-- wrong in a way nobody can see.
-- ============================================================

begin;

alter table user_pocket_template
  add column icon_key text not null default 'shopping-basket'
    check (length(icon_key) between 1 and 40);

comment on column user_pocket_template.icon_key is
  'Lucide glyph key from the frozen identity contract (DESIGN_SYSTEM 7.14). '
  'Not constrained to the 28 names, because the contract is append-only.';

commit;
