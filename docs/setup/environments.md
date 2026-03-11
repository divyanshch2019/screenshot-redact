# PixelCloak — Dev and Prod Environment Setup

PixelCloak uses two separate environments to ensure test traffic never pollutes production data.

---

## Environment Overview

| Aspect            | Dev                                      | Prod                                  |
|-------------------|------------------------------------------|---------------------------------------|
| Supabase project  | `pixelcloak-dev` (`piogbhhcpvqfybtbvdoi`) | `pixelcloak-prod` (`uslwvsggmnmnpycrcjjx`) |
| Netlify site      | `pixelcloak-dev.netlify.app`             | `pixelcloak.app`                      |
| Website URL       | `http://localhost:3000` or `https://pixelcloak-dev.netlify.app` | `https://pixelcloak.app` |
| API base URL      | `https://piogbhhcpvqfybtbvdoi.supabase.co` | `https://uslwvsggmnmnpycrcjjx.supabase.co` |
| Stripe keys       | `sk_test_...` / `pk_test_...`            | `sk_live_...` / `pk_live_...`         |
| Stripe webhooks   | Stripe sandbox endpoint (see below)      | `https://uslwvsggmnmnpycrcjjx.supabase.co/functions/v1/webhooks-payment` |
| Resend            | Same API key, same sender                | Same API key, same sender             |
| LICENSE_ENCRYPTION_KEY | Separate dev key (generated)        | Production key — never rotate lightly |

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
EMAIL_FROM=noreply-dev@pixelcloak.app   # dev
EMAIL_FROM=noreply@pixelcloak.app       # prod

SITE_URL=https://pixelcloak-dev.netlify.app   # dev
SITE_URL=https://pixelcloak.app               # prod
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

- Use Stripe test/sandbox mode (`sk_test_...`, `pk_test_...`)
- Register a dev webhook endpoint in Stripe Dashboard → Sandbox → Webhooks:
  ```
  https://piogbhhcpvqfybtbvdoi.supabase.co/functions/v1/webhooks-payment
  ```
  Copy the signing secret (`whsec_...`) and set it:
  ```
  supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_... --project-ref piogbhhcpvqfybtbvdoi
  ```
- Alternatively, forward webhooks locally with the Stripe CLI:
  ```
  stripe listen --forward-to http://localhost:54321/functions/v1/webhooks-payment
  ```
  The CLI prints a temporary `whsec_` secret — set it as above.

**Prod:**

- Switch to Stripe live keys (`sk_live_...`, `pk_live_...`)
- Register the webhook endpoint in Stripe Dashboard → Webhooks:
  ```
  https://uslwvsggmnmnpycrcjjx.supabase.co/functions/v1/webhooks-payment
  ```
- Copy the signing secret to the `STRIPE_WEBHOOK_SECRET` prod secret:
  ```
  supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_... --project-ref uslwvsggmnmnpycrcjjx
  ```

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
Supabase edge functions deployed (see commands below)
```

### Edge Function Deployment Commands

Always deploy with `--no-verify-jwt`. This disables Supabase's built-in JWT gate so the
functions receive every request and apply their own auth logic internally.
(Without this flag, Supabase rejects calls that don't carry a valid user JWT — which
breaks webhook endpoints, license-verify, and any unauthenticated flows.)

**Dev:**
```bash
supabase functions deploy --no-verify-jwt --project-ref piogbhhcpvqfybtbvdoi
```

**Prod:**
```bash
supabase functions deploy --no-verify-jwt --project-ref uslwvsggmnmnpycrcjjx
```

**Both at once:**
```bash
supabase functions deploy --no-verify-jwt --project-ref piogbhhcpvqfybtbvdoi &
supabase functions deploy --no-verify-jwt --project-ref uslwvsggmnmnpycrcjjx &
wait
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
