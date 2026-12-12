# Security Findings — March 2026 Audit

## Status overview

| ID | Finding | Severity | Status |
|---|---|---|---|
| C1 | No rate limiting on public license endpoints | Critical | **Fixed** — Upstash Redis, deployed 2026-03-17 |
| C2 | Free-tier usage limit is client-side only | Critical | Deferred — accepted risk (conversion funnel) |
| H1 | Activation token never expires server-side | High | Deferred — needs extension + backend update |
| H2 | `deviceName` stored without length/content validation | High | **Fixed** — deployed 2026-03-15 |
| H3 | Webhook email fallback allows unintended account linking | High | **Fixed** — deployed 2026-03-15 |
| M3 | No RLS policies on database tables | Medium | **Fixed** — migration 20250107 |
| M4 | `webhook_events` table grows indefinitely | Medium | **Fixed** — pg_cron scheduled 2026-03-17 |
| M1 | CORS wildcard on public endpoints | Medium | Intentional — required for Chrome extension |
| L2 | Verbose database errors in function logs | Low | Accepted |
| I1 | ReDoS via custom regex patterns | Info | **Fixed** — Web Worker + 2s timeout, v1.1.0 |
| C0 | `tabs` permission over-requested | Low | **Fixed** — removed from all manifests, v1.1.0 |
| S1 | No Content Security Policy in manifests | Medium | **Fixed** — CSP added to all manifests, v1.1.0 |

---

## FIXED in v1.1.0 (feature/firefox-support branch)

### I1 — ReDoS via custom regex patterns ✅

User-defined patterns previously ran inline on the main UI thread. A catastrophic backtracking regex (e.g. `(a+)+$`) against long text could hang the extension indefinitely.

**Fix:** Custom patterns now run inside a `RegexWorker` (Web Worker) with a 2-second timeout. If the worker doesn't respond within 2 seconds, it is terminated and 0 matches are returned. The UI remains responsive throughout. Built-in patterns (email, phone, etc.) are unaffected — they are pre-validated and run inline.

**Files changed:** `src/utils/regexWorker.ts` (new), `src/editor/Editor.tsx`

### C0 — `tabs` permission over-requested ✅

Chrome Web Store flagged the `tabs` permission during review. All tab operations (`tabs.query`, `tabs.create`, `captureVisibleTab`) work with `activeTab` only.

**Fix:** Removed `tabs` from all manifests.

### S1 — No Content Security Policy ✅

No explicit CSP meant extension pages had no declared restriction on script execution sources.

**Fix:** Added `script-src 'self'; object-src 'self'; worker-src 'self'` to all manifests. Chrome uses object notation; Firefox MV2 uses string format.

---

## DEFERRED — Require extension + backend update (target: v1.2.0)

### H1 — Activation token never expires server-side

`license-validate` stores `activation_token_issued_at` but never checks it. A stolen token is valid forever until the device is manually revoked.

**How to implement:**
1. In `activateLicense()` (`src/core/premiumGate/index.ts`), persist `licenseKey` to `chrome.storage.local`
2. In `verifyLicenseNow()`, when `valid: false` and `error === 'TOKEN_EXPIRED'`, auto-re-activate using stored key before revoking premium
3. Backend: reject tokens older than 90 days with `{ valid: false, error: 'TOKEN_EXPIRED' }`

### C2 — Free-tier daily limit is client-side only

`src/core/usageLimiter/index.ts` stores the export counter in `chrome.storage.local`. Any user can reset it via Chrome DevTools. Accepted risk — free tier is a conversion funnel, not a hard paywall.

**Option for v1.2.0:** Issue a signed daily token from the server on first use; extension validates locally without a per-export API call.

---

## Dependency audit

`npm audit` reports 0 vulnerabilities for both the extension (root) and the web app (`apps/web`). The web app moved to Next.js 16 to pick up the patched `postcss` it bundles. Re-run `npm audit` in both directories before each release.
