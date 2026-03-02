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
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
  phone: /(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/,
  credit_card: /\b(?:\d[ -]*?){13,19}\b/,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/,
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
      if (pattern && pattern.test(block.text)) {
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
