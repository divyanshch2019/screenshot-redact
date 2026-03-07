-- Add device-bound activation token fields to license_devices.
-- Activation tokens allow startup re-verification without the raw license key,
-- preventing trivial license sharing between devices.

alter table license_devices
  add column activation_token_hash text,
  add column activation_token_issued_at timestamptz;

-- Fast lookup by token hash during Mode B (startup verification)
create index idx_license_devices_token_hash
  on license_devices(activation_token_hash)
  where activation_token_hash is not null;
