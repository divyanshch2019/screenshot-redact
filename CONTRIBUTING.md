# Contributing to PixelCloak

Thanks for your interest in PixelCloak. Bug reports, detection false positives and misses, and feature ideas are welcome.

## Before you start

This project is released under the [PolyForm Strict License 1.0.0](LICENSE). The license does not allow others to distribute the code or make changes or new works based on it without written permission. That means:

- **Issues are always welcome.** Open one for bugs, ideas, and questions.
- **Code contributions need agreement first.** Open an issue and wait for a reply before you write a pull request. By submitting a pull request, you confirm the work is yours and give the project owner permission to use, modify, and distribute it as part of PixelCloak under the project's license.

## Reporting a bug

Use the **Bug report** issue template. The most useful reports include:

- the browser and version, and the extension version
- the steps to reproduce
- what you expected and what happened
- for detection problems, the text that was missed or wrongly matched, with real personal data replaced by fake values

Never post real personal data, API keys, or license keys in an issue.

## Reporting a security problem

Do not open a public issue. Use [GitHub's private vulnerability reporting](https://github.com/divyanshch2019/screenshot-redact/security/advisories/new).

## Development setup

You need Node.js 20 or newer and npm 10 or newer.

```bash
npm install
npm test            # unit tests (Vitest)
npm run typecheck   # TypeScript check
npm run build:chrome
npm run build:firefox
```

The web app lives in `apps/web`. Run `npm install` and `npm run build` there when you change it. See the [README](README.md) for loading the extension in a browser.

## Pull request checklist

- The change is linked to an issue that was discussed first.
- `npm test` and `npm run typecheck` pass.
- Both `npm run build:chrome` and `npm run build:firefox` succeed.
- New logic has unit tests, and detection changes have both matching and non-matching cases.
- Commit messages are short and in the imperative, for example `Fix Amex card detection`.
- Do not add secrets or real personal data anywhere in code, tests, or screenshots.
