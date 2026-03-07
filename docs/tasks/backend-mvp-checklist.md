# PixelCloak Backend MVP Checklist

This document defines the minimal backend required to launch PixelCloak premium licensing.

Claude must implement these tasks sequentially.

The backend must remain small and focused only on licensing and payments.

---

# Phase 1 — Repository Setup

Goal: Introduce web + backend without interfering with extension code.

Tasks:

- Create monorepo directory structure
- Add Next.js web app
- Add Supabase configuration
- Add shared types package
- Ensure extension build pipeline remains unchanged

Success Criteria:

- Extension still builds
- Web app runs independently
- Backend functions deploy independently

---

# Phase 2 — Authentication

Goal: Allow users to login to manage licenses.

Tasks:

- Configure Supabase Auth
- Enable Google OAuth
- Enable email magic link login
- Create login page

Success Criteria:

User can log in and see account page.

---

# Phase 3 — Database Setup

Goal: Create licensing tables.

Tasks:

Apply schema:

docs/database/redactly-schema.sql

Tables required:

- profiles
- licenses
- license_devices
- billing_orders
- webhook_events

Success Criteria:

Tables created in Supabase.

---

# Phase 4 — License Verification API

Goal: Allow extension to verify license.

Endpoint:

POST /api/license/verify

Implementation:

- license hash lookup
- device hash lookup
- device activation logic
- automatic device rotation when slots full (revoke oldest, activate new)
- response formatting

Success Criteria:

Extension receives valid premium response.
New device installs never hit a limit error — rotation is automatic.

---

# Phase 5 — Device Management

NOT required for MVP.

Device rotation is automatic at verification time.
No device management UI or API endpoints are needed for launch.

This is a deliberate simplification to reduce frontend complexity, support load, and user-facing error surface.

---

# Phase 6 — Payment Integration

Goal: Allow users to purchase Pro.

Tasks:

- integrate Paddle or Gumroad
- create checkout session
- handle payment webhook
- generate license after purchase

Success Criteria:

Successful payment → license generated.

---

# Phase 7 — Account Dashboard

Goal: Allow license recovery.

Pages:

/account
/account/license

Success Criteria:

User can see their license key and status.
No device management page required for MVP.

---

# Phase 8 — Extension Integration

Goal: Connect extension to backend.

Tasks:

- store licenseKey locally
- generate deviceId
- call verification API
- cache verification result

Success Criteria:

Premium unlock works.

---

# MVP Completion Criteria

PixelCloak is ready for launch when:

- users can buy Pro
- users receive license
- extension verifies license
- device limit enforced