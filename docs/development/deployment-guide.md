# Deployment Guide

This guide covers how to deploy the PixelCloak web frontend and Chrome extension
with the correct environment variables for each target environment.

---

## Environments

| | Dev | Prod |
|---|---|---|
| **Frontend URL** | dev.pixelcloak.app | pixelcloak.app |
| **Netlify site ID** | `accb5348-a53f-48a0-8367-dbbe13cb013b` | `21261401-13e4-463e-bcfb-44028d74d207` |
| **Supabase project** | `piogbhhcpvqfybtbvdoi` | `uslwvsggmnmnpycrcjjx` |
| **Supabase URL** | `https://piogbhhcpvqfybtbvdoi.supabase.co` | `https://uslwvsggmnmnpycrcjjx.supabase.co` |
| **DEV badge visible** | Yes (amber, top-left) | No |

---

## Web Frontend

### Local development

Local dev always runs against the dev Supabase project.
Environment is read from `apps/web/.env.local` (never committed).

```bash
npm run dev:web
```

### Deploy to dev.pixelcloak.app

```bash
netlify deploy --prod --site accb5348-a53f-48a0-8367-dbbe13cb013b
```

Run from `apps/web/` or the repo root (netlify.toml points to the right publish dir).

### Deploy to pixelcloak.app (production)

```bash
netlify deploy --prod --site 21261401-13e4-463e-bcfb-44028d74d207
```

### Required Netlify environment variables

Set these via the Netlify dashboard or `netlify env:set` for **each site separately**.

| Variable | Dev site value | Prod site value |
|---|---|---|
| `NEXT_PUBLIC_APP_ENV` | `development` | `production` |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://piogbhhcpvqfybtbvdoi.supabase.co` | `https://uslwvsggmnmnpycrcjjx.supabase.co` |
| `NEXT_PUBLIC_API_BASE_URL` | `https://piogbhhcpvqfybtbvdoi.supabase.co` | `https://uslwvsggmnmnpycrcjjx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_P1iBGLfm9Ga7wd8HwWdD3A_e1hKCTt-` | `sb_publishable_wGhLb9v55iVJ6mx0iXGq-Q_lM5UNu_4` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | dev JWT (see `.env.local`) | prod JWT (see `.env.local`) |

> **Important:** `NEXT_PUBLIC_SUPABASE_ANON_KEY` must be the **JWT** (`eyJ...`), not the
> publishable key (`sb_publishable_...`). Supabase Auth rejects the publishable key format
> on `/auth/v1/otp` and other auth endpoints.

### Verifying the environment

Open the deployed site — a yellow **DEV** badge appears next to the logo whenever
`NEXT_PUBLIC_APP_ENV` is not `production`. If you see it on pixelcloak.app, the
env var is wrong.

---

## Chrome / Edge Extension

### How environment selection works

Vite loads environment files based on build mode:

| Command | Mode | Env files loaded |
|---|---|---|
| `npm run dev` | `development` | `.env`, `.env.development` |
| `npm run build` | `production` | `.env`, **`.env.production`** (overrides `.env`) |
| `npm run build:dev` | `development` | `.env`, `.env.development` |

`.env` → dev Supabase (`piogbhhcpvqfybtbvdoi`)
`.env.production` → prod Supabase (`uslwvsggmnmnpycrcjjx`)

There is no manual key-swapping required. The correct URL is injected at build time.

### Building for local development (sideloaded)

```bash
npm run dev        # hot-reload dev server
# or
npm run build:dev  # one-off dev build into dist/
```

Load `dist/` as an unpacked extension in Chrome (`chrome://extensions` → Load unpacked).

### Building for Chrome / Edge store submission

```bash
npm run build      # always uses .env.production → prod Supabase
```

Then zip the `dist/` folder:

```bash
cd dist && zip -r ../pixelcloak-extension.zip . && cd ..
```

Upload `pixelcloak-extension.zip` to the Chrome Web Store or Edge Add-ons dashboard.

### Verifying the build targets the right environment

After building, check `dist/background.js` (or any JS chunk) for the Supabase URL:

```bash
grep -o 'supabase\.co' dist/background.js
# Should print: uslwvsggmnmnpycrcjjx.supabase.co for prod builds
grep -o '[a-z]*\.supabase\.co' dist/background.js
```

---

## Google / YouTube Account Strategy

### Use a dedicated Google account (recommended)

Create a new Google account specifically for PixelCloak (`hello@pixelcloak.app` or similar via Google Workspace, or a free `pixelcloak@gmail.com`).

**Why not your personal Gmail:**
- Chrome Web Store developer account is tied to the Google account — if you ever add team members or hand off the product, a personal account is messy to share or transfer
- YouTube channel under a personal account mixes personal and product content
- Publisher name on the Chrome Web Store shows the account name — a personal name looks less professional than "PixelCloak"

**Developer account:** `devext.karma@gmail.com`

**What to do:**
1. Use `devext.karma@gmail.com` to register the Chrome Web Store developer account ($5 one-time fee)
2. Create a YouTube channel under it named "PixelCloak"
3. Upload the promo video to that channel (can be Unlisted — just needs a URL)
4. All future extensions get published under the same account

---

## Publishing to Chrome Web Store

### First-time setup

1. Sign in with your dedicated PixelCloak Google account
2. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
3. Pay the one-time $5 developer registration fee
4. Click **Add new item**

### Build the prod extension

```bash
npm run build
cd dist && zip -r ../pixelcloak-extension.zip . && cd ..
```

### Prepare store assets

All assets and copy are documented in `docs/marketing/store-listing-assets.md`. Before submitting ensure you have:

- [ ] 5 screenshots at 1280×800 PNG — `apps/web/public/test/`
- [ ] Small promo tile 440×280 — `docs/marketing/assets/promo-tile-440x280.png`
- [ ] Large promo tile 920×680 — `docs/marketing/assets/promo-tile-920x680.png`
- [ ] YouTube promo video URL (optional)
- [ ] Privacy policy URL: `https://pixelcloak.app/privacy`
- [ ] Support email: `support@pixelcloak.app`
- [ ] Homepage URL: `https://pixelcloak.app`

### Submit

1. Upload `pixelcloak-extension.zip`
2. Fill in the store listing:
   - **Name:** PixelCloak
   - **Short description** (132 chars max): Capture, detect, and redact sensitive information from screenshots — locally. No uploads, no cloud processing.
   - **Category:** Productivity
   - **Language:** English
3. Upload screenshots and promo tiles (see assets above)
4. **Privacy practices:** select "This extension does not collect or use user data" — all processing is local
5. **Single purpose description:** Redacts sensitive information from browser screenshots locally before sharing.
6. Submit for review — typically 1–3 business days

### Updates (subsequent releases)

1. Bump `version` in `public/manifest.json` and `package.json`
2. `npm run build` → zip → upload new zip in the dashboard
3. Submit for review

---

## Publishing to Microsoft Edge Add-ons Store

### First-time setup

1. Create a Microsoft account linked to `devext.karma@gmail.com` or a dedicated `devextkarma@outlook.com`
2. Go to [Microsoft Partner Center](https://partner.microsoft.com/dashboard/microsoftedge/overview)
3. Sign in — no registration fee
4. Click **Create new extension**

### Submit

The same `pixelcloak-extension.zip` works on Edge without modification — it is a Chromium-based browser.

1. Upload `pixelcloak-extension.zip`
2. Fill in the store listing using the same content as Chrome (see `docs/marketing/store-listing-assets.md`)
3. Upload the same screenshots and promo tiles
4. **Privacy policy URL:** `https://pixelcloak.app/privacy`
5. Submit for review — typically 1–3 business days

### Updates (subsequent releases)

Same process as Chrome — upload new zip and submit for review.

---

## Publishing to Opera Add-ons Store

The same `pixelcloak-extension.zip` works on Opera without modification.

1. Go to [addons.opera.com/developer](https://addons.opera.com/developer) — log in with `devext.karma@gmail.com`
2. Click **Add new extension** → upload `pixelcloak-extension.zip`
3. Use the same store listing content as Chrome (see `docs/marketing/store-listing-assets.md`)
4. Submit for review — typically 2–4 weeks

---

## Firefox Browser Support (Planned — v1.1.0)

Firefox uses WebExtensions API (largely compatible with Chrome MV3). The same codebase will produce two build outputs.

### What changes

| Area | Change |
|---|---|
| Manifest | Separate `public/manifest.firefox.json` using MV2 format |
| Background | `background.scripts` array instead of `service_worker` |
| API calls | Add `webextension-polyfill` — maps `browser.*` to `chrome.*` automatically |
| Build | `BROWSER=firefox vite build` outputs to `dist/firefox/` |
| Distribution | Firefox Add-ons (addons.mozilla.org) — free, no annual fee |

### What does NOT change

All detection logic, canvas rendering, UI components, and license flow are unchanged.

### Implementation steps

```bash
# 1. Install polyfill
npm install webextension-polyfill
npm install -D @types/webextension-polyfill
```

**`public/manifest.firefox.json`** (key differences from Chrome):
```json
{
  "manifest_version": 2,
  "background": { "scripts": ["background.js"] },
  "browser_action": { "default_popup": "src/popup/index.html" },
  "options_ui": { "page": "src/settings/index.html" },
  "browser_specific_settings": {
    "gecko": { "id": "pixelcloak@pixelcloak.app", "strict_min_version": "109.0" }
  }
}
```

**`vite.config.ts`** — add browser flag:
```ts
const browser = process.env.BROWSER ?? 'chrome'
// copy manifest.{browser}.json → dist/manifest.json
// outDir: `dist/${browser}`
```

**`package.json`** — add build scripts:
```json
"build:chrome": "BROWSER=chrome vite build",
"build:firefox": "BROWSER=firefox vite build"
```

### Build and submit

```bash
npm run build:firefox
cd dist/firefox && zip -r ../../pixelcloak-firefox.zip . && cd ../..
```

Submit at [addons.mozilla.org/developers](https://addons.mozilla.org/developers).

---

## Supabase Edge Functions

Edge functions are deployed per-project and are not affected by the extension build.
Deploy to both projects when functions change:

```bash
# Dev
supabase functions deploy --project-ref piogbhhcpvqfybtbvdoi

# Prod
supabase functions deploy --project-ref uslwvsggmnmnpycrcjjx
```
