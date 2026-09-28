-- FR14: the app now writes user_preference. It had 0 rows and no client.
--
-- * CATEGORY joins the preference types: a favourite aisle, beside STORE for
--   a favourite shop. The app's pref_key for both is its bundled catalogue's
--   text id or category name, as shopping_list_item carries text ids.
-- * QUESTIONNAIRE rows are onboarding's answers (pref_key the question id,
--   pref_value the option id).
-- * updated_at, as every table the app pushes has (see
--   20260928110000_sync_updated_at.sql), backfilled from created_at.
begin;

alter table user_preference drop constraint user_preference_pref_type_check;
alter table user_preference add constraint user_preference_pref_type_check
  check (pref_type in ('STYLE','COLOUR','STORE','HOBBY','QUESTIONNAIRE','CATEGORY'));

alter table user_preference add column updated_at timestamptz;
update user_preference set updated_at = created_at;
alter table user_preference
  alter column updated_at set not null,
  alter column updated_at set default now();

commit;
