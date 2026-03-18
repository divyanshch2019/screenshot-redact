# Security Findings — March 2026 Audit

## Status overview

| ID | Finding | Severity | Status |
|---|---|---|---|
| C1 | No rate limiting on public license endpoints | Critical | **Fixed** — deployed 2026-03-17 |
| C2 | Free-tier usage limit is client-side only | Critical | Deferred — needs extension update |
| H1 | Activation token never expires server-side | High | Deferred — needs extension update |
| H2 | `deviceName` stored without length/content validation | High | **Fixed** — deployed 2026-03-15 |
| H3 | Webhook email fallback allows unintended account linking | High | **Fixed** — deployed 2026-03-15 |
| M3 | No RLS policies on database tables | Medium | **Fixed** — migration 20250107 |
| M4 | `webhook_events` table grows indefinitely | Medium | **Fixed** — pg_cron scheduled 2026-03-17 |
| M1 | CORS wildcard on public endpoints | Medium | Intentional — required for Chrome extension |
| L2 | Verbose database errors in function logs | Low | Accepted |
| I1 | ReDoS via custom regex patterns | Info | Deferred — needs extension update |

---

## DEFERRED — Require extension update (target: v1.1.0)

### H1 — Activation token never expires server-side

`license-validate` stores `activation_token_issued_at` but never checks it. A stolen token is valid forever until the device is manually revoked.

**How to implement:**
1. In `activateLicense()` (`src/core/premiumGate/index.ts`), persist `licenseKey` to `chrome.storage.local`
2. In `verifyLicenseNow()`, when `valid: false` and `error === 'TOKEN_EXPIRED'`, auto-re-activate using stored key before revoking premium
3. Backend: reject tokens older than 90 days with `{ valid: false, error: 'TOKEN_EXPIRED' }`

### C2 — Free-tier daily limit is client-side only

`src/core/usageLimiter/index.ts` stores the export counter in `chrome.storage.local`. Any user can reset it via Chrome DevTools. Accepted risk — free tier is a conversion funnel, not a hard paywall.

**Option for v1.1.0:** Issue a signed daily token from the server on first use; extension validates locally without a per-export API call.

### I1 — ReDoS via custom regex patterns

User-defined patterns run inline without a timeout. A catastrophic backtracking pattern on long OCR output can hang the extension.

**How to implement:** Move custom pattern matching into a Web Worker with a 2-second timeout. Skip the pattern and show a warning if it doesn't resolve in time.
