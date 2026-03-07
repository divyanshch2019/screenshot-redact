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

const PATTERNS: Partial<Record<DetectionType, RegExp>> = {
  email: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  phone: /\b(?:\+?1[-.\s]?)?(?:\([2-9][0-9]{2}\)[.\s-]?|[2-9][0-9]{2}[-.\s])[0-9]{3}[-.\s][0-9]{4}\b/,
  credit_card: /\b(?:4[0-9]{3}(?:[ -]?[0-9]{4}){3}|5[1-5][0-9]{2}(?:[ -]?[0-9]{4}){3}|3[47][0-9]{2}(?:[ -]?[0-9]{4}){2}[ -]?[0-9]{3,4})\b/,
  ssn: /\b(?!000|666|9\d{2})\d{3}[- ]?(?!00)\d{2}[- ]?(?!0000)\d{4}\b/,
  api_key: /\b(?:sk|pk|rk|api)_(?:live|test|dev|prod)?[A-Za-z0-9]{16,}\b/i,
  jwt: /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
}

export function detectSensitiveBlocks(
  domBlocks: DOMTextBlock[],
  enabledTypes?: DetectionType[],
): Omit<RedactionBox, 'id'>[] {
  const results: Omit<RedactionBox, 'id'>[] = []
  const types = enabledTypes ?? (Object.keys(PATTERNS) as DetectionType[])

  for (const block of domBlocks) {
    for (const type of types) {
      const pattern = PATTERNS[type]
      let matched = false
      try { matched = !!pattern && pattern.test(block.text) } catch { /* skip malformed */ }
      if (matched) {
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
