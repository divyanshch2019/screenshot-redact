# Testing Strategy

## Philosophy

Keep the test suite lean and focused on high-risk areas. For a browser extension
this size, three categories matter:

1. **Unit tests** — pure logic with no browser dependencies (highest ROI)
2. **E2E tests** — real browser smoke tests before store submissions
3. Skip snapshot tests and full React component coverage — brittle, low ROI

---

## 1. Unit Tests — Vitest

Vitest is the right choice: it shares the same Vite config, requires no separate
build setup, and runs in milliseconds.

### What to test

| Area | Why |
|---|---|
| Detection regexes (`src/core/detection/`) | Silent breakage — a bad regex ships unnoticed |
| Custom pattern validation | User-defined input that can throw |
| Usage limiter logic | Counter + daily reset — easy to break |
| Premium gate state transitions | Licensing is security-sensitive |

### What NOT to unit test

- React component rendering — test the logic not the JSX
- `chrome.*` API wrappers — mock hell, low confidence
- Vite/build config — tested implicitly by builds

### Setup

```bash
npm install -D vitest
```

Add to `package.json`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

Add to `vite.config.ts`:
```ts
test: {
  environment: 'node',
  include: ['src/**/*.test.ts'],
}
```

### Example — detection regex test

```ts
// src/core/detection/detection.test.ts
import { describe, it, expect } from 'vitest'
import { runDetection } from './index'

describe('email detection', () => {
  it('detects standard emails', () => {
    const matches = runDetection('Contact us at hello@example.com for help')
    expect(matches.some(m => m.value === 'hello@example.com')).toBe(true)
  })

  it('does not flag email-like text in URLs', () => {
    const matches = runDetection('https://example.com/user@id/profile')
    expect(matches).toHaveLength(0)
  })
})

describe('credit card detection', () => {
  it('detects 16-digit card numbers', () => {
    const matches = runDetection('Card: 4111 1111 1111 1111')
    expect(matches.some(m => m.type === 'creditCard')).toBe(true)
  })
})
```

### Example — usage limiter test

```ts
// src/core/usageLimiter/usageLimiter.test.ts
import { describe, it, expect, vi } from 'vitest'
import { shouldResetUsage } from './index'

describe('daily reset logic', () => {
  it('resets when last usage date is yesterday', () => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    expect(shouldResetUsage(yesterday.toDateString())).toBe(true)
  })

  it('does not reset when last usage date is today', () => {
    expect(shouldResetUsage(new Date().toDateString())).toBe(false)
  })
})
```

---

## 2. E2E Tests — Playwright

Run before any Chrome or Firefox store submission. Catches regressions in the
full capture → detect → redact → export flow.

### Setup

```bash
npm install -D @playwright/test playwright
npx playwright install chromium
```

Playwright supports loading unpacked extensions natively:

```ts
// e2e/extension.spec.ts
import { test, expect, chromium } from '@playwright/test'
import path from 'path'

const EXTENSION_PATH = path.resolve(__dirname, '../dist/chrome')

test('capture and detect on a test page', async () => {
  const context = await chromium.launchPersistentContext('', {
    headless: false, // extensions require non-headless
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
    ],
  })

  const page = await context.newPage()
  await page.goto('file://' + path.resolve(__dirname, 'fixtures/test-page.html'))

  // Trigger capture via keyboard shortcut
  await page.keyboard.press('Alt+Shift+S')

  // Wait for editor tab to open
  const editorPage = await context.waitForEvent('page')
  await editorPage.waitForLoadState()

  // Verify editor loaded
  await expect(editorPage).toHaveTitle(/PixelCloak/)

  await context.close()
})
```

Create `e2e/fixtures/test-page.html` with known sensitive data:

```html
<!DOCTYPE html>
<html>
  <body>
    <p>Email: test@example.com</p>
    <p>Phone: (555) 867-5309</p>
    <p>Card: 4111 1111 1111 1111</p>
  </body>
</html>
```

### When to run E2E

- Before building a new extension zip for store submission
- After any change to `background.ts`, `core/`, or `editor/Editor.tsx`
- Not on every commit — too slow for daily development

---

## 3. Recommended implementation order

1. **Now** — add Vitest, write detection regex tests (~1 hour)
2. **Before next store submission** — write usage limiter + premium gate tests (~1 hour)
3. **Before v1.1.0** — scaffold Playwright E2E for capture flow (~3 hours)
4. **Firefox E2E** — extend Playwright spec to run against `dist/firefox/` (~1 hour extra)

---

## Running tests

```bash
# Unit tests
npm test

# Unit tests in watch mode
npm run test:watch

# E2E (build first)
npm run build:chrome
npx playwright test
```
