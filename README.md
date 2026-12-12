# PixelCloak — Build Instructions

PixelCloak is a browser extension that captures, detects, and redacts sensitive information from screenshots locally. All processing happens in the browser — no data is uploaded to any server.

---

## Build environment requirements

| Requirement | Version |
|---|---|
| Operating system | macOS, Linux, or Windows |
| Node.js | 20 or higher (tested on v25.8.1) |
| npm | 10 or higher (tested on v11.11.0) |

### Install Node.js

Download from [nodejs.org](https://nodejs.org) or use a version manager:

```bash
# Using nvm (macOS / Linux)
nvm install 20
nvm use 20

# Verify
node --version
npm --version
```

---

## Install dependencies

```bash
npm install
```

---

## Build the Firefox extension

```bash
npm run build:firefox
```

Output is written to `dist/firefox/`.

### Create the submission zip

```bash
cd dist/firefox && zip -r ../../pixelcloak-firefox-1.0.0.zip . && cd ../..
```

---

## Build the Chrome / Edge extension

```bash
npm run build:chrome
```

Output is written to `dist/chrome/`.

---

## Run the tests and type checks

```bash
npm test            # run the unit tests once (Vitest)
npm run test:watch  # re-run tests on change
npm run typecheck   # TypeScript project build check
```

Unit tests live next to the code they cover, for example `src/core/detection/detection.test.ts`.
`src/test/chromeStorageMock.ts` provides an in-memory `chrome.storage.local` for tests.

---

## All available build commands

| Command | Output | Purpose |
|---|---|---|
| `npm run build:firefox` | `dist/firefox/` | Firefox production build |
| `npm run build:chrome` | `dist/chrome/` | Chrome / Edge production build |
| `npm run build:firefox:dev` | `dist/firefox/` | Firefox development build (dev Supabase) |
| `npm run build:chrome:dev` | `dist/chrome/` | Chrome development build (dev Supabase) |

---

## Technology stack

| Tool | Version | Purpose |
|---|---|---|
| [Vite](https://vitejs.dev) | ^6.0.0 | Bundler and build tool |
| [Vitest](https://vitest.dev) | ^5.1.2 | Unit tests |
| [TypeScript](https://www.typescriptlang.org) | ^5.7.0 | Type-safe JavaScript |
| [React](https://react.dev) | ^19.0.0 | UI components |
| [webextension-polyfill](https://github.com/mozilla/webextension-polyfill) | ^0.12.0 | Firefox/Chrome API compatibility |

---

## Source structure

```
src/
  background.ts          # Service worker / background script
  popup/                 # Extension popup UI
  editor/                # Redaction editor UI
  settings/              # Settings page UI
  core/
    detection/           # Sensitive data detection (regex-based)
    redaction/           # Canvas redaction rendering
    premiumGate/         # License verification
    usageLimiter/        # Daily export limit
  utils/
    regexWorker.ts       # Web Worker for safe custom regex execution
  lib/
    browser-compat.ts    # Firefox/Chrome API shim

public/
  manifest.chrome.json   # Chrome / Edge MV3 manifest
  manifest.firefox.json  # Firefox MV2 manifest
  icons/                 # Extension icons
```

---

## Notes for Mozilla reviewers

- The `dist/firefox/assets/uiState-*.js` file contains compiled React framework code. The `innerHTML` assignments flagged by the linter are internal to React's rendering engine and are not direct uses of `innerHTML` with user-supplied data in the extension source code.
- Custom regex patterns entered by the user are executed inside a Web Worker (`regexWorker.ts`) with a 2-second timeout to prevent UI hangs from malicious patterns.
- The extension does not collect, transmit, or store any user data or screenshot content. All processing is local.
