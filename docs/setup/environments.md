# PixelCloak — Dev and Prod Environment Setup

PixelCloak uses two separate environments to ensure test traffic never pollutes production data.

---

## Environment Overview

| Aspect            | Dev                                      | Prod                                  |
|-------------------|------------------------------------------|---------------------------------------|
| Supabase project  | Separate project (e.g. `pixelcloak-dev`) | `pixelcloak-prod`                     |
| Website URL       | `http://localhost:3000` or Netlify preview | `https://pixelcloak.app`            |
| API base URL      | `https://piogbhhcpvqfybtbvdoi.supabase.co` | `https://uslwvsggmnmnpycrcjjx.supabase.co` |
| Stripe keys       | `sk_test_...` / `pk_test_...`            | `sk_live_...` / `pk_live_...`         |
| Stripe webhooks   | Stripe CLI listener or test endpoint     | `https://uslwvsggmnmnpycrcjjx.supabase.co/functions/v1/webhooks-payment` |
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

Set in `apps/web/.env.local` (dev) or Netlify environment settings (prod).

```
# API base URL — Supabase project URL directly (custom domains deferred until launch)
NEXT_PUBLIC_API_BASE_URL=https://piogbhhcpvqfybtbvdoi.supabase.co   # dev
NEXT_PUBLIC_API_BASE_URL=https://uslwvsggmnmnpycrcjjx.supabase.co   # prod

# Supabase Auth SDK — always the raw supabase.co project URL
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<anon-key>
```

---

## Supabase Auth Redirect URLs

After creating each Supabase project, configure the allowed redirect URLs in the dashboard:

**Dev** (`pixelcloak-dev`): Supabase Dashboard → Authentication → URL Configuration
```
Site URL:             https://dev.pixelcloak.app
Additional redirects: https://dev.pixelcloak.app/**
                      http://localhost:3000/**
                      https://pixelcloak-dev.netlify.app/**
```

**Prod** (`pixelcloak-prod`): Supabase Dashboard → Authentication → URL Configuration
```
Site URL:             https://pixelcloak.app
Additional redirects: https://pixelcloak.app/**
```

Without these, OAuth callbacks and magic link emails will fail with "redirect URL not allowed".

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

SITE_URL=https://dev.pixelcloak.app   # dev
SITE_URL=https://pixelcloak.app      # prod
```

---

## API Subdomain (Future)

Custom API subdomains (`api.pixelcloak.app`, `api-dev.pixelcloak.app`) are deferred until launch.
Supabase custom domains require a paid plan upgrade.

When ready to enable:
1. Upgrade Supabase plan
2. Add a CNAME in Cloudflare: `api.pixelcloak.app → uslwvsggmnmnpycrcjjx.supabase.co`
3. Configure custom domain in Supabase Dashboard → Project Settings → Custom Domains
4. Update `NEXT_PUBLIC_API_BASE_URL` and `VITE_API_BASE_URL` in all environments to the new subdomain
5. No other code changes required — all API calls go through those two env vars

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
  https://uslwvsggmnmnpycrcjjx.supabase.co/functions/v1/webhooks-payment
  ```
- Copy the signing secret to the `STRIPE_WEBHOOK_SECRET` prod secret

---

## Branch Strategy

Three branch tiers — no exceptions:

| Branch | Purpose | Deploys to |
|---|---|---|
| `feature/*` | Individual features or fixes | Local only |
| `dev-release` | Integration + QA staging | Netlify dev (`dev.pixelcloak.app`) |
| `main` | Production-ready, stable | Netlify prod (`pixelcloak.app`) |

**Rules:**
- Never push directly to `main`
- `main` only receives merges from `dev-release`
- `dev-release` only receives merges from `feature/*` branches
- All deployments are **manual** — nothing deploys automatically on push

---

## Starting a New Feature

```bash
# 1. Always branch off main (not dev-release)
git checkout main
git pull origin main
git checkout -b feature/your-feature-name

# 2. Work, commit as usual
git add <files>
git commit -m "..."

# 3. When ready for dev testing, merge to dev-release
git checkout dev-release
git pull origin dev-release
git merge feature/your-feature-name
git push origin dev-release

# 4. Deploy to dev and test (see Deploy to Dev below)

# 5. When QA passes, merge dev-release into main
git checkout main
git merge dev-release
git push origin main

# 6. Deploy to prod (see Deploy to Prod below)

# 7. Clean up the feature branch
git branch -d feature/your-feature-name
git push origin --delete feature/your-feature-name
```

---

## Deploy to Dev

```bash
# Link to the dev Netlify site (only needed once per machine)
echo '{"siteId":"accb5348-a53f-48a0-8367-dbbe13cb013b"}' > .netlify/state.json

# Build and deploy to dev
netlify deploy --build
```

The preview URL (`pixelcloak-dev.netlify.app`) updates immediately.
After deploying, if edge functions changed, also run:

```bash
supabase functions deploy --no-verify-jwt --project-ref piogbhhcpvqfybtbvdoi
```

---

## Deploy to Prod

```bash
# Link to the prod Netlify site
echo '{"siteId":"21261401-13e4-463e-bcfb-44028d74d207"}' > .netlify/state.json

# Build and deploy to prod (--prod publishes to the live URL)
netlify deploy --build --prod
```

After deploying, if edge functions changed, also run:

```bash
supabase functions deploy --no-verify-jwt --project-ref uslwvsggmnmnpycrcjjx
```

---

## Rollback

**Prod rollback — one click:**
Netlify keeps a full deploy history. Go to:
`Netlify Dashboard → pixelcloak → Deploys → pick a previous deploy → Publish deploy`

**Prod rollback via git:**
```bash
git checkout main
git revert -m 1 <merge-commit-hash>
git push origin main
# then: netlify deploy --build --prod
```

**Dev rollback:**
Don't merge to `main`. Reset `dev-release` if needed:
```bash
git checkout dev-release
git reset --hard origin/main   # resets dev-release to match prod
git push --force origin dev-release
```

---

## Deployment Flow (Visual)

```
feature/xyz  ──merge──▶  dev-release  ──merge──▶  main
                               │                     │
                     netlify deploy --build   netlify deploy --build --prod
                               │                     │
                     pixelcloak-dev.netlify.app   pixelcloak.app
                     supabase deploy (dev-ref)    supabase deploy (prod-ref)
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
