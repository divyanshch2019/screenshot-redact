# PixelCloak — Technical Architecture Report

---

## 1. Repository Structure

```
redactly/
├── public/
│   └── manifest.json                   # Chrome extension manifest v3
├── src/                                # Extension source
│   ├── background.ts                   # Service worker
│   ├── popup/
│   │   ├── index.html
│   │   └── Popup.tsx
│   ├── editor/
│   │   └── index.html + Editor.tsx
│   ├── settings/
│   │   ├── index.html
│   │   └── Settings.tsx
│   └── core/
│       ├── premiumGate/index.ts        # License activation + verification
│       ├── usageLimiter/index.ts       # Daily export quota
│       ├── detection/                  # Regex detection engine
│       └── redaction/                  # Canvas redaction
├── apps/
│   └── web/                            # Next.js marketing + portal
│       ├── lib/
│       │   ├── api.ts                  # apiFetch helper + API_BASE_URL
│       │   ├── auth.ts                 # getAccessToken helper
│       │   └── supabase.ts             # Supabase client
│       └── pages/
│           ├── index.tsx               # Landing
│           ├── pricing.tsx
│           ├── login.tsx               # Magic-link auth
│           └── account/
│               ├── index.tsx           # Account overview
│               └── license.tsx         # License retrieval + copy
├── supabase/
│   ├── functions/
│   │   ├── _shared/
│   │   │   └── crypto.ts               # AES-256-GCM encrypt/decrypt
│   │   ├── webhooks-payment/index.ts
│   │   ├── billing-create-checkout/index.ts
│   │   ├── account-me/index.ts
│   │   ├── account-license/index.ts
│   │   ├── license-verify/index.ts     # Legacy combined function (kept for compatibility)
│   │   ├── license-activate/index.ts   # Extension: first-time activation
│   │   └── license-validate/index.ts   # Extension: startup re-verification
│   ├── migrations/
│   │   ├── 20250101000000_initial_schema.sql
│   │   ├── 20250102000000_activation_tokens.sql
│   │   └── 20250103000000_encrypted_license_key.sql
│   ├── deno.d.ts                       # Ambient Deno type declarations for VSCode
│   └── tsconfig.json
├── docs/
│   ├── setup/environments.md           # Dev/prod configuration guide
│   └── email/
│       ├── pixelcloak-auth-email.html  # Supabase magic-link template
│       └── pixelcloak-purchase-email.html # Reference purchase email
├── dist/                               # Vite build output (extension)
├── .env.example                        # Root env vars (extension build)
├── apps/web/.env.example
├── supabase/.env.example
├── vite.config.ts                      # Extension build config
├── package.json                        # Monorepo root
└── CLAUDE.md                           # Engineering rules
```

**Build system**: The extension is built with Vite 6 from the monorepo root. The web app uses Next.js built separately under `apps/web`. There is no shared build pipeline or workspace linking — `package.json` scripts in root delegate to `apps/web` with `cd` commands.

---

## 2. Database Schema

### `profiles`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK, FK → `auth.users(id)` ON DELETE CASCADE |
| `email` | `text` | NOT NULL |
| `name` | `text` | nullable |
| `created_at` | `timestamptz` | DEFAULT now() |

### `licenses`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK, DEFAULT gen_random_uuid() |
| `user_id` | `uuid` | FK → `profiles(id)`, nullable (unlinked purchase) |
| `license_key_hash` | `text` | NOT NULL, UNIQUE |
| `license_key_last4` | `text` | NOT NULL |
| `license_key_encrypted` | `text` | nullable (added migration 20250103) |
| `plan` | `text` | NOT NULL, DEFAULT `'pro'` |
| `status` | `text` | NOT NULL, DEFAULT `'active'` (`active` \| `revoked` \| `expired`) |
| `max_devices` | `integer` | DEFAULT 3 |
| `created_at` | `timestamptz` | DEFAULT now() |
| `updated_at` | `timestamptz` | DEFAULT now() |

### `license_devices`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK, DEFAULT gen_random_uuid() |
| `license_id` | `uuid` | FK → `licenses(id)` ON DELETE CASCADE |
| `device_id_hash` | `text` | NOT NULL |
| `device_name` | `text` | nullable |
| `extension_version` | `text` | nullable |
| `activation_token_hash` | `text` | nullable (added migration 20250102) |
| `activation_token_issued_at` | `timestamptz` | nullable |
| `first_seen` | `timestamptz` | DEFAULT now() |
| `last_seen` | `timestamptz` | DEFAULT now() |
| `status` | `text` | DEFAULT `'active'` (`active` \| `revoked`) |

**Indexes**:
- `idx_license_devices_license` — `(license_id)`
- `idx_license_devices_device_hash` — `(device_id_hash)`
- `idx_license_devices_token_hash` — `(activation_token_hash) WHERE activation_token_hash IS NOT NULL` (partial index for Mode B lookups)

### `billing_orders`

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `user_id` | `uuid` | FK → `profiles(id)`, nullable |
| `provider` | `text` | NOT NULL (`'stripe'`) |
| `provider_order_id` | `text` | nullable |
| `amount` | `integer` | cents |
| `currency` | `text` | nullable |
| `status` | `text` | nullable |
| `created_at` | `timestamptz` | DEFAULT now() |

### `webhook_events` (idempotency)

| Column | Type | Constraints |
|---|---|---|
| `id` | `uuid` | PK |
| `provider` | `text` | nullable |
| `event_id` | `text` | nullable |
| `processed_at` | `timestamptz` | DEFAULT now() |

**Index**: `idx_webhook_unique` — UNIQUE on `(provider, event_id)`

---

## 3. License System Implementation

### Key format

`RDX-XXXX-XXXX-XXXX` — 3 segments of 4 characters from alphabet `A-Z0-9`, generated with `crypto.getRandomValues`. The `license_key_last4` stores the final 4 characters.

### Storage strategy (three representations)

| Representation | Column | Purpose | Reversible |
|---|---|---|---|
| SHA-256 hex hash | `license_key_hash` | Lookup during activation | No |
| Last 4 chars | `license_key_last4` | User identification display | N/A |
| AES-256-GCM ciphertext | `license_key_encrypted` | Owner retrieval via account portal | Yes |

**Pre-migration licenses**: Licenses created before migration 20250103 have `license_key_encrypted = NULL`. The API returns `licenseKey: null` for these rows. The web portal shows a masked fallback (`RDX-···· -···· -XXXX`) and directs the user to their purchase email.

### Activation token scheme

- At activation, the server generates `crypto.randomUUID()` (or 32-byte random hex in `license-verify`)
- SHA-256 hash is stored in `activation_token_hash`
- Raw token is returned once to the extension and stored in `chrome.storage.local.activationToken`
- Subsequent verifications submit `{ activationToken, deviceId }` — server hashes both and looks up the device record
- No new token is issued on re-verification (token reuse until next activation cycle)

### Device rotation

- `max_devices = 3` per license
- When `active_count >= max_devices` and a new device activates, the device with the oldest `first_seen` (or `activation_token_issued_at` in `license-activate`) is automatically set to `status = 'revoked'`
- No user-facing error is shown

### Grace period

- `VERIFY_INTERVAL_MS = 24h` — reverification is skipped if last check was < 24 hours ago
- `GRACE_PERIOD_MS = 7 days` — on network failure, premium state is preserved for up to 7 days before downgrade
- On explicit server rejection (`valid: false`), `activationToken` is cleared immediately, triggering the activation screen on next popup open

---

## 4. Edge Functions

All functions run on Deno Edge Runtime. ESM imports use `https://esm.sh/`. TypeScript types for Deno globals are provided via `supabase/functions/deno.d.ts`.

### `webhooks-payment`

- **Method**: POST (no auth header required)
- **CORS**: None (Stripe calls this server-to-server)
- **Request**: Raw body + `stripe-signature` header
- **Flow**:
  1. Validates `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `LICENSE_ENCRYPTION_KEY`
  2. Reads raw body before parsing (Stripe signature requires exact bytes)
  3. Constructs and verifies Stripe event via `stripe.webhooks.constructEventAsync`
  4. Ignores all events except `checkout.session.completed`
  5. Idempotency check: `SELECT id FROM webhook_events WHERE provider='stripe' AND event_id=?`
  6. Extracts `customer_email` from `session.customer_email ?? session.customer_details.email`
  7. Resolves `user_id`: from `session.metadata.user_id` (authenticated flow) or `profiles.email` lookup (unauthenticated)
  8. Generates license key → SHA-256 hash → last4 → AES-256-GCM encryption
  9. Inserts into `licenses` (all three key representations)
  10. Inserts into `billing_orders`
  11. Inserts into `webhook_events` (marks processed)
  12. Sends purchase email via Resend with plaintext key
- **Response**: `{ received: true }` on success; `{ error }` on failure

### `billing-create-checkout`

- **Method**: POST
- **CORS**: Origin `https://pixelcloak.app`
- **Auth**: Requires `Authorization: Bearer <supabase-jwt>`
- **Flow**:
  1. Validates JWT via user-scoped Supabase client
  2. Creates Stripe Checkout session: one-time payment, $9.99 USD
  3. Sets `metadata.user_id = user.id` for webhook linkage
  4. `success_url = ${SITE_URL}/account?payment=success`
  5. `cancel_url = ${SITE_URL}/pricing?payment=cancel`
- **Response**: `{ checkoutUrl: string }`
- **Stripe API version**: `2024-06-20`

### `account-me`

- **Method**: GET
- **CORS**: Origin `https://pixelcloak.app`
- **Auth**: Requires `Authorization: Bearer <supabase-jwt>`
- **Flow**: Validates JWT, returns authenticated user identity
- **Response**: `{ id: string, email: string }`

### `account-license`

- **Method**: GET
- **CORS**: Origin `https://pixelcloak.app`
- **Auth**: Requires `Authorization: Bearer <supabase-jwt>`
- **Env required**: `LICENSE_ENCRYPTION_KEY`
- **Flow**:
  1. Validates JWT via user-scoped client
  2. Queries `licenses` with service role client, filtered by `user_id`
  3. If `license_key_encrypted` is non-null, decrypts with `decryptLicense()`
  4. Returns full key or `null` for legacy rows
- **Response**: `{ plan, licenseKey: string|null, licenseLast4, status, maxDevices }`
- **Error responses**: `{ error: 'UNAUTHORIZED' }` 401, `{ error: 'No license found' }` 404, `{ error: 'INTERNAL_ERROR' }` 500

### `license-activate` (extension-facing)

- **Method**: POST
- **CORS**: `*` (called from Chrome extension service worker)
- **Auth**: None
- **Request**: `{ licenseKey: string, deviceId: string, deviceName?: string }`
- **Flow**:
  1. SHA-256(licenseKey) → lookup in `licenses`
  2. Validate `status === 'active'`
  3. SHA-256(deviceId)
  4. Generate `crypto.randomUUID()` → SHA-256 → store as `activation_token_hash`
  5. If device already exists: update token + `last_seen`
  6. If new device and at limit: revoke oldest by `activation_token_issued_at ASC`
  7. Insert new device
- **Response (success)**: `{ activationToken, plan, licenseLast4, maxDevices }`
- **Response (failure)**: `{ error: 'LICENSE_INVALID' | 'LICENSE_REVOKED' | 'LICENSE_EXPIRED' }`

### `license-validate` (extension-facing)

- **Method**: POST
- **CORS**: `*`
- **Auth**: None
- **Request**: `{ activationToken: string, deviceId: string }`
- **Flow**:
  1. SHA-256(activationToken) + SHA-256(deviceId)
  2. Lookup `license_devices` by both hashes + `status='active'`
  3. Lookup linked `licenses` record, check status
  4. Update `last_seen`
- **Response (success)**: `{ valid: true, plan: string }`
- **Response (failure)**: `{ valid: false, error: 'LICENSE_INVALID' | 'LICENSE_REVOKED' | 'LICENSE_EXPIRED' }`

### `license-verify` (legacy, kept for compatibility)

- **Method**: POST
- **CORS**: Origin `https://pixelcloak.app`
- **Auth**: None
- **Request**: `{ licenseKey?, activationToken?, deviceId, deviceName?, extensionVersion? }`
- **Mode A** (licenseKey provided): Full activation flow, same logic as `license-activate` plus `extensionVersion` tracking and `featuresForPlan()` in response
- **Mode B** (activationToken provided): Verification flow, same as `license-validate`
- **Response (Mode A)**: `{ valid, plan, activationToken, device: { status, slotsUsed, maxDevices }, features, reverifyAfterSeconds: 86400 }`
- **Response (Mode B)**: `{ valid, plan, device, features, reverifyAfterSeconds: 86400 }`
- **Note**: The new split functions (`license-activate`, `license-validate`) are used by the extension. This function is not called by current extension code but remains deployed.

---

## 5. Extension Architecture

### Manifest v3

```json
{
  "manifest_version": 3,
  "permissions": ["activeTab", "storage", "tabs", "scripting"],
  "host_permissions": ["<all_urls>"],
  "action": { "default_popup": "src/popup/index.html" },
  "options_page": "src/settings/index.html",
  "background": { "service_worker": "background.js", "type": "module" },
  "commands": { "capture-redactly": { "suggested_key": { "default": "Alt+Shift+S" } } }
}
```

### Build

Vite 6 with `@vitejs/plugin-react`. Four entry points compiled to `dist/`:
- `popup.js` → from `src/popup/index.html`
- `editor.js` → from `src/editor/index.html`
- `settings.js` → from `src/settings/index.html`
- `background.js` → from `src/background.ts`

Output uses `entryFileNames: '[name].js'` (no content hash).

### Service worker (`src/background.ts`)

**Lifecycle**:
- `onInstalled` → `ensureDeviceId()` + `verifyOnStartup()`
- `onStartup` → `verifyOnStartup()`

**Capture flow**:
1. `CAPTURE_VISIBLE_TAB` message or `Alt+Shift+S` command triggers `captureCurrentTab()`
2. `chrome.scripting.executeScript` injects `extractDOMBlocks()` into the active tab — walks DOM tree, collects visible text nodes with bounding rects
3. `chrome.tabs.captureVisibleTab` captures screenshot as PNG data URL
4. Generates a 32-char random hex token; stores `{ image, domBlocks }` in `pendingData` Map
5. Opens `src/editor/index.html?token=<token>` in a new tab

**Editor data handoff**:
- Editor connects via `chrome.runtime.connect({ name: 'redactly-editor' })`
- Sends `{ type: 'EDITOR_HELLO', token }` message
- Background responds with `{ type: 'EDITOR_DATA', payload: { image, domBlocks } }`
- `pendingData` entry deleted after handoff (no persistence)

### Popup (`src/popup/Popup.tsx`)

**State machine** — `activated: boolean | null`:
- `null` = loading (blank shell rendered)
- `false` = no `activationToken` in storage → renders `<ActivationScreen>`
- `true` = activated → renders capture UI

**ActivationScreen**: Input for license key (format hint `RDX-XXXX-XXXX-XXXX`), Enter key support, calls `activateLicense()`, shows error string on failure. Link to `https://pixelcloak.app/pricing`.

**Main UI**:
- "Capture Visible Tab" button → `chrome.runtime.sendMessage({ type: 'CAPTURE_VISIBLE_TAB' })`
- Usage display: reads `isPremium`, `usageCount`, `lastUsageDate`, `dailyLimit` from storage
- Settings button → `chrome.runtime.openOptionsPage()`
- "Upgrade to Pro" button (free users only) → `chrome.runtime.openOptionsPage()`
- Keyboard shortcut display: `Alt + Shift + S`

### Core services

**`src/core/premiumGate/index.ts`**:
- `API_URL` from `import.meta.env.VITE_API_URL`
- `activateLicense(licenseKey)` — POST to `/functions/v1/license-activate`; on success writes `{ isPremium: true, activationToken, licenseLast4, lastLicenseVerification }` to storage
- `verifyOnStartup()` — skips if < 24h since last check; POST to `/functions/v1/license-validate`; on network failure honours 7-day grace period; on explicit rejection clears `activationToken: ''`
- `ensureDeviceId()` — reads or generates `crypto.randomUUID()` into `chrome.storage.local.deviceId`

**`src/core/usageLimiter/index.ts`**:
- `DEFAULT_DAILY_LIMIT = 5`
- `canExport()` — returns `{ allowed, remaining }`; premium bypasses check; compares `lastUsageDate` to today (ISO date string)
- `recordExport()` — increments `usageCount`; resets to 0 if `lastUsageDate` changed
- `getDailyLimit()` — reads configurable `dailyLimit` from storage

### `chrome.storage.local` schema

| Key | Type | Purpose |
|---|---|---|
| `deviceId` | `string` (UUID) | Stable device identifier |
| `isPremium` | `boolean` | Cached premium state |
| `activationToken` | `string` | Raw token from server; `''` when revoked |
| `licenseLast4` | `string` | Display-only key suffix |
| `lastLicenseVerification` | `number` | Unix timestamp (ms) |
| `usageCount` | `number` | Daily export count |
| `lastUsageDate` | `string` | ISO date `YYYY-MM-DD` |
| `dailyLimit` | `number` | Configurable daily cap (default 5) |

---

## 6. API Contracts

### Web portal base URL

`process.env.NEXT_PUBLIC_API_BASE_URL` (e.g. `https://api.pixelcloak.app` or Supabase project URL)

All calls go through `apiFetch<T>(path, token)` in `apps/web/lib/api.ts`:
```
fetch(`${API_BASE_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } })
```
Throws `Error(statusCode)` on non-2xx.

### Extension base URL

`import.meta.env.VITE_API_URL` (separate env var — not shared with web app)

### Endpoint summary

| Endpoint | Method | Auth | Caller |
|---|---|---|---|
| `/functions/v1/billing-create-checkout` | POST | Supabase JWT | Web portal |
| `/functions/v1/account-me` | GET | Supabase JWT | Web portal |
| `/functions/v1/account-license` | GET | Supabase JWT | Web portal |
| `/functions/v1/license-activate` | POST | None | Extension |
| `/functions/v1/license-validate` | POST | None | Extension |
| `/functions/v1/license-verify` | POST | None | (legacy) |
| `/functions/v1/webhooks-payment` | POST | Stripe signature | Stripe |

---

## 7. Stripe Integration

### Checkout creation

1. User on web portal hits "Upgrade" → calls `billing-create-checkout` with Supabase JWT
2. Function creates Stripe Checkout Session: `mode: 'payment'`, `unit_amount: 999` ($9.99 USD), product name `'PixelCloak Pro'`
3. `metadata.user_id` = authenticated user's UUID
4. `success_url = ${SITE_URL}/account?payment=success`, `cancel_url = ${SITE_URL}/pricing?payment=cancel`
5. Returns `{ checkoutUrl }` — frontend redirects browser to Stripe-hosted checkout

### Webhook handling (`webhooks-payment`)

- Stripe sends `POST /functions/v1/webhooks-payment` with `stripe-signature` header
- Only `checkout.session.completed` is processed
- `payment_intent` extracted for `billing_orders.provider_order_id`
- License creation is gated behind idempotency check on `(provider, event_id)`
- If license insert fails, webhook returns 500 (Stripe will retry)
- If `billing_orders` insert fails, it is logged but does not block the webhook response (license was already created)
- After `webhook_events` insert, purchase email is sent (fire-and-forget; failure is logged, not surfaced to Stripe)

### User linking

- Authenticated purchase: `session.metadata.user_id` → direct `user_id` on license
- Unauthenticated purchase: email lookup on `profiles.email` → `user_id` if found; otherwise license created with `user_id = null`

---

## 8. Authentication

### Supabase Auth

- Magic-link (passwordless) email login
- Supabase SMTP configured to use Resend (see `docs/setup/supabase-email.md`)
- Email template: `docs/email/pixelcloak-auth-email.html` (uses `{{ .ConfirmationURL }}` Supabase template variable)

### Session handling (web portal)

- `apps/web/lib/supabase.ts` initializes Supabase client with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (falls back to `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
- `apps/web/lib/auth.ts` — `getAccessToken()` returns the current session JWT
- All authenticated API calls pass JWT in `Authorization: Bearer <token>` header

### Edge function auth pattern

- User-scoped client validates the JWT: `userClient.auth.getUser()` — calls Supabase Auth introspection using the token passed in `Authorization` and `apikey` headers
- Service role client is used for all subsequent DB queries, with `user_id` filter enforcing ownership
- Service role key is never exposed to the browser

---

## 9. Email System

### Auth emails (magic links)

- **Provider**: Supabase Auth → SMTP via Resend
- **From**: `noreply@pixelcloak.app`
- **Template**: `docs/email/pixelcloak-auth-email.html`
- **Template variable**: `{{ .ConfirmationURL }}` (inserted by Supabase Auth)
- **Configuration**: Supabase Dashboard → Authentication → Email Templates → Magic Link

### Purchase confirmation emails

- **Provider**: Resend HTTP API (`https://api.resend.com/emails`)
- **From**: `EMAIL_FROM` env var (default `noreply@pixelcloak.app`)
- **Triggered by**: `webhooks-payment` after successful license creation
- **Contains**: Full plaintext license key in styled monospace block, activation instructions, link to `${SITE_URL}/account/license`
- **Subject**: `"Your PixelCloak Pro license"`
- **Error handling**: Non-2xx responses are logged; failure does not affect webhook response (email is best-effort)
- **Reference template**: `docs/email/pixelcloak-purchase-email.html` (static reference; actual HTML is inlined in `webhooks-payment`)

---

## 10. Environment Configuration

### Extension build (`vite.config.ts`)

| Variable | Used by | Purpose |
|---|---|---|
| `VITE_API_URL` | `src/core/premiumGate/index.ts` | Base URL for license API calls |

### Web app (`apps/web/.env.local`)

| Variable | Used by | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `apps/web/lib/api.ts` | Edge function base URL |
| `NEXT_PUBLIC_SUPABASE_URL` | `apps/web/lib/supabase.ts` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `apps/web/lib/supabase.ts` | Supabase anon key (falls back to `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |

### Edge functions (`supabase/.env`)

| Variable | Required by | Purpose |
|---|---|---|
| `SUPABASE_URL` | All functions | Supabase project URL |
| `SUPABASE_ANON_KEY` | All functions | JWT validation in user-scoped client |
| `SUPABASE_SERVICE_ROLE_KEY` | All functions | DB queries with service role |
| `STRIPE_SECRET_KEY` | `webhooks-payment`, `billing-create-checkout` | Stripe API |
| `STRIPE_WEBHOOK_SECRET` | `webhooks-payment` | Stripe signature verification |
| `LICENSE_ENCRYPTION_KEY` | `webhooks-payment`, `account-license` | AES-256-GCM key (base64, 32 bytes) |
| `RESEND_API_KEY` | `webhooks-payment` | Transactional email |
| `EMAIL_FROM` | `webhooks-payment` | Sender address |
| `SITE_URL` | `webhooks-payment`, `billing-create-checkout` | Redirect URL base |

---

## 11. Dev vs Production

| Aspect | Dev | Prod |
|---|---|---|
| Supabase project | Separate (`pixelcloak-dev`) | `pixelcloak-prod` |
| Web URL | `http://localhost:3000` or Netlify preview | `https://pixelcloak.app` |
| API base URL | `https://<dev-ref>.supabase.co` | `https://api.pixelcloak.app` |
| Stripe keys | `sk_test_...` / `pk_test_...` | `sk_live_...` / `pk_live_...` |
| Stripe webhooks | `stripe listen --forward-to localhost:54321/functions/v1/webhooks-payment` | Registered endpoint in Stripe Dashboard |
| `LICENSE_ENCRYPTION_KEY` | Separate dev key | Production key — never rotate unless re-encrypting all rows |
| Resend | Optional test mode | Verified `pixelcloak.app` domain |
| Netlify | `pixelcloak-dev` site | `pixelcloak-prod` site |

**API subdomain**: `api.pixelcloak.app` is a Cloudflare CNAME pointing to `<prod-ref>.supabase.co`. Frontend uses only `NEXT_PUBLIC_API_BASE_URL` — no code changes between environments.

**Edge function deployment**:
```
supabase functions deploy --project-ref <prod-ref>
```

---

## 12. Security Design

### License key security

- Plaintext never stored for verification — SHA-256 hash only
- Encrypted copy stored with AES-256-GCM (12-byte random IV per encryption)
- Storage format: `base64(IV[12] || ciphertext)` — each encryption produces a different ciphertext (IVs differ)
- `LICENSE_ENCRYPTION_KEY` is a 32-byte base64 value generated with `openssl rand -base64 32`
- Key must not change after licenses are issued; rotation requires re-encrypting all `license_key_encrypted` values

### Device security

- Device IDs are `crypto.randomUUID()` values stored locally — hashed with SHA-256 before storage
- Activation tokens are single-use UUIDs hashed with SHA-256 — plaintext never stored

### Webhook security

- `stripe.webhooks.constructEventAsync` verifies HMAC-SHA256 signature using `STRIPE_WEBHOOK_SECRET`
- Raw body read before any parsing (required for signature validity)
- Idempotency table prevents duplicate license creation on retry

### CORS policy

- Browser-facing functions (`account-*`, `billing-*`): `Access-Control-Allow-Origin: https://pixelcloak.app`
- Extension-facing functions (`license-activate`, `license-validate`): `Access-Control-Allow-Origin: *` (Chrome extension service worker is not a browser page)
- Webhook function: no CORS headers (server-to-server)

### Auth pattern

- JWT validation uses user-scoped Supabase client — no manual JWT parsing
- Service role is used only server-side with `user_id` ownership filter
- No premium state is trusted from client — `isPremium` in `chrome.storage.local` is a cache only; truth is the server response

### Rate limiting

Not currently implemented in code — referenced in `CLAUDE.md` as a requirement. No Supabase rate limiting configuration is present in the repository.

---

## 13. Known Technical Risks

**1. Env var naming inconsistency between extension and web**
`VITE_API_URL` (extension) vs `NEXT_PUBLIC_API_BASE_URL` (web) serve the same purpose but are separate variables. A developer configuring only one will break the other.

**2. `license-verify` and `license-activate/validate` overlap**
Both code paths exist and implement similar but not identical logic. `license-verify` uses `first_seen` for device rotation ordering; `license-activate` uses `activation_token_issued_at`. These will produce different rotation behavior for the same license. `license-verify` is not called by current extension code but remains deployed and callable.

**3. Unauthenticated purchase creates unlinked license**
If a user purchases without being logged in and no `profiles` row matches their email, `user_id = NULL` on the license. They cannot retrieve their key via the account portal until they register with the matching email. No automated linking runs post-registration.

**4. No rate limiting on `license-activate`/`license-validate`**
Both extension-facing endpoints accept unauthenticated POST requests. An attacker could brute-force license keys (the key space is 36^12 ≈ 4.7 × 10^18 — computationally infeasible but unconstrained by the API).

**5. `LICENSE_ENCRYPTION_KEY` is a single point of failure**
If this key is compromised, all encrypted license keys are recoverable. If it is lost or accidentally changed, all `license_key_encrypted` values become unreadable. Key rotation requires a migration script to re-encrypt all rows.

**6. `pendingData` Map in service worker has no TTL**
The in-memory `pendingData` Map in `background.ts` accumulates tokens until the editor tab connects and consumes them. If the editor tab is closed before connecting, the entry leaks. Service worker termination clears all pending data, potentially causing `EDITOR_ERROR: No data for token` on slow connections.

**7. Stripe `billing_orders` insert failure is non-blocking**
If the `billing_orders` insert fails after a successful `licenses` insert, the error is logged but the webhook still returns 200. The order record will be missing from the database with no retry mechanism.

**8. `user_id` in Stripe metadata is from JWT at checkout time**
If a user's account is deleted between checkout creation and webhook receipt, the `user_id` will reference a non-existent profile. The FK `licenses.user_id → profiles(id)` is nullable, so the insert will succeed with `user_id = NULL` (the profile lookup fallback will also find no match).

**9. Web app uses two different env var names for Supabase key**
`supabase.ts` reads `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? NEXT_PUBLIC_SUPABASE_ANON_KEY`. Both `.env.example` files only document `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Deployments using the old name will silently fall back without error.

**10. No TypeScript strict null checking on `license-verify` feature flag response**
`featuresForPlan()` in `license-verify` returns a features object not present in the responses from `license-activate`/`license-validate`. Extension code using `license-verify` would receive additional fields; code using the new functions would not. The extension currently calls the new functions, so this is latent inconsistency rather than an active bug.
