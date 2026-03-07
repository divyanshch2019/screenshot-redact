-- Seed data for local development
-- Test license key: RDX-TEST-1234-AAAA
-- Hash generated with: encode(digest('RDX-TEST-1234-AAAA', 'sha256'), 'hex')

create extension if not exists pgcrypto;

insert into licenses (
    id,
    user_id,
    license_key_hash,
    license_key_last4,
    plan,
    status,
    max_devices
) values (
    '00000000-0000-0000-0000-000000000001',
    null,
    encode(digest('RDX-TEST-1234-AAAA', 'sha256'), 'hex'),
    'AAAA',
    'pro',
    'active',
    3
) on conflict (license_key_hash) do nothing;
