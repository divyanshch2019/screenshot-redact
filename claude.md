# Claude Engineering Rules — Redactly

## Product Definition

Redactly is a Chrome extension (Manifest v3) that:

- Captures the visible browser tab
- Runs OCR locally
- Detects sensitive information using regex + heuristics
- Redacts content visually on a canvas
- Exports a flattened PNG
- Supports a premium unlock
- Has a daily free usage limit (3 per day)

All image processing, OCR, and detection must run locally in the browser.

The backend is used only for licensing and payment verification.

---

# Architecture Versions

## V1 (Local Only)

Originally Redactly was designed as a fully local extension.

Local responsibilities:

- OCR
- Sensitive data detection
- Redaction rendering
- Usage limiting
- Premium gating
- Export pipeline

No backend was required.

---

## V2 (License Verification Backend)

Redactly now introduces a minimal backend for license verification and payments.

The backend must NOT process screenshots or user data.

Backend responsibilities:

- OAuth login for license recovery
- Payment processing
- License key generation
- Device activation tracking
- License verification API

The extension remains privacy-first and local-first.

---

# Non-Goals (Strict)

The backend must NOT implement:

- Cloud screenshot storage
- Screenshot uploads
- OCR processing
- Detection processing
- User analytics
- Telemetry tracking
- Screenshot history
- Any user content storage

Redactly must never transmit screenshot content to a server.

---

# Repository Structure

Redactly now uses a monorepo.

    redactly/

    apps/
      extension/     # Chrome extension
      web/           # marketing site + user portal

    packages/
      shared/        # shared types and utilities
      ui/            # shared design tokens and UI primitives

    supabase/
      functions/     # API endpoints
      migrations/    # database schema

    docs/
      architecture/
      api/

---

# Technology Stack

## Extension

- Chrome Manifest v3
- TypeScript
- Zustand
- Canvas rendering
- Local OCR engine
- chrome.storage.local

## Website

- Next.js
- TailwindCSS
- Hosted on Cloudflare Pages or Netlify

## Backend

- Supabase
- Postgres
- Supabase Auth
- Edge Functions

## Payments

Preferred:

Paddle

Fallback:

Gumroad

---

# Extension Architecture Rules

These rules remain unchanged.

- Core logic must live in `/core`
- UI must not contain detection logic
- Usage limiting must be centralized
- Premium logic must be centralized
- Use Chrome storage API
- Avoid unnecessary dependencies
- Keep bundle size minimal

---

# Licensing Architecture Rules

The extension must never trust local premium flags alone.

Premium state must be determined by the license verification API.

Local storage may cache the result temporarily.

### Extension Storage

chrome.storage.local

Stores:

- licenseKey
- deviceId
- lastLicenseVerification
- cachedPremiumState

---

# License Verification Flow

When the extension starts:

1. Read licenseKey
2. Read deviceId
3. Call license verify API
4. Update cached premium state

Example request:

POST /api/license/verify

Request:

    {
      "licenseKey": "...",
      "deviceId": "..."
    }

Response:

    {
      "valid": true,
      "plan": "pro"
    }

---

# Device Limits

Each license supports max 3 devices.

Server rules:

- if device exists → allow and update last_seen
- if device new AND slots < max → activate
- if device new AND slots >= max → automatically revoke oldest active device, then activate new device

Device rotation is automatic. There is no manual device management UI in MVP.
Users never see a "device limit reached" error.

---

# Website Responsibilities

The website must provide:

Public Pages

- /
- /pricing
- /how-it-works
- /privacy
- /terms
- /refunds
- /contact

Auth Pages

- /login
- /account
- /account/billing
- /account/license

---

# API Endpoints

Public

POST /api/license/verify

Authenticated

- GET /api/me
- GET /api/account/license
- POST /api/billing/create-checkout-link

Webhooks

POST /api/webhooks/payment

---

# Security Rules

The system must enforce:

- license keys hashed in database
- device IDs hashed
- webhook signature verification
- rate limiting on license verification
- no client-side trust for premium state
- no screenshot data transmission

---

# Code Style

- TypeScript strict mode
- No `any`
- Avoid complex patterns
- Prefer simple functions
- Keep UI components small
- No unnecessary abstractions

---

# State Rules

Use Zustand for UI state only.

Persisted extension state must use:

chrome.storage.local

Never mix storage logic in UI components.

---

# Performance Constraints

- Minimize re-renders
- Avoid heavy recomputation
- OCR runs async
- UI must stay responsive
- Avoid blocking the main thread

---

# Extension Constraints

- Manifest v3
- Service worker background
- chrome.tabs.captureVisibleTab
- No persistent background pages
- No remote screenshot uploads
- No server processing of images

---

# Guiding Principles

Redactly must remain:

Privacy-first  
Local-first  
Minimal  
Fast  

The backend must remain small and focused only on licensing and payments.