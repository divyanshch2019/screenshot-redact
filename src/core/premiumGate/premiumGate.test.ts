import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installChromeStorageMock } from '../../test/chromeStorageMock'
import { activateLicense, ensureDeviceId, verifyLicenseNow, verifyOnStartup } from './index'

const NOW = new Date('2026-12-12T10:00:00Z').getTime()
const DAY_MS = 24 * 60 * 60 * 1000

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status })
}

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 Chrome/120', platform: 'MacIntel' })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('ensureDeviceId', () => {
  it('creates and stores an 8 character hex id on first use', async () => {
    const store = installChromeStorageMock()
    const id = await ensureDeviceId()
    expect(id).toMatch(/^[0-9a-f]{8}$/)
    expect(store.deviceId).toBe(id)
  })

  it('returns the same id on later calls', async () => {
    installChromeStorageMock()
    const first = await ensureDeviceId()
    expect(await ensureDeviceId()).toBe(first)
  })

  it('keeps an id that was already stored', async () => {
    installChromeStorageMock({ deviceId: 'abcd1234' })
    expect(await ensureDeviceId()).toBe('abcd1234')
  })
})

describe('activateLicense', () => {
  it('stores the premium state and returns the last 4 characters on success', async () => {
    const store = installChromeStorageMock({ deviceId: 'abcd1234' })
    fetchMock.mockResolvedValue(
      jsonResponse({ activationToken: 'tok-1', plan: 'lifetime', licenseLast4: 'WXYZ', maxDevices: 3 }),
    )

    const result = await activateLicense('LICENSE-KEY')

    expect(result).toEqual({ ok: true, licenseLast4: 'WXYZ' })
    expect(store).toMatchObject({
      isPremium: true,
      activationToken: 'tok-1',
      licenseLast4: 'WXYZ',
      lastLicenseVerification: NOW,
    })
  })

  it('sends the license key, device id, and a readable device name', async () => {
    installChromeStorageMock({ deviceId: 'abcd1234' })
    fetchMock.mockResolvedValue(
      jsonResponse({ activationToken: 't', plan: 'p', licenseLast4: 'AAAA', maxDevices: 1 }),
    )

    await activateLicense('LICENSE-KEY')

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toMatch(/\/functions\/v1\/license-activate$/)
    expect(JSON.parse(init.body as string)).toEqual({
      licenseKey: 'LICENSE-KEY',
      deviceId: 'abcd1234',
      deviceName: 'Chrome (MacIntel)',
    })
  })

  it('returns the server error message and stays free', async () => {
    const store = installChromeStorageMock()
    fetchMock.mockResolvedValue(jsonResponse({ error: 'Invalid license key' }, 400))

    expect(await activateLicense('bad')).toEqual({ ok: false, error: 'Invalid license key' })
    expect(store.isPremium).toBeUndefined()
  })

  it('reports a network error when the request fails', async () => {
    installChromeStorageMock()
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await activateLicense('key')).toEqual({
      ok: false,
      error: 'Network error. Check your connection.',
    })
  })

  it('reports an unexpected response when the body is not JSON', async () => {
    installChromeStorageMock()
    fetchMock.mockResolvedValue(new Response('<html>oops</html>', { status: 502 }))

    expect(await activateLicense('key')).toEqual({
      ok: false,
      error: 'Unexpected server response.',
    })
  })
})

describe('verifyLicenseNow', () => {
  it('stays free without calling the server when never activated', async () => {
    installChromeStorageMock()
    expect(await verifyLicenseNow()).toEqual({ isPremium: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('refreshes the verification time when the license is valid', async () => {
    const store = installChromeStorageMock({
      activationToken: 'tok',
      isPremium: true,
      lastLicenseVerification: NOW - 2 * DAY_MS,
    })
    fetchMock.mockResolvedValue(jsonResponse({ valid: true, plan: 'lifetime' }))

    expect(await verifyLicenseNow()).toEqual({ isPremium: true })
    expect(store.lastLicenseVerification).toBe(NOW)
  })

  it('revokes premium locally when the server rejects the license', async () => {
    const store = installChromeStorageMock({ activationToken: 'tok', isPremium: true })
    fetchMock.mockResolvedValue(jsonResponse({ valid: false, error: 'Revoked' }))

    expect(await verifyLicenseNow()).toEqual({ isPremium: false })
    expect(store).toMatchObject({ isPremium: false, activationToken: '' })
  })

  it('keeps premium during the grace period when offline', async () => {
    installChromeStorageMock({
      activationToken: 'tok',
      isPremium: true,
      lastLicenseVerification: NOW - 3 * DAY_MS,
    })
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await verifyLicenseNow()).toEqual({ isPremium: true })
  })

  it('drops premium after the 7 day grace period when offline', async () => {
    const store = installChromeStorageMock({
      activationToken: 'tok',
      isPremium: true,
      lastLicenseVerification: NOW - 8 * DAY_MS,
    })
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await verifyLicenseNow()).toEqual({ isPremium: false })
    expect(store.isPremium).toBe(false)
  })

  it('treats a server error as transient and does not revoke the license', async () => {
    const store = installChromeStorageMock({
      activationToken: 'tok',
      isPremium: true,
      lastLicenseVerification: NOW - DAY_MS,
    })
    fetchMock.mockResolvedValue(jsonResponse({ error: 'rate limited' }, 429))

    expect(await verifyLicenseNow()).toEqual({ isPremium: true })
    expect(store.activationToken).toBe('tok')
  })
})

describe('verifyOnStartup', () => {
  it('does nothing when never activated', async () => {
    installChromeStorageMock()
    await verifyOnStartup()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('skips the server when verified within the last 24 hours', async () => {
    installChromeStorageMock({
      activationToken: 'tok',
      isPremium: true,
      lastLicenseVerification: NOW - DAY_MS / 2,
    })
    await verifyOnStartup()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('verifies with the server when the last check is older than 24 hours', async () => {
    installChromeStorageMock({
      activationToken: 'tok',
      isPremium: true,
      lastLicenseVerification: NOW - 2 * DAY_MS,
    })
    fetchMock.mockResolvedValue(jsonResponse({ valid: true, plan: 'lifetime' }))

    await verifyOnStartup()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
