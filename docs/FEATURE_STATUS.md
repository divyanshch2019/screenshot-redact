# PixelCloak — Feature Status Tracker

Tracks implemented features, premium features, and remaining work for **PixelCloak Chrome Extension v1.0**.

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

| Feature                    | Status            | Notes                |
| -------------------------- | ----------------- | -------------------- |
| Premium feature gating     | ✅ Implemented     | Local flag currently |
| Custom regex detection     | 🔒 Premium        |                      |
| Unlimited exports          | 🔒 Premium        |                      |
| Chrome Web Store licensing | ❌ Not implemented | Needed before launch |
| Upgrade purchase flow      | ❌ Not implemented |                      |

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

# Remaining Before v1

## High Priority

* Premium upgrade flow
* Chrome Web Store licensing integration
* Keyboard shortcut capture
* Final UX polish

## Medium Priority

* Feature comparison modal (Free vs Pro)
* Editor zoom controls

---

# Post-v1 Roadmap

* Full page capture
* Region capture
* PDF export
* Undo / redo stack
* Advanced detection models

---

# Release Checklist

Before publishing to Chrome Web Store:

* Remove debug logs
* Finalize extension icons
* Implement upgrade flow
* Add Chrome Web Store licensing verification
* Version bump to **1.0.0**
