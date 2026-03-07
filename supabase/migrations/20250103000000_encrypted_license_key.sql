-- Add encrypted license key column for secure retrieval via account API.
-- The raw license key is stored in reversible AES-256-GCM encrypted form.
-- Existing hash and last4 columns remain unchanged.

alter table licenses add column license_key_encrypted text;
