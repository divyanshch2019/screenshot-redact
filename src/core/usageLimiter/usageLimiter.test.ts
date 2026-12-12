import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installChromeStorageMock } from '../../test/chromeStorageMock'
import { canExport, getDailyLimit, recordExport } from './index'

describe('usageLimiter', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-12T10:00:00Z'))
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  describe('getDailyLimit', () => {
    it('defaults to 5 when nothing is stored', async () => {
      installChromeStorageMock()
      expect(await getDailyLimit()).toBe(5)
    })

    it('uses the stored limit when it is a number', async () => {
      installChromeStorageMock({ dailyLimit: 3 })
      expect(await getDailyLimit()).toBe(3)
    })

    it('ignores a stored limit that is not a number', async () => {
      installChromeStorageMock({ dailyLimit: '3' })
      expect(await getDailyLimit()).toBe(5)
    })
  })

  describe('canExport', () => {
    it('allows a fresh install the full daily limit', async () => {
      installChromeStorageMock()
      expect(await canExport()).toEqual({ allowed: true, remaining: 5 })
    })

    it('counts down remaining exports for today', async () => {
      installChromeStorageMock({ usageCount: 2, lastUsageDate: '2026-12-12' })
      expect(await canExport()).toEqual({ allowed: true, remaining: 3 })
    })

    it('blocks exports once the limit is reached', async () => {
      installChromeStorageMock({ usageCount: 5, lastUsageDate: '2026-12-12' })
      expect(await canExport()).toEqual({ allowed: false, remaining: 0 })
    })

    it('never reports a negative remaining count', async () => {
      installChromeStorageMock({ usageCount: 9, lastUsageDate: '2026-12-12' })
      expect(await canExport()).toEqual({ allowed: false, remaining: 0 })
    })

    it('resets the count when the stored date is not today', async () => {
      installChromeStorageMock({ usageCount: 5, lastUsageDate: '2026-12-11' })
      expect(await canExport()).toEqual({ allowed: true, remaining: 5 })
    })

    it('respects a custom daily limit', async () => {
      installChromeStorageMock({ dailyLimit: 2, usageCount: 2, lastUsageDate: '2026-12-12' })
      expect(await canExport()).toEqual({ allowed: false, remaining: 0 })
    })

    it('gives premium users unlimited exports', async () => {
      installChromeStorageMock({ isPremium: true, usageCount: 99, lastUsageDate: '2026-12-12' })
      expect(await canExport()).toEqual({ allowed: true, remaining: Infinity })
    })

    it('does not treat a non-boolean isPremium value as premium', async () => {
      installChromeStorageMock({ isPremium: 'true', usageCount: 5, lastUsageDate: '2026-12-12' })
      expect((await canExport()).allowed).toBe(false)
    })
  })

  describe('recordExport', () => {
    it('starts the count at 1 on the first export', async () => {
      const store = installChromeStorageMock()
      await recordExport()
      expect(store).toMatchObject({ usageCount: 1, lastUsageDate: '2026-12-12' })
    })

    it('increments the count within the same day', async () => {
      const store = installChromeStorageMock({ usageCount: 2, lastUsageDate: '2026-12-12' })
      await recordExport()
      expect(store).toMatchObject({ usageCount: 3, lastUsageDate: '2026-12-12' })
    })

    it('restarts the count on a new day', async () => {
      const store = installChromeStorageMock({ usageCount: 4, lastUsageDate: '2026-12-11' })
      await recordExport()
      expect(store).toMatchObject({ usageCount: 1, lastUsageDate: '2026-12-12' })
    })

    it('eventually blocks further exports', async () => {
      installChromeStorageMock()
      for (let i = 0; i < 5; i++) await recordExport()
      expect((await canExport()).allowed).toBe(false)
    })
  })
})
