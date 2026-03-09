# PixelCloak — Dev and Prod Environment Setup

PixelCloak uses two separate environments to ensure test traffic never pollutes production data.

---

## Environment Overview

| Aspect            | Dev                                      | Prod                                  |
|-------------------|------------------------------------------|---------------------------------------|
| Supabase project  | Separate project (e.g. `pixelcloak-dev`) | `pixelcloak-prod`                     |
| Website URL       | `http://localhost:3000` or Netlify preview | `https://pixelcloak.app`            |
| API base URL      | `https://<dev-ref>.supabase.co`          | `https://api.pixelcloak.app`          |
| Stripe keys       | `sk_test_...` / `pk_test_...`            | `sk_live_...` / `pk_live_...`         |
| Stripe webhooks   | Stripe CLI listener or test endpoint     | `https://api.pixelcloak.app/functions/v1/webhooks-payment` |
| Resend            | Resend test mode or same API key         | Production API key, verified domain   |
| LICENSE_ENCRYPTION_KEY | Separate dev key                    | Production key — never rotate lightly |

---

## Supabase Projects

Create two separate Supabase projects:

1. `pixelcloak-dev` — for local and staging development
2. `pixelcloak-prod` — for production only

Each project has its own:

- Postgres database
- Auth configuration
- Edge Functions
- API keys

**Never share service role keys between projects.**

---

## Frontend Environment Variables

Set in `apps/web/.env.local` (dev) or Netlify/Cloudflare environment settings (prod).

```
# Base URL for all edge function calls
NEXT_PUBLIC_API_BASE_URL=https://<project-ref>.supabase.co   # dev
NEXT_PUBLIC_API_BASE_URL=https://api.pixelcloak.app          # prod

# Supabase public credentials
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<anon-key>
```

---

## Supabase Edge Function Secrets

Set in `supabase/.env` (local) or via Supabase Dashboard → Project Settings → Edge Functions → Secrets (production).

```
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

STRIPE_SECRET_KEY=sk_test_...        # dev: test key
STRIPE_WEBHOOK_SECRET=whsec_...

LICENSE_ENCRYPTION_KEY=              # openssl rand -base64 32

RESEND_API_KEY=re_...
EMAIL_FROM=noreply@pixelcloak.app

SITE_URL=http://localhost:3000       # dev
SITE_URL=https://pixelcloak.app     # prod
```

---

## API Subdomain (Prod)

The production API is served at:

```
https://api.pixelcloak.app
```

This is a Cloudflare or Netlify proxy route pointing to the Supabase project's edge function URL:

```
https://<prod-ref>.supabase.co
```

To set this up:

1. Add a CNAME record in Cloudflare: `api.pixelcloak.app → <prod-ref>.supabase.co`
2. Configure the Supabase project's custom domain in the dashboard

The frontend only needs `NEXT_PUBLIC_API_BASE_URL=https://api.pixelcloak.app` — no code changes required.

---

## Netlify Sites

Create two Netlify sites:

1. **pixelcloak-dev** — deploys from `main` or a `dev` branch, preview environment
2. **pixelcloak-prod** — deploys from `main` after QA, production environment

Each site has its own environment variables configured in Netlify's UI.

---

## Stripe Configuration

**Dev:**

- Use Stripe test mode (`sk_test_...`, `pk_test_...`)
- Use the Stripe CLI to forward webhooks locally:
  ```
  stripe listen --forward-to localhost:54321/functions/v1/webhooks-payment
  ```
- The CLI provides a local `STRIPE_WEBHOOK_SECRET` to use in `supabase/.env`

**Prod:**

- Switch to Stripe live keys (`sk_live_...`, `pk_live_...`)
- Register the webhook endpoint in Stripe Dashboard:
  ```
  https://api.pixelcloak.app/functions/v1/webhooks-payment
  ```
- Copy the signing secret to the `STRIPE_WEBHOOK_SECRET` prod secret

---

## Deployment Flow

```
Developer pushes code
        │
        ▼
Netlify preview deploy (dev environment)
        │
        ▼
QA on preview URL
        │
        ▼
Merge to main
        │
        ▼
Netlify prod deploy (prod environment)
        │
        ▼
Supabase edge functions deployed:
  supabase functions deploy --project-ref <prod-ref>
```

---

## LICENSE_ENCRYPTION_KEY Notes

- Use a **separate key per environment** (dev key, prod key)
- Generate with: `openssl rand -base64 32`
- The prod key must never change unless all `license_key_encrypted` values in the database are re-encrypted
- If the key is compromised, rotate it and run a re-encryption migration
- Never commit either key to the repository

---

## Resend Configuration

Both environments can use the same Resend account but separate sender addresses if needed.

- Dev: optionally disable email sending or use a test address
- Prod: verify `pixelcloak.app` domain in Resend, use `noreply@pixelcloak.app`

See `docs/setup/supabase-email.md` for SMTP configuration.
