-- FR10 / BR-03 / NFR5: welfare requests that are not linked to anyone.
--
-- schema_v4's welfare_request carried user_id and an RLS policy on it, which
-- contradicts the deck's own design note: requests are deliberately unlinked
-- from app_user. It had 0 rows. It is replaced by a table with no user
-- column at all.
--
-- How a request works now:
--   * The app makes a random code (e.g. DP-7K3M-Q9X4) and keeps it on the
--     phone, in the keychain. The server stores only the code's SHA-256.
--   * The student shows the code at the office. Staff find the request by
--     hashing the code they are shown, and update its status by hand (see
--     docs/WELFARE_REQUESTS.md). Nothing is sent to any office automatically:
--     welfare_service's contact details are still placeholders.
--   * The app checks a request's status with its code, through a function.
--
-- Clients cannot read or write the table: RLS is on and there is no policy.
-- The two functions below are the only way in. They require a signed-in
-- session, to keep anonymous junk out, but store nothing about who called.
-- (Supabase's API gateway logs which session called which function, and
-- when; the table does not.)
begin;

drop table if exists welfare_request;

create table welfare_request (
  request_id  uuid primary key default gen_random_uuid(),
  -- SHA-256 of the student's code, lowercase hex. The code itself is never stored.
  code_hash   text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  service_id  uuid not null references welfare_service(service_id) on delete restrict,
  status      text not null default 'SUBMITTED'
              check (status in ('SUBMITTED','RECEIVED','ACTIONED','CLOSED')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table welfare_request enable row level security;
revoke all on welfare_request from anon, authenticated;

create or replace function submit_welfare_request(p_service_id uuid, p_code_hash text)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  made timestamptz;
begin
  if auth.uid() is null then
    raise exception 'sign in to ask for support' using errcode = '42501';
  end if;
  if not exists (select 1 from welfare_service where service_id = p_service_id and is_active) then
    raise exception 'that service is not offered' using errcode = '22023';
  end if;
  insert into welfare_request (code_hash, service_id)
  values (p_code_hash, p_service_id)
  returning created_at into made;
  return made;
end;
$$;

create or replace function welfare_request_status(p_code_hash text)
returns table (service_id uuid, status text, created_at timestamptz, updated_at timestamptz)
language sql
security definer
stable
set search_path = public
as $$
  select r.service_id, r.status, r.created_at, r.updated_at
    from welfare_request r
   where r.code_hash = p_code_hash
     and auth.uid() is not null;
$$;

revoke all on function submit_welfare_request(uuid, text) from public, anon;
revoke all on function welfare_request_status(text) from public, anon;
grant execute on function submit_welfare_request(uuid, text) to authenticated;
grant execute on function welfare_request_status(text) to authenticated;

commit;
