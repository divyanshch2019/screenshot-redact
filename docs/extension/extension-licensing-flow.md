# Extension Licensing Flow

This document defines how the Chrome extension interacts with the licensing backend.

## Local Storage

The extension stores:

- deviceId
- activationToken
- licenseLast4
- isPremium
- lastLicenseVerification

All values stored in:

chrome.storage.local

The raw licenseKey is **never persisted** after activation. The activationToken is used for all subsequent verifications.

## Device ID Generation

On first install:

deviceId = crypto.randomUUID()

This value persists permanently across sessions and is used as part of the device-bound verification credential.

## Retrieving the License Key

After purchase, the user receives a confirmation email directing them to log in at
pixelcloak.app. The full license key is available on the Account → License page, decrypted
server-side for the authenticated owner only.

The email does **not** include the raw license key. The key is never stored in plaintext.

## Activation Flow (First Time)

When the user enters their license key in Settings:

1. Read deviceId (generate if absent)
2. POST to license verification API with licenseKey + deviceId
3. Server validates license, registers device, generates activationToken
4. Extension stores: isPremium, activationToken, licenseLast4
5. UI updates immediately — no reload required

Request body (Mode A):

```
{
  "licenseKey": "RDX-XXXX-XXXX-XXXX",
  "deviceId": "...",
  "extensionVersion": "0.1.0"
}
```

Response includes `activationToken` which the extension stores for future use.

## Startup Verification Flow

On extension startup (if activationToken is stored):

1. Check if 24 hours have passed since lastLicenseVerification
2. If not — skip (use cached isPremium)
3. If yes — POST to license verification API with activationToken + deviceId
4. Server looks up device by both hashes, checks license is still active
5. Extension updates isPremium and lastLicenseVerification

Request body (Mode B):

```
{
  "activationToken": "...",
  "deviceId": "..."
}
```

The licenseKey is not required for startup verification.

## Verification Frequency

Verification occurs:

- On extension install (via onInstalled listener)
- On Chrome startup (via onStartup listener)
- At most once per 24 hours (rate-gated by lastLicenseVerification)

## Offline Grace Period

If the API is unreachable:

Allow cached premium state for 7 days.

After grace expires:

Downgrade to free mode.

## Device Rotation

The extension never receives a device limit error.

When a new device activates with a full license, the server automatically revokes the oldest active device and activates the new one.

This is transparent to the extension. The extension always receives either a valid response or a license error — never a device limit error.

## Premium Feature Unlock

Premium features unlock when the verification response contains:

```
{
  valid: true,
  plan: "pro"
}
```

The extension sets isPremium: true in chrome.storage.local. This gates:

- unlimited daily exports
- custom regex detection patterns
- advanced detection types (SSN, API keys, JWTs)
- custom keyboard shortcut
