-- Auto-create a profile row when a new user is created via Supabase Auth.
--
-- Without this trigger, profiles must be inserted manually. If a user
-- completes a Stripe checkout before their profile exists, billing-create-checkout
-- sets metadata.user_id but the webhook cannot find a matching profiles row,
-- causing the license to be created with user_id = NULL (unlinked).
--
-- With this trigger, any login/signup immediately creates the profile row,
-- ensuring subsequent webhook calls can link the license correctly.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
