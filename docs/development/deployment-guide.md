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

## Supabase Edge Functions

Edge functions are deployed per-project and are not affected by the extension build.
Deploy to both projects when functions change:

```bash
# Dev
supabase functions deploy --project-ref piogbhhcpvqfybtbvdoi

# Prod
supabase functions deploy --project-ref uslwvsggmnmnpycrcjjx
```
