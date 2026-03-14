// Premium Gate — license activation and validation
// API URL: set VITE_API_BASE_URL to the Supabase project URL in .env.
// Custom domains deferred until launch.
//   dev:  https://piogbhhcpvqfybtbvdoi.supabase.co
//   prod: https://uslwvsggmnmnpycrcjjx.supabase.co
const API_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''
const GRACE_PERIOD_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
const VERIFY_INTERVAL_MS = 24 * 60 * 60 * 1000 // 24 hours

type ActivateResponse =
  | { activationToken: string; plan: string; licenseLast4: string; maxDevices: number }
  | { error: string }

type ValidateResponse =
  | { valid: true; plan: string }
  | { valid: false; error: string }

type StorageData = {
  deviceId?: string
  isPremium?: boolean
  activationToken?: string
  licenseLast4?: string
  lastLicenseVerification?: number
}


export async function ensureDeviceId(): Promise<string> {
  const data = (await chrome.storage.local.get('deviceId')) as StorageData
  if (data.deviceId) return data.deviceId
  // 8 hex chars (4 random bytes) — short enough to display, unique enough per device
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  const id = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('')
  await chrome.storage.local.set({ deviceId: id })
  return id
}

export async function activateLicense(
  licenseKey: string,
): Promise<{ ok: true; licenseLast4: string } | { ok: false; error: string }> {
  const deviceId = await ensureDeviceId()
  const ua = navigator.userAgent
  const browser = ua.includes('Edg/') ? 'Edge' : ua.includes('OPR/') || ua.includes('Opera') ? 'Opera' : ua.includes('Firefox') ? 'Firefox' : 'Chrome'
  const platform = navigator.platform || 'Desktop'
  const deviceName = `${browser} (${platform})`

  let res: Response
  try {
    res = await fetch(`${API_URL}/functions/v1/license-activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey, deviceId, deviceName }),
    })
  } catch {
    return { ok: false, error: 'Network error. Check your connection.' }
  }

  let body: ActivateResponse
  try {
    body = (await res.json()) as ActivateResponse
  } catch {
    return { ok: false, error: 'Unexpected server response.' }
  }

  if ('error' in body) {
    return { ok: false, error: body.error as string }
  }

  await chrome.storage.local.set({
    isPremium: true,
    activationToken: body.activationToken,
    licenseLast4: body.licenseLast4,
    lastLicenseVerification: Date.now(),
  })

  return { ok: true, licenseLast4: body.licenseLast4 }
}

/**
 * Always calls the API — no throttle. Use this when the result must be fresh
 * (e.g., when the editor opens). Returns the resolved premium state.
 * On network failure, keeps the existing cached state and returns it.
 */
export async function verifyLicenseNow(): Promise<{ isPremium: boolean }> {
  const data = (await chrome.storage.local.get([
    'activationToken',
    'deviceId',
    'isPremium',
    'lastLicenseVerification',
  ])) as StorageData

  // No token means never activated — stay free
  if (!data.activationToken) return { isPremium: false }

  const deviceId = await ensureDeviceId()

  // Returns cached state, respecting the grace period.
  // Used for network failures and non-2xx server errors.
  const fallback = (): { isPremium: boolean } => {
    const withinGrace = Date.now() - (data.lastLicenseVerification ?? 0) < GRACE_PERIOD_MS
    if (!withinGrace) {
      void chrome.storage.local.set({ isPremium: false })
      return { isPremium: false }
    }
    return { isPremium: data.isPremium ?? false }
  }

  let res: Response
  try {
    res = await fetch(`${API_URL}/functions/v1/license-validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activationToken: data.activationToken, deviceId }),
    })
  } catch {
    return fallback()
  }

  // Non-2xx (server error, rate limit) — treat as transient, not explicit revocation
  if (!res.ok) return fallback()

  let body: ValidateResponse
  try {
    body = (await res.json()) as ValidateResponse
  } catch {
    return { isPremium: data.isPremium ?? false }
  }

  if (body.valid) {
    await chrome.storage.local.set({ isPremium: true, lastLicenseVerification: Date.now() })
    return { isPremium: true }
  } else if (body.valid === false) {
    // Explicit server rejection — revoke locally
    await chrome.storage.local.set({ isPremium: false, activationToken: '' })
    return { isPremium: false }
  }
  // Unexpected response shape — treat as transient
  return { isPremium: data.isPremium ?? false }
}

/**
 * Throttled startup check — skips if verified recently. Used by the background
 * service worker on browser start so we don't hammer the API on every tab open.
 */
export async function verifyOnStartup(): Promise<void> {
  const data = (await chrome.storage.local.get([
    'activationToken',
    'isPremium',
    'lastLicenseVerification',
  ])) as StorageData

  if (!data.activationToken) return

  const lastVerified = data.lastLicenseVerification ?? 0
  if (Date.now() - lastVerified < VERIFY_INTERVAL_MS) return

  await verifyLicenseNow()
}
