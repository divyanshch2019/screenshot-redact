// Premium Gate — license activation and verification
// API URL: set VITE_API_URL=https://<project>.supabase.co in .env
const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? ''
const EXTENSION_VERSION = '0.1.0'
const GRACE_PERIOD_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
const VERIFY_INTERVAL_MS = 24 * 60 * 60 * 1000 // 24 hours

type VerifyResponse = {
  valid: boolean
  plan?: string
  activationToken?: string
  licenseLast4?: string
  features?: {
    unlimitedDownloads?: boolean
    customRegex?: boolean
    advancedDetection?: boolean
    customShortcut?: boolean
  }
  error?: string
}

type StorageData = {
  deviceId?: string
  isPremium?: boolean
  activationToken?: string
  licenseLast4?: string
  lastLicenseVerification?: number
}

const ERROR_MESSAGES: Record<string, string> = {
  LICENSE_INVALID: 'Invalid license key.',
  LICENSE_EXPIRED: 'License has expired.',
  LICENSE_REVOKED: 'License has been revoked.',
  RATE_LIMIT_EXCEEDED: 'Too many attempts. Try again later.',
}

export async function ensureDeviceId(): Promise<string> {
  const data = (await chrome.storage.local.get('deviceId')) as StorageData
  if (data.deviceId) return data.deviceId
  const id = crypto.randomUUID()
  await chrome.storage.local.set({ deviceId: id })
  return id
}

export async function activateLicense(
  licenseKey: string,
): Promise<{ ok: true; licenseLast4: string } | { ok: false; error: string }> {
  const deviceId = await ensureDeviceId()

  let res: Response
  try {
    res = await fetch(`${API_URL}/functions/v1/license-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey, deviceId, extensionVersion: EXTENSION_VERSION }),
    })
  } catch {
    return { ok: false, error: 'Network error. Check your connection.' }
  }

  let body: VerifyResponse
  try {
    body = (await res.json()) as VerifyResponse
  } catch {
    return { ok: false, error: 'Unexpected server response.' }
  }

  if (!body.valid) {
    const code = body.error ?? 'UNKNOWN'
    return { ok: false, error: ERROR_MESSAGES[code] ?? 'Activation failed. Please try again.' }
  }

  const last4 = body.licenseLast4 ?? licenseKey.slice(-4)
  await chrome.storage.local.set({
    isPremium: true,
    activationToken: body.activationToken ?? '',
    licenseLast4: last4,
    lastLicenseVerification: Date.now(),
  })

  return { ok: true, licenseLast4: last4 }
}

export async function verifyOnStartup(): Promise<void> {
  const data = (await chrome.storage.local.get([
    'activationToken',
    'isPremium',
    'lastLicenseVerification',
  ])) as StorageData

  // Nothing to verify if no activation token
  if (!data.activationToken) return

  // Skip if verified recently (within 24h)
  const lastVerified = data.lastLicenseVerification ?? 0
  if (Date.now() - lastVerified < VERIFY_INTERVAL_MS) return

  const deviceId = await ensureDeviceId()

  let res: Response
  try {
    res = await fetch(`${API_URL}/functions/v1/license-verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activationToken: data.activationToken, deviceId }),
    })
  } catch {
    // Network failure — honour grace period
    if (Date.now() - lastVerified < GRACE_PERIOD_MS) return
    await chrome.storage.local.set({ isPremium: false })
    return
  }

  let body: VerifyResponse
  try {
    body = (await res.json()) as VerifyResponse
  } catch {
    return
  }

  if (body.valid) {
    const update: Partial<StorageData> = {
      isPremium: true,
      lastLicenseVerification: Date.now(),
    }
    if (body.activationToken) update.activationToken = body.activationToken
    await chrome.storage.local.set(update)
  } else {
    await chrome.storage.local.set({ isPremium: false, activationToken: '' })
  }
}
