# PixelCloak Website and API Architecture

## 1. Goals

Build a lightweight website and API layer for PixelCloak that:

* markets the product and explains Pro value
* supports sign-in for paying users
* supports upgrades and license recovery
* exposes a small, secure API for extension license verification
* stays inexpensive and operationally simple
* lives in the same repository as the Chrome extension

## 2. Recommended stack

### Frontend website

* **Next.js** app in the same monorepo
* **Vercel** for hosting the site
* **Tailwind CSS** for fast styling
* Reuse PixelCloak extension design tokens where possible

### Backend / data / auth

* **Supabase**

  * Postgres
  * Auth
  * Edge Functions
  * optional Storage for brand assets or invoices later

### Payments

* **Paddle** as first recommendation
* **Gumroad** as low-effort fallback

## 3. Why this stack

### Why Next.js + Vercel

* very fast to build product pages and account pages
* free tier is enough for an early-stage launch
* easy custom domain support
* good DX and simple deploys from Git

### Why Supabase

* one place for auth, database, and serverless API logic
* reduces operational complexity vs separate DB + backend host
* easy row-level security and admin/server separation

### Why Paddle first

* merchant-of-record model reduces tax/compliance burden
* works better than a direct processor when you do not want to form an LLC yet
* better fit than rolling your own billing stack early

## 4. Recommended monorepo layout

```text
redactly/
  apps/
    extension/              # existing Chrome extension
    web/                    # Next.js marketing + account portal
  packages/
    ui/                     # shared UI primitives / tokens / icons
    config/                 # eslint, tsconfig, prettier shared config
    shared/                 # shared types, helpers, constants
  supabase/
    functions/
      verify-license/
      paddle-webhook/
      create-checkout-link/
      portal-session/
    migrations/
    seed.sql
  docs/
    architecture/
      website-api-architecture.md
    api/
      openapi.yaml
  README.md
  CLAUDE.md
  pnpm-workspace.yaml
  turbo.json
```

## 5. Website information architecture

### Public pages

#### `/`

Marketing home page.

Sections:

* hero: what PixelCloak does
* trust/value section: why privacy matters
* feature comparison: free vs pro
* demo screenshots / animated product mockup
* use cases: creators, support, engineers, recruiters, consultants
* pricing teaser
* CTA to upgrade
* FAQ
* footer

#### `/pricing`

Primary upgrade page.

Sections:

* free vs pro comparison
* examples of premium features
* pricing card
* refund / billing note
* CTA to sign in and upgrade

#### `/how-it-works`

Simple educational page.

Sections:

* install extension
* capture screenshot
* auto-detect sensitive data
* review and export
* unlock Pro for heavier use cases

#### `/privacy`

Privacy policy.

#### `/terms`

Terms of use.

#### `/refunds`

Refund / cancellation policy.

#### `/contact`

Support contact and license recovery guidance.

### Auth / account pages

#### `/login`

Single auth entry page.

Recommended auth options for v1:

* Google OAuth
* magic link email

GitHub login can be added later if your audience skews technical.

#### `/account`

Authenticated account home.

Sections:

* current plan
* license key masked view
* copy license action
* billing status
* upgrade / manage subscription CTA

Device management UI is not part of the MVP.
Device rotation is automatic — no manual device deactivation page is needed.

#### `/account/billing`

Billing state and checkout / manage subscription actions.

#### `/account/license`

License recovery and copy actions.

## 6. API surface

Keep API small.

### Public/extension-facing API

#### `POST /api/license/verify`

Used by the Chrome extension on startup and periodically.

Request:

```json
{
  "licenseKey": "RK-...",
  "deviceId": "local-device-uuid",
  "deviceName": "MacBook Chrome",
  "extensionVersion": "1.2.0"
}
```

Response:

```json
{
  "valid": true,
  "plan": "pro",
  "features": {
    "unlimitedDownloads": true,
    "customRegex": true,
    "advancedDetection": true,
    "customShortcut": true
  },
  "device": {
    "status": "active",
    "slotsUsed": 2,
    "maxDevices": 3
  },
  "reverifyAfterSeconds": 86400
}
```

Behavior:

* validate the license
* hash and compare license key server-side
* hash device ID before storage
* if device already known, update last seen
* if new device and slots available, activate it
* if new device and limit exceeded, automatically revoke oldest active device and activate new one (no user action required)

#### `POST /api/license/ping`

Optional lightweight periodic heartbeat.

Can be skipped in v1 if `verify` is already called at startup and every 24h.

### Authenticated website API

#### `GET /api/me`

Returns current logged-in user profile and plan summary.

#### `GET /api/account/license`

Returns masked license details and entitlement state.

#### `POST /api/billing/create-checkout-link`

Creates Paddle checkout link for upgrade.

#### `GET /api/billing/status`

Returns current billing/subscription/license status.

### Webhook endpoint

#### `POST /api/webhooks/paddle`

Receives payment lifecycle events.

Behavior:

* verify webhook signature
* handle purchase completed / subscription updated / refunded / canceled
* create or update license record
* mark entitlement active/inactive
* store processed event id for idempotency

## 7. Minimal auth recommendation

For v1, use:

* **Google OAuth**
* **email magic link**

Why:

* easiest user experience
* low support burden
* avoids password reset flows
* Supabase supports both cleanly

Do **not** add GitHub on day 1 unless you specifically want a developer-focused audience flow.

## 8. Data model (website + API scope)

### `profiles`

* `id` uuid pk = auth user id
* `email`
* `display_name`
* `avatar_url`
* `created_at`
* `updated_at`

### `licenses`

* `id`
* `user_id`
* `license_key_hash`
* `license_key_last4`
* `plan_code` (`free`, `pro`)
* `status` (`active`, `inactive`, `revoked`, `expired`)
* `max_devices` default 3
* `created_at`
* `updated_at`
* `last_verified_at`

### `license_devices`

* `id`
* `license_id`
* `device_id_hash`
* `device_name`
* `extension_version`
* `first_seen_at`
* `last_seen_at`
* `status` (`active`, `revoked`)

### `billing_customers`

* `id`
* `user_id`
* `provider` (`paddle`)
* `provider_customer_id`
* `created_at`

### `billing_orders`

* `id`
* `user_id`
* `provider`
* `provider_order_id`
* `provider_product_id`
* `amount`
* `currency`
* `status`
* `event_payload` jsonb
* `created_at`

### `webhook_events`

* `provider`
* `event_id`
* `event_type`
* `processed_at`
* unique(provider, event_id)

## 9. License activation model

### Source of truth

The server is the source of truth.

The extension may cache premium state locally for a short period, but it must be refreshed from the server regularly.

### Device strategy

* extension generates a stable local `deviceId` on first install
* send that on verification
* server stores only a hash of it
* max 3 active devices per license

### Activation rules

1. license exists and is active
2. if device already active, allow and update last_seen
3. if device is new and active device count < max, activate
4. if limit reached, automatically revoke the oldest active device, then activate the new one (no user action required)

## 10. Recommended license verification flow

### On extension startup

1. read `licenseKey` and `deviceId` from local storage
2. call `POST /api/license/verify`
3. if valid, unlock Pro and cache a short-lived entitlement locally
4. if invalid, downgrade to free mode

### Reverification

* on startup
* every 24 hours while extension is used
* optionally before premium export/download action if local cache is stale

### Offline behavior

For simplicity in v1:

* allow a short grace period using last successful verification timestamp
* after grace window expires, require online verification again

Recommended grace window:

* 3 to 7 days

## 11. Security design

### Core rules

* never trust `isPremium` from local storage alone
* never store raw license keys in DB
* hash license keys before saving
* hash device IDs before saving
* verify all payment webhooks server-side
* use admin/service role only inside Edge Functions
* do not expose direct DB write access from the extension

### Abuse reduction

* rate limit `/api/license/verify`
* log suspicious churn of device activations
* optionally add cooldown on device replacement later
* use opaque server-generated license keys

## 12. Cost-conscious deployment plan

### Best low-cost default

* **Vercel Hobby** for website
* **Supabase Free** to start
* **Paddle** for payment and tax handling

This is a strong early-stage setup.

### Why not host API on Vercel first

You could, but then you still need a database and auth backend.
Supabase Edge Functions keep auth, DB, and server functions together, which is simpler operationally.

## 13. Recommendation on payment provider

### Recommendation: Paddle first

Use Paddle first if your priority is simplicity without opening an LLC immediately.

Why:

* merchant-of-record model
* less tax/compliance work on your side
* good fit for software/digital products

### Fallback: Gumroad

Use Gumroad only if you want the absolute simplest launch and are okay with less control and a more creator-style workflow.

### Not first choice: direct Stripe setup

Stripe is excellent technically, but for your specific constraint of not opening an LLC yet and wanting minimal billing/compliance overhead, I would not make it the first recommendation for PixelCloak launch.

## 14. Implementation phases

### Phase 1

* homepage
* pricing page
* privacy/terms/refunds/contact
* login page
* account page
* license verify API
* payment webhook
* device limit enforcement

### Phase 2

* billing history
* resend/recover license UX
* better audit logs

### Phase 3

* coupon support
* referral support
* team plan / multi-seat licensing

## 15. Design direction for website

Match the extension visual system:

* modern, calm, privacy-first aesthetic
* strong whitespace
* geometric cards
* subtle emerald/teal privacy accents if aligned with extension
* golden-ratio-inspired content width and spacing rhythm
* polished but not overly startup-hype

## 16. CLAUDE/README updates to make next

When you provide the current files, update them to include:

### README additions

* monorepo structure
* local dev steps for `apps/web`
* Supabase local/dev setup
* env variables
* deploy steps for Vercel + Supabase
* payment webhook setup
* architecture summary

### CLAUDE.md additions

* repo conventions for monorepo layout
* where web code lives
* where edge functions live
* shared types strategy
* API-first rules for license verification
* security rules: never trust client premium state, never store raw license keys, always hash device IDs
* coding preference: simple patterns, minimal moving parts, no overengineering

## 17. Final recommendation

Build PixelCloak as:

* **Next.js on Vercel** for website
* **Supabase Auth + Postgres + Edge Functions** for account + API layer
* **Paddle** for billing
* all inside the **same repository** as the extension using a monorepo layout

That gives you the best balance of:

* low cost
* low ops burden
* solid licensing control
* future flexibility
