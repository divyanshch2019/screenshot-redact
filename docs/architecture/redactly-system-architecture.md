# PixelCloak System Architecture

This document defines the full architecture of the PixelCloak product including:

- Chrome Extension
- Marketing Website
- Licensing Backend
- Payment Infrastructure
- Device Activation System

The goal is to keep the system:

- Privacy-first
- Local-first
- Minimal infrastructure
- Low operational cost
- Secure against basic license abuse

---

# 1. System Overview

PixelCloak consists of three major components.

```
Chrome Extension
       │
       │ License Verification
       ▼
License API (Supabase Edge Function)
       │
       ▼
Supabase Database
       │
       ▼
Payment Provider (Paddle or Gumroad)
```

The extension performs **all screenshot processing locally**.

The backend only handles:

- payments
- license generation
- license validation
- device activation limits

No screenshot data is ever transmitted to the server.

---

# 2. Core Product Components

## Chrome Extension

Responsibilities:

- capture visible tab
- run OCR locally
- detect sensitive data
- render redactions
- export final PNG
- enforce free usage limits
- store license key locally
- verify license periodically

Technology:

- Manifest v3
- TypeScript
- Zustand
- Canvas
- chrome.storage.local

All sensitive processing happens locally.

---

## Website

The website serves two purposes:

1. Product marketing
2. User license management

Technology:

- Next.js
- TailwindCSS
- Hosted on Cloudflare Pages or Netlify

---

### Public Website Pages

```
/
pricing
how-it-works
privacy
terms
refunds
contact
```

These pages explain the product and encourage upgrading.

---

### Authenticated Pages

```
/login
/account
/account/license
/account/billing
```

Authenticated users can:

- recover license key
- upgrade to Pro
- view license status

Device management UI is not required for MVP.
Device rotation is handled automatically by the verification API.

Authentication uses **Supabase Auth**.

Supported login methods:

- Google OAuth
- Email magic link

---

# 3. Backend Architecture

The backend uses **Supabase** to minimize infrastructure complexity.

Components:

- Postgres database
- Supabase Auth
- Edge Functions
- Row Level Security

The backend is only responsible for:

- license verification
- device activation tracking
- payment webhooks
- license generation

---

# 4. License Model

Each user may have **one license**.

Each license:

- belongs to one user
- unlocks the Pro plan
- supports up to **3 devices**

License format example:

```
RDX-ABCD-1234-EFGH
```

Licenses are stored **hashed in the database**.

---

# 5. Device Activation Model

Each extension install generates a device identifier.

Example:

```
deviceId = uuid()
```

The server stores:

```
deviceIdHash
licenseId
firstSeen
lastSeen
status
activationTokenHash
activationTokenIssuedAt
```

Activation token:

- Generated on each successful Mode A (licenseKey) activation
- Stored hashed — raw token returned once to the extension
- Used in Mode B (startup) to re-verify without the license key
- Bound to a specific deviceId — both hashes must match

Activation rules:

1. If device already exists → allow, update last_seen, issue new activationToken
2. If new device AND active devices < max → activate with activationToken
3. If new device AND active devices >= max → automatically revoke oldest active device, then activate new device

Device rotation is automatic and transparent to the user.
There is no manual device management UI in MVP.
This deliberately reduces operational complexity and eliminates a source of user-facing errors.

---

# 6. License Verification Flow

### Extension Startup

The extension performs verification using one of two modes.

**Mode A — First activation (licenseKey)**

```
1. User enters license key in Settings
2. Extension POSTs licenseKey + deviceId
3. Server validates, activates device, generates activationToken
4. Extension stores activationToken, sets isPremium: true
```

**Mode B — Startup re-verification (activationToken)**

```
1. Extension reads stored activationToken + deviceId
2. If 24h have passed since last verification:
   POST activationToken + deviceId
3. Server validates device by both hashes, checks license status
4. Extension updates isPremium and lastLicenseVerification
```

API request:

```
POST /api/license/verify
```

Request (Mode A):

```
{
  licenseKey,
  deviceId,
  extensionVersion
}
```

Request (Mode B):

```
{
  activationToken,
  deviceId
}
```

Response:

```
{
  valid: true,
  plan: "pro",
  activationToken: "...",   // Mode A only
  features: { ... },
  reverifyAfterSeconds: 86400
}
```

If invalid:

```
valid: false
```

Extension falls back to free mode.

---

# 7. License Caching Strategy

To avoid excessive API calls:

Verification occurs:

- on extension startup
- every 24 hours

The extension stores:

```
lastLicenseVerification
cachedPremiumState
```

Offline grace period:

```
3–7 days
```

If verification fails beyond grace period → downgrade to free.

---

# 8. Database Schema (Simplified)

## profiles

```
id
email
name
created_at
```

---

## licenses

```
id
user_id
license_key_hash
license_key_last4
license_key_encrypted
plan
status
max_devices
created_at
```

---

## license_devices

```
id
license_id
device_id_hash
device_name
extension_version
status
first_seen
last_seen
activation_token_hash
activation_token_issued_at
```

---

## billing_orders

```
id
user_id
provider
provider_order_id
amount
status
created_at
```

---

## webhook_events

Used for idempotency.

```
provider
event_id
processed_at
```

---

# 9. Payment Architecture

Preferred provider:

**Paddle**

Fallback:

**Gumroad**

Reasons:

- Merchant of record
- Handles tax
- Works without forming an LLC initially
- Lower compliance burden

---

## Purchase Flow

```
User visits pricing page
        │
        ▼
User clicks upgrade
        │
        ▼
Checkout page (Stripe)
        │
        ▼
Payment success → redirect to /account?payment=success
        │
        ▼
Webhook → backend
        │
        ├── License key generated
        │   ├── Hashed (SHA-256) → stored in license_key_hash
        │   ├── Encrypted (AES-256-GCM) → stored in license_key_encrypted
        │   └── Last 4 chars → stored in license_key_last4
        │
        ├── Purchase confirmation email sent (Resend)
        │   └── Directs user to log in — does NOT include raw key
        │
        └── User logs in → Account → License → full key decrypted and displayed
```

---

# 10. Backend API Endpoints

### Public

```
POST /api/license/verify
```

Used by the extension.

---

### Authenticated APIs

```
GET /api/me
GET /api/account/license
POST /api/billing/create-checkout-link
```

---

### Webhooks

```
POST /api/webhooks/payment
```

Handles:

- purchase completed
- subscription updated
- refunds
- cancellations

---

# 11. Security Design

Core rules:

- license keys stored hashed (SHA-256) for verification
- license keys stored encrypted (AES-256-GCM) for retrieval — decrypted only for authenticated owner
- raw license key never logged or stored in plaintext
- device IDs stored hashed
- activation tokens stored hashed — raw token returned once, never stored
- payment webhooks verified
- extension never trusted as source of truth
- rate limiting on license verify endpoint
- activation token lookup requires both token hash AND device ID hash to match
- purchase confirmation email does not include the raw license key

No screenshot data ever leaves the browser.

---

# 12. Abuse Prevention

Basic protections:

- device limit (3)
- hashed license keys
- hashed device IDs
- server verification
- audit logs

Future protections (optional):

- device replacement cooldown
- anomaly detection
- temporary license suspension

---

# 13. Deployment Architecture

Website:

```
Cloudflare Pages
or
Netlify
```

Backend:

```
Supabase
```

Payments:

```
Paddle
```

This stack keeps costs close to **$0 during early growth**.

---

# 14. Design Principles

PixelCloak must remain:

Privacy-first  
Local-first  
Minimal infrastructure  
Fast  
Secure  

The backend must remain **small and focused only on licensing and payments**.