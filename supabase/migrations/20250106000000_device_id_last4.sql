-- Add device_id_last4 to license_devices so the account page can show
-- a recognisable suffix that matches what the extension stores locally.
-- Previously the UI derived last4 from the SHA-256 hash, which was
-- unreadable and could not be verified by the user.

alter table license_devices
  add column if not exists device_id_last4 text;
