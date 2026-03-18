-- Row-Level Security policies
-- All edge functions use service_role key which bypasses RLS — these policies
-- act as defense-in-depth to prevent any accidental direct anon-key DB access
-- from exposing cross-user data.

-- profiles
alter table profiles enable row level security;

create policy "profiles_owner_select"
  on profiles for select
  using (auth.uid() = id);

create policy "profiles_owner_update"
  on profiles for update
  using (auth.uid() = id);

-- licenses
alter table licenses enable row level security;

create policy "licenses_owner_select"
  on licenses for select
  using (auth.uid() = user_id);

-- license_devices
alter table license_devices enable row level security;

create policy "license_devices_owner_select"
  on license_devices for select
  using (
    exists (
      select 1 from licenses
      where licenses.id = license_devices.license_id
        and licenses.user_id = auth.uid()
    )
  );

-- billing_orders
alter table billing_orders enable row level security;

create policy "billing_orders_owner_select"
  on billing_orders for select
  using (auth.uid() = user_id);

-- webhook_events: internal only — no user access via anon key
alter table webhook_events enable row level security;
