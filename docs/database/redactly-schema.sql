-- PixelCloak Supabase Database Schema

-- ============================================
-- Profiles
-- ============================================

create table profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    email text not null,
    name text,
    created_at timestamptz default now()
);

-- ============================================
-- Licenses
-- ============================================

create table licenses (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references profiles(id),
    license_key_hash text not null unique,
    license_key_last4 text not null,
    -- AES-256-GCM encrypted license key. Format: base64(12-byte IV || ciphertext).
    -- Decrypted only when returning the key to the authenticated owner via account API.
    license_key_encrypted text,
    plan text not null default 'pro',
    status text not null default 'active',
    max_devices integer default 3,
    created_at timestamptz default now(),
    updated_at timestamptz default now()
);

-- ============================================
-- License Devices
-- ============================================

create table license_devices (
    id uuid primary key default gen_random_uuid(),
    license_id uuid references licenses(id) on delete cascade,
    device_id_hash text not null,
    device_name text,
    extension_version text,
    first_seen timestamptz default now(),
    last_seen timestamptz default now(),
    status text default 'active',
    -- Device-bound activation token (hashed). Enables startup re-verification
    -- without the raw license key, preventing trivial license sharing.
    activation_token_hash text,
    activation_token_issued_at timestamptz
);

create index idx_license_devices_license on license_devices(license_id);

-- ============================================
-- Billing Orders
-- ============================================

create table billing_orders (
    id uuid primary key default gen_random_uuid(),
    user_id uuid references profiles(id),
    provider text not null,
    provider_order_id text,
    amount integer,
    currency text,
    status text,
    created_at timestamptz default now()
);

-- ============================================
-- Webhook Events
-- ============================================

create table webhook_events (
    id uuid primary key default gen_random_uuid(),
    provider text,
    event_id text,
    processed_at timestamptz default now()
);

create unique index idx_webhook_unique
on webhook_events(provider, event_id);