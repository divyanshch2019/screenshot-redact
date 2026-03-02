# Claude Engineering Rules — Redactly

## Product Definition

Redactly is a Chrome extension (Manifest v3) that:

- Captures the visible browser tab
- Runs OCR locally
- Detects sensitive information using regex + heuristics
- Redacts content visually on a canvas
- Exports a flattened PNG
- Supports a one-time premium unlock
- Has a daily free usage limit (3 per day)

All processing is local.

There is NO backend in V1.

---

## Non-Goals (Strict)

Do NOT implement:

- User accounts
- Authentication
- Cloud storage
- Analytics
- Telemetry
- Team features
- Subscription billing
- Server infrastructure
- API calls to external services
- Dashboards
- Over-abstracted architecture

Keep it lean and local.

---

## Architecture Rules

- Core logic must live in `/core`
- UI must not contain detection logic
- Usage limiting must be centralized in one file
- Premium logic must be centralized in one file
- Use Chrome storage API (not raw localStorage)
- Keep bundle size minimal
- Avoid unnecessary dependencies

---

## Code Style

- TypeScript strict mode enabled
- No `any`
- No unnecessary context providers
- No premature abstraction
- Keep components small and focused
- Prefer simple functions over complex patterns
- Keep state minimal

---

## State Rules

Use Zustand for UI state only.

Persisted data (usage count, premium status, last usage date) must use:

`chrome.storage.local`

Never mix storage logic inside UI components.

---

## Performance Constraints

- Minimize re-renders
- Avoid heavy re-computation
- OCR must run asynchronously
- UI must remain responsive during scanning
- Avoid blocking the main thread

---

## Extension Constraints

- Manifest v3
- Use service worker
- Use `chrome.tabs.captureVisibleTab`
- No background persistent pages
- No external network calls in V1

Claude must follow this file strictly.