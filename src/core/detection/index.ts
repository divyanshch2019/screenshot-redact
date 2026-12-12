import type { RedactionBox } from '../../state/uiState'

export type DOMTextBlock = {
  text: string
  rect: {
    x: number
    y: number
    width: number
    height: number
  }
}

export type DetectionType = 'email' | 'phone' | 'credit_card' | 'ssn' | 'api_key' | 'jwt'
export type DetectionEnabled = Record<DetectionType, boolean>

export const DEFAULT_DETECTION_ENABLED: DetectionEnabled = {
  email: true,
  phone: true,
  credit_card: true,
  ssn: false,
  api_key: false,
  jwt: false,
}

const PATTERNS: Partial<Record<DetectionType, RegExp[]>> = {
  email: [
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  ],
  phone: [
    // US/CA: (NXX) NXX-XXXX, NXX-NXX-XXXX, NXX.NXX.XXXX, +1-NXX-...
    // Uses lookbehind/ahead instead of \b so parenthetical format matches at text-node start
    /(?<!\d)(?:\+?1[-.\s]?)?(?:\([2-9][0-9]{2}\)[.\s-]?|[2-9][0-9]{2}[-.\s])[0-9]{3}[-.\s][0-9]{4}(?!\d)/,
    // International: +XX... or +XXX... (non-US country codes)
    /\+(?!1\b)[1-9][0-9]{1,2}[-.\s][0-9]{2,4}[-.\s][0-9]{3,4}(?:[-.\s][0-9]{2,4})?(?!\d)/,
  ],
  credit_card: [
    // Visa (4xxx 16-digit), Mastercard (51-55 / 2221-2720), Amex (34/37 15-digit, grouped 4-6-5 or 4-4-4-3), Discover (6011/65)
    /\b(?:4[0-9]{3}(?:[ -]?[0-9]{4}){3}|5[1-5][0-9]{2}(?:[ -]?[0-9]{4}){3}|2(?:2[2-9][1-9]|[3-6][0-9]{2}|7[01][0-9]|720)[0-9](?:[ -]?[0-9]{4}){3}|3[47][0-9]{2}(?:[ -]?[0-9]{6}[ -]?[0-9]{5}|(?:[ -]?[0-9]{4}){2}[ -]?[0-9]{3,4})|6(?:011|5[0-9]{2})(?:[ -]?[0-9]{4}){3})\b/,
  ],
  ssn: [
    /\b(?!000|666|9\d{2})\d{3}[- ]?(?!00)\d{2}[- ]?(?!0000)\d{4}\b/,
  ],
  api_key: [
    // Stripe: sk_live_VALUE, sk_test_VALUE, pk_live_VALUE (double-underscore), and no-env variants
    /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{24,}\b/i,
    // Generic prefixed keys: api_prod_VALUE, api_testVALUE, sk_VALUE
    /\b(?:sk|pk|rk|api)_(?:(?:live|test|dev|prod)_?)?[A-Za-z0-9]{16,}\b/i,
    // AWS access key ID
    /\bAKIA[0-9A-Z]{16}\b/,
    // GitHub tokens: ghp_, ghs_, gho_, github_pat_
    /\b(?:ghp|ghs|gho|ghu)_[A-Za-z0-9]{36,}\b/,
    /\bgithub_pat_[A-Za-z0-9_]{82}\b/,
    // Resend / generic service tokens: re_XXXXX (allow underscores in token body)
    /\bre_[A-Za-z0-9_]{32,}\b/,
    // Webhook secrets: whsec_XXXXX
    /\bwhsec_[A-Za-z0-9_]{32,}\b/,
    // Bearer tokens in Authorization headers
    /\bBearer\s+[A-Za-z0-9\-._~+/]+=*\b/i,
  ],
  jwt: [
    /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
  ],
}

/** Luhn checksum - rejects digit sequences that cannot be real card numbers. */
export function passesLuhn(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false
  let sum = 0
  let shouldDouble = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = Number(digits[i])
    if (shouldDouble) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    shouldDouble = !shouldDouble
  }
  return sum % 10 === 0
}

function matchesPattern(type: DetectionType, pattern: RegExp, text: string): boolean {
  const match = pattern.exec(text)
  if (!match) return false
  if (type === 'credit_card') return passesLuhn(match[0].replace(/[ -]/g, ''))
  return true
}

function matchesAny(type: DetectionType, text: string, patterns: RegExp[]): boolean {
  for (const p of patterns) {
    try { if (matchesPattern(type, p, text)) return true } catch { /* skip malformed */ }
  }
  return false
}

export function detectSensitiveBlocks(
  domBlocks: DOMTextBlock[],
  enabledTypes?: DetectionType[],
): Omit<RedactionBox, 'id'>[] {
  const results: Omit<RedactionBox, 'id'>[] = []
  const types = enabledTypes ?? (Object.keys(PATTERNS) as DetectionType[])

  for (const block of domBlocks) {
    for (const type of types) {
      const patterns = PATTERNS[type]
      if (patterns && matchesAny(type, block.text, patterns)) {
        results.push({
          x: block.rect.x,
          y: block.rect.y,
          width: block.rect.width,
          height: block.rect.height,
          source: 'auto',
        })
        break
      }
    }
  }

  return results
}
