# Supabase Local Setup

## Prerequisites

Install the Supabase CLI:

```bash
brew install supabase/tap/supabase
```

Verify installation:

```bash
supabase --version
```

Docker must be running (Supabase local uses containers).

## Start local Supabase

From the repo root:

```bash
supabase start
```

This starts Postgres, Auth, Studio, and all local services. On first run it pulls Docker images — this takes a few minutes.

Output includes local credentials:

```
API URL: http://localhost:54321
DB URL: postgresql://postgres:postgres@localhost:54322/postgres
Studio URL: http://localhost:54323
anon key: <key>
service_role key: <key>
```

## Apply migrations

```bash
supabase db reset
```

This drops and recreates the local database, then runs all files in `supabase/migrations/` in order, followed by `supabase/seed.sql`.

To apply migrations without resetting:

```bash
supabase db push
```

## Verify tables

Open Studio at http://localhost:54323 and check the Table Editor, or query directly:

```bash
psql postgresql://postgres:postgres@localhost:54322/postgres -c "\dt"
```

Expected tables: `profiles`, `licenses`, `license_devices`, `billing_orders`, `webhook_events`.

## Seed data

`supabase/seed.sql` inserts a test license for local development:

- License key: `RDX-TEST-1234-AAAA`
- Plan: `pro`, status: `active`, max_devices: `3`

Run manually if needed:

```bash
psql postgresql://postgres:postgres@localhost:54322/postgres -f supabase/seed.sql
```

## Stop local Supabase

```bash
supabase stop
```

## Create a new migration

```bash
supabase migration new <name>
```

This creates a new timestamped file in `supabase/migrations/`. Add your SQL, then run `supabase db reset` to apply.
