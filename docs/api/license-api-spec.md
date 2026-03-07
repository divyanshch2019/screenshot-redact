# PixelCloak License API Specification

This document defines the API contract for PixelCloak license verification and device activation.

The goal of this API is to:

- verify extension licenses
- enforce device activation limits with automatic rotation
- return premium entitlement state

This API must remain **small, secure, and focused only on licensing**.

The backend must **never process screenshot data**.

---

# 1. Base URL

Example production endpoint:

```
https://api.redactly.app
```

Example staging:

```
https://staging-api.redactly.app
```

---

# 2. Authentication

## Extension API

Extension endpoints **do not require user login**.

Instead they rely on:

- license key
- device ID

These values are stored locally in the extension.

---

## Website API

Account endpoints require authentication via:

Supabase Auth

Supported methods:

- Google OAuth
- Email magic link

The frontend sends the Supabase session token in headers.

---

# 3. License Verification

This endpoint verifies a license and activates devices if necessary.

## Endpoint

```
POST /api/license/verify
```

---

The endpoint supports two request modes, selected by which credential is provided.

---

## Mode A — First Activation (licenseKey)

Use when the user enters their license key for the first time, or re-activates.

```
{
  "licenseKey": "RDX-XXXX-XXXX-XXXX",
  "deviceId": "uuid-generated-by-extension",
  "deviceName": "MacBook Chrome",
  "extensionVersion": "1.2.0"
}
```

---

## Mode B — Startup Verification (activationToken)

Use on subsequent startups. Does not require the raw license key.

```
{
  "activationToken": "64-char-hex-token",
  "deviceId": "uuid-generated-by-extension"
}
```

---

## Successful Response

Both modes return the same response shape. `activationToken` is only present in Mode A.

```
{
  "valid": true,
  "plan": "pro",
  "activationToken": "64-char-hex-token",
  "device": {
    "status": "active",
    "slotsUsed": 2,
    "maxDevices": 3
  },
  "features": {
    "unlimitedDownloads": true,
    "customRegex": true,
    "advancedDetection": true,
    "customShortcut": true
  },
  "reverifyAfterSeconds": 86400
}
```

`activationToken` is absent from Mode B responses. The extension retains its stored token.

---

## Invalid Response

```
{
  "valid": false,
  "error": "LICENSE_INVALID"
}
```

---

# 4. License Verification Behavior

## Mode A Steps

1. Hash licenseKey
2. Lookup license by hash
3. Check license status
4. Hash deviceId
5. If device already registered → update last_seen, issue new activationToken
6. If device new and slots available → activate with activationToken
7. If slots exceeded → revoke oldest active device, activate new device (automatic rotation)
8. Return success including activationToken

## Mode B Steps

1. Hash activationToken
2. Hash deviceId
3. Find active device matching both hashes
4. Verify linked license is still active
5. Update last_seen
6. Return success (no new token issued — client reuses stored token)

---

# 5. Device Registration

Each extension install generates a device ID.

Example:

```
deviceId = uuid()
```

Device IDs must be **hashed before storage**.

Stored fields:

- device_id_hash
- device_name
- extension_version
- first_seen
- last_seen
- status
- activation_token_hash
- activation_token_issued_at

---

# 6. Rate Limiting

To prevent abuse, the verification endpoint should be rate limited.

Recommended limits:

```
5 requests per minute per IP
50 requests per day per license
```

If limit exceeded:

```
429 Too Many Requests
```

Response:

```
{
  "error": "RATE_LIMIT_EXCEEDED"
}
```

---

# 7. Website Authenticated APIs

These endpoints require authentication.

Supabase session token must be provided.

Device management endpoints are not part of the MVP API.
Device rotation is automatic — users do not need to manage devices manually.

---

## Get Current User

```
GET /api/me
```

Response:

```
{
  "id": "uuid",
  "email": "user@email.com"
}
```

---

## Get License

```
GET /api/account/license
```

Response:

```
{
  "plan": "pro",
  "licenseKey": "RDX-ABCD-1234-EFGH",
  "licenseLast4": "EFGH",
  "status": "active",
  "maxDevices": 3
}
```

`licenseKey` is the full decrypted license key, returned only to the authenticated owner.
`licenseKey` is `null` if the license was created before encrypted storage was added.

---

# 8. Billing APIs

These endpoints create payment checkout sessions.

---

## Create Checkout Link

```
POST /api/billing/create-checkout-link
```

Response:

```
{
  "checkoutUrl": "https://checkout.provider.com/session"
}
```

The frontend redirects the user to this URL.

---

# 9. Payment Webhooks

Endpoint:

```
POST /api/webhooks/payment
```

This endpoint processes payment events.

Supported events:

- purchase_completed
- subscription_created
- subscription_cancelled
- refund_issued

---

## Webhook Processing Steps

1. Verify webhook signature
2. Check idempotency using stored event ID
3. Create or update license
4. Activate license
5. Store order record
6. Send purchase confirmation email (via Resend) directing user to log in and retrieve their key

---

# 10. License Generation

When a payment is confirmed:

1. Generate license key

Example format:

```
RDX-ABCD-1234-EFGH
```

2. Hash license key (SHA-256)
3. Encrypt license key (AES-256-GCM) using `LICENSE_ENCRYPTION_KEY`
4. Store hash, last 4 characters, and encrypted key in database
5. Associate license with user
6. Send purchase confirmation email — does NOT include the raw key

---

# 11. Security Requirements

The system must enforce:

- license keys hashed in database
- device IDs hashed
- webhook signature verification
- API rate limiting
- extension not trusted for premium state

The extension must always rely on server verification.

---

# 12. Error Codes

Standard error responses:

```
LICENSE_INVALID
LICENSE_EXPIRED
LICENSE_REVOKED
RATE_LIMIT_EXCEEDED
INTERNAL_ERROR
```

`DEVICE_LIMIT_REACHED` is not returned in MVP. Device rotation is automatic.

---

# 13. Future Extensions

Possible future improvements:

- team licenses
- seat-based licenses
- referral rewards
- coupon codes
- enterprise licenses

These features are **not required for V1**.

---

# 14. Design Principles

The PixelCloak API must remain:

- small
- predictable
- secure
- easy to maintain

The API must **never evolve into a large backend system**.

It exists only to support licensing and payments.