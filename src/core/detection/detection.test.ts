import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DETECTION_ENABLED,
  detectSensitiveBlocks,
  passesLuhn,
  type DetectionType,
  type DOMTextBlock,
} from './index'

function block(text: string, rect = { x: 10, y: 20, width: 100, height: 16 }): DOMTextBlock {
  return { text, rect }
}

function detects(type: DetectionType, text: string): boolean {
  return detectSensitiveBlocks([block(text)], [type]).length === 1
}

describe('passesLuhn', () => {
  it('accepts well-known valid test card numbers', () => {
    expect(passesLuhn('4111111111111111')).toBe(true)
    expect(passesLuhn('5500000000000004')).toBe(true)
    expect(passesLuhn('378282246310005')).toBe(true)
    expect(passesLuhn('6011111111111117')).toBe(true)
  })

  it('rejects numbers with a wrong check digit', () => {
    expect(passesLuhn('4111111111111112')).toBe(false)
  })

  it('rejects non-digit input and the empty string', () => {
    expect(passesLuhn('4111-1111-1111-1111')).toBe(false)
    expect(passesLuhn('')).toBe(false)
  })
})

describe('email detection', () => {
  it('matches common email formats', () => {
    expect(detects('email', 'Contact: jane.doe+news@example.co.uk')).toBe(true)
    expect(detects('email', 'USER@EXAMPLE.COM')).toBe(true)
  })

  it('ignores text without an email address', () => {
    expect(detects('email', 'no address here @ all')).toBe(false)
    expect(detects('email', 'user@localhost')).toBe(false)
  })
})

describe('phone detection', () => {
  it('matches US and Canadian formats', () => {
    expect(detects('phone', '(415) 555-2671')).toBe(true)
    expect(detects('phone', '415-555-2671')).toBe(true)
    expect(detects('phone', '415.555.2671')).toBe(true)
    expect(detects('phone', '+1 415 555 2671')).toBe(true)
  })

  it('matches international numbers', () => {
    expect(detects('phone', '+44 20 7946 0958')).toBe(true)
  })

  it('ignores digit runs that are not phone numbers', () => {
    expect(detects('phone', 'Order 1234567')).toBe(false)
    expect(detects('phone', 'Version 12.34.56')).toBe(false)
  })
})

describe('credit card detection', () => {
  it('matches valid card numbers with and without separators', () => {
    expect(detects('credit_card', '4111111111111111')).toBe(true)
    expect(detects('credit_card', '4111 1111 1111 1111')).toBe(true)
    expect(detects('credit_card', '5500-0000-0000-0004')).toBe(true)
    expect(detects('credit_card', 'Amex 3782 822463 10005')).toBe(true)
    expect(detects('credit_card', '378282246310005')).toBe(true)
  })

  it('rejects card-shaped numbers that fail the Luhn check', () => {
    expect(detects('credit_card', '4111 1111 1111 1112')).toBe(false)
  })

  it('rejects numbers with an unknown card prefix', () => {
    expect(detects('credit_card', '9111 1111 1111 1111')).toBe(false)
  })
})

describe('ssn detection', () => {
  it('matches formatted SSNs', () => {
    expect(detects('ssn', 'SSN 123-45-6789')).toBe(true)
  })

  it('rejects reserved area, group, and serial numbers', () => {
    expect(detects('ssn', '000-12-3456')).toBe(false)
    expect(detects('ssn', '666-12-3456')).toBe(false)
    expect(detects('ssn', '900-12-3456')).toBe(false)
    expect(detects('ssn', '123-00-6789')).toBe(false)
    expect(detects('ssn', '123-45-0000')).toBe(false)
  })
})

describe('api key detection', () => {
  it('matches common token formats', () => {
    expect(detects('api_key', 'AKIAIOSFODNN7EXAMPLE')).toBe(true)
    expect(detects('api_key', `ghp_${'a'.repeat(36)}`)).toBe(true)
    expect(detects('api_key', `sk_test_${'A1'.repeat(14)}`)).toBe(true)
    expect(detects('api_key', `whsec_${'b'.repeat(32)}`)).toBe(true)
    expect(detects('api_key', 'Authorization: Bearer abc123.def456-ghi789')).toBe(true)
  })

  it('ignores short or unrelated strings', () => {
    expect(detects('api_key', 'sk_live_short')).toBe(false)
    expect(detects('api_key', 'just some ordinary text')).toBe(false)
  })
})

describe('jwt detection', () => {
  it('matches a three-part JWT', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0In0.c2lnbmF0dXJl'
    expect(detects('jwt', `token=${jwt}`)).toBe(true)
  })

  it('ignores dotted text that is not a JWT', () => {
    expect(detects('jwt', 'file.name.txt')).toBe(false)
  })
})

describe('detectSensitiveBlocks', () => {
  it('returns an auto-sourced box that copies the block rectangle', () => {
    const rect = { x: 5, y: 6, width: 70, height: 12 }
    const result = detectSensitiveBlocks([block('jane@example.com', rect)], ['email'])
    expect(result).toEqual([{ ...rect, source: 'auto' }])
  })

  it('returns one box per block even when several types match', () => {
    const text = 'jane@example.com 4111111111111111'
    const result = detectSensitiveBlocks([block(text)], ['email', 'credit_card'])
    expect(result).toHaveLength(1)
  })

  it('only checks the enabled types', () => {
    const blocks = [block('jane@example.com'), block('4111111111111111')]
    expect(detectSensitiveBlocks(blocks, ['credit_card'])).toHaveLength(1)
    expect(detectSensitiveBlocks(blocks, [])).toHaveLength(0)
  })

  it('checks every type when none are specified', () => {
    const blocks = [block('jane@example.com'), block('123-45-6789')]
    expect(detectSensitiveBlocks(blocks)).toHaveLength(2)
  })

  it('returns nothing for an empty block list', () => {
    expect(detectSensitiveBlocks([])).toEqual([])
  })

  it('does not carry regex state between calls', () => {
    const blocks = [block('jane@example.com')]
    expect(detectSensitiveBlocks(blocks, ['email'])).toHaveLength(1)
    expect(detectSensitiveBlocks(blocks, ['email'])).toHaveLength(1)
  })
})

describe('DEFAULT_DETECTION_ENABLED', () => {
  it('enables only the low-noise types by default', () => {
    expect(DEFAULT_DETECTION_ENABLED).toEqual({
      email: true,
      phone: true,
      credit_card: true,
      ssn: false,
      api_key: false,
      jwt: false,
    })
  })
})
