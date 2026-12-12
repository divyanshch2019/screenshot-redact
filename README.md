# PixelCloak

Redact sensitive information from screenshots before you share them. PixelCloak is a browser extension for Chrome, Edge, and Firefox that captures the current tab, finds emails, phone numbers, card numbers, and other secrets on the page, and exports a flattened PNG with those areas blacked out or blurred.

Everything happens in your browser. Screenshots are never uploaded, and the extension does not collect usage data. The only network calls are license activation and license checks for the optional premium plan.

![PixelCloak demo](apps/web/public/demo.gif)

## Features

- **One-step capture.** Click the toolbar button or press `Alt+Shift+S` to capture the visible tab and open the editor.
- **Automatic detection.** Reads the page text and boxes out sensitive values:
  - email addresses
  - phone numbers (US, Canada, and international)
  - credit card numbers, validated with the Luhn check
  - US Social Security numbers
  - API keys and tokens (Stripe, AWS, GitHub, bearer tokens, and more)
  - JSON Web Tokens
- **Manual tools.** Draw your own redaction boxes, move and resize them, or crop the image.
- **Two styles.** Solid blackout or blur with adjustable opacity.
- **Custom patterns.** Add your own regular expressions. They run in a Web Worker with a 2 second timeout, so a bad pattern cannot freeze the editor.
- **Flattened export.** The exported PNG contains the redacted pixels only, so nothing can be recovered by removing a layer.

## Free and premium

The free plan covers email, phone, and card detection with 5 exports per day. Premium adds unlimited exports, SSN, API key, and JWT detection, and custom patterns. Licenses are verified against a small backend (Supabase edge functions in `supabase/`). A cached license keeps working offline for a 7 day grace period.

## Getting started

Requirements: Node.js 20 or newer and npm 10 or newer.

```bash
git clone https://github.com/divyanshch2019/screenshot-redact.git
cd screenshot-redact
npm install
npm run build:chrome      # output in dist/chrome
```

Load the extension:

- **Chrome or Edge:** open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `dist/chrome`.
- **Firefox:** run `npm run build:firefox`, open `about:debugging`, choose **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL` (production builds read `.env.production`) if you want to test license activation against your own Supabase project.

## Scripts

| Command | Purpose |
|---|---|
| `npm run build:chrome` | Production build for Chrome and Edge |
| `npm run build:firefox` | Production build for Firefox |
| `npm run build:chrome:dev` | Development build using the dev environment |
| `npm test` | Run the unit tests (Vitest) |
| `npm run test:watch` | Re-run tests on change |
| `npm run typecheck` | TypeScript check |
| `npm run dev:web` | Run the marketing and account website |

## Project structure

```
src/
  background.ts        Service worker: capture, text extraction, editor hand-off
  popup/ editor/ settings/   Extension UI (React)
  core/
    detection/         Pattern-based sensitive data detection
    redaction/         Redaction state and canvas rendering
    premiumGate/       License activation and verification
    usageLimiter/      Daily export limit
apps/web/              Next.js site: pricing, account, license pages
packages/shared/       Types shared between the extension and the site
supabase/              Edge functions and migrations for licensing
docs/                  Architecture, API, deployment, and security notes
```

## Documentation

- [Build instructions](docs/development/build-instructions.md) (also used for Firefox add-on review)
- [Architecture](docs/architecture/redactly-system-architecture.md)
- [License API](docs/api/license-api-spec.md)
- [Testing strategy](docs/development/testing-strategy.md)
- [Security findings](docs/development/security-findings.md)

## Contributing

Issues and ideas are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Roadmap

Planned work is tracked in [issues](https://github.com/divyanshch2019/screenshot-redact/issues), including match-level redaction boxes, shadow DOM and iframe support, and more detectors.

## Reporting security issues

Please open a private security advisory on GitHub (Security tab, then **Report a vulnerability**) instead of a public issue.

## License

Copyright 2026 Divyansh Chaudhary. Released under the [PolyForm Strict License 1.0.0](LICENSE). You may view and use the software for noncommercial purposes, but you may not distribute it or make changes or new works based on it. For any other use, contact the author for written permission.
