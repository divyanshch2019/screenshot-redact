-- Webhook events cleanup
-- Stripe only retries webhooks for up to 3 days, so processed events older
-- than 7 days serve no idempotency purpose and can be pruned.

create or replace function cleanup_old_webhook_events()
returns void
language sql
security definer
set search_path = public
as $$
  delete from webhook_events
  where processed_at < now() - interval '7 days';
$$;
