-- Backfill profiles for all auth users who existed before the
-- on_auth_user_created trigger (migration 20250104) was created.
-- The trigger only fires on new INSERT events, so existing rows in
-- auth.users never got a corresponding profiles row.

insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;
