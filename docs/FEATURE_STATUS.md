# PixelCloak — Feature Status Tracker

Tracks implemented features, premium features, and roadmap for **PixelCloak Chrome Extension**.

Current release: **v1.0.0** — published on Chrome, Edge, and Opera stores (March 2026).

---

## MVP Scope

**Included in MVP:**
- Screenshot capture of active tab
- Auto-detection of sensitive data (email, phone, credit card)
- Manual redaction canvas (draw, move, resize, delete)
- Blackout and blur redaction styles
- Daily free export limit (5/day)
- Premium unlock (unlimited exports, SSN/API key/JWT detection, custom patterns)
- Light/dark theme
- Keyboard shortcut

**Explicitly excluded (non-goals):**
- User accounts or cloud storage
- Cloud OCR or server-side processing
- Analytics or telemetry
- Screenshot history

---

# Core Capture

| Feature                        | Status        | Notes                           |
| ------------------------------ | ------------- | ------------------------------- |
| Capture visible tab            | ✅ Implemented | `chrome.tabs.captureVisibleTab` |
| DOM text extraction            | ✅ Implemented | Background extracts text blocks |
| Screenshot rendering in editor | ✅ Implemented | Canvas-based                    |
| Works on Gmail / SPA apps      | ✅ Implemented | Verified                        |
| Multiple capture cycles        | ✅ Implemented | No stale state                  |

---

# Redaction Engine

| Feature                                          | Status        | Notes                 |
| ------------------------------------------------ | ------------- | --------------------- |
| Auto detection (email, phone, credit card)       | ✅ Implemented | Regex-based           |
| Advanced detections (SSN, API key, JWT)          | 🔒 Premium    | Implemented but gated |
| Manual redaction (draw / move / resize / delete) | ✅ Implemented | Keyboard + UI delete  |
| Custom regex detection                           | 🔒 Premium    | User-defined patterns |
| Detection toggles                                | ✅ Implemented | Persisted in storage  |

---

# Redaction Rendering

| Feature              | Status        | Notes |
| -------------------- | ------------- | ----- |
| Blackout redaction   | ✅ Implemented |       |
| Blur redaction       | ✅ Implemented |       |
| Blur opacity control | ✅ Implemented |       |
| Style-aware export   | ✅ Implemented |       |

---

# Image Editing

| Feature                         | Status        | Notes                         |
| ------------------------------- | ------------- | ----------------------------- |
| Crop tool                       | ✅ Implemented | Windows-style workflow        |
| Crop frame movement             | ✅ Implemented |                               |
| 8 resize handles                | ✅ Implemented | Corners + edges               |
| Apply / Cancel crop workflow    | ✅ Implemented |                               |
| ESC cancel shortcut             | ✅ Implemented |                               |
| Destructive crop commit         | ✅ Implemented | Cropped image replaces source |
| Redaction coordinate adjustment | ✅ Implemented |                               |

---

# Export & Limits

| Feature                         | Status        | Notes |
| ------------------------------- | ------------- | ----- |
| Export PNG                      | ✅ Implemented |       |
| Export with/without redactions  | ✅ Implemented |       |
| Free daily export limit         | ✅ Implemented |       |
| Premium unlimited exports       | 🔒 Premium    |       |
| Usage persistence & daily reset | ✅ Implemented |       |

---

# UI / UX

| Feature                                     | Status        | Notes                      |
| ------------------------------------------- | ------------- | -------------------------- |
| Popup UI                                    | ✅ Implemented |                            |
| Editor UI                                   | ✅ Implemented |                            |
| Settings page                               | ✅ Implemented |                            |
| Light / Dark theme                          | ✅ Implemented |                            |
| Detection toggles UI                        | ✅ Implemented |                            |
| Subscription status display                 | ✅ Implemented | Plan + remaining downloads |
| Upgrade CTA (popup + editor)                | ✅ Implemented | Opens settings             |
| Cursor feedback (resize / move / crosshair) | ✅ Implemented |                            |
| Settings shortcut in editor                 | ✅ Implemented | Gear icon in editor header |
| Crop mode toolbar lock                      | ✅ Implemented | Buttons disabled in crop   |
| Manual Redact button label                  | ✅ Implemented | Renamed from "Manual"      |

---

# Premium Infrastructure

| Feature                    | Status         | Notes                              |
| -------------------------- | -------------- | ---------------------------------- |
| Premium feature gating     | ✅ Implemented  | Server-verified via license API    |
| Custom regex detection     | 🔒 Premium     |                                    |
| Unlimited exports          | 🔒 Premium     |                                    |
| License activation         | ✅ Implemented  | `license-activate` edge function   |
| License verification       | ✅ Implemented  | `license-validate` edge function   |
| Stripe payment + webhook   | ✅ Implemented  | Live in prod                       |
| Purchase confirmation email| ✅ Implemented  | Branded template via Resend        |
| Account portal             | ✅ Implemented  | /account, /account/license         |
| Device management          | ✅ Implemented  | Max 3 devices, remove via account  |

---

# Detection Improvements

| Feature              | Status        | Notes                   |
| -------------------- | ------------- | ----------------------- |
| Improved email regex | ✅ Implemented | Reduced false positives |
| Safe regex execution | ✅ Implemented | try/catch validation    |

---

# Known Issues

| Issue | Status | Notes |
| ----- | ------ | ----- |
| — | — | No known issues |

---

# Post-v1.0 Roadmap

## v1.1.0 — Security & Stability (deferred from v1.0)
See `docs/development/security-findings.md` for full details.

* **H1** — Server-side activation token expiry (90-day rotation)
* **C2** — Server-side free tier usage enforcement
* **I1** — ReDoS protection for custom regex patterns (Web Worker timeout)

## Future Features

* Firefox browser support (see `docs/development/deployment-guide.md` for plan)
* Full page capture
* Region capture
* PDF export
* Undo / redo stack
* Editor zoom controls
* Safari support (on hold — requires Apple Developer account + Xcode pipeline)
