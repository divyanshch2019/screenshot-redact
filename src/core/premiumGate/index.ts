// Premium Gate — license activation and validation
// API URL: set VITE_API_BASE_URL=https://<project>.supabase.co in .env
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
  const id = crypto.randomUUID()
  await chrome.storage.local.set({ deviceId: id })
  return id
}

export async function activateLicense(
  licenseKey: string,
): Promise<{ ok: true; licenseLast4: string } | { ok: false; error: string }> {
  const deviceId = await ensureDeviceId()
  const deviceName = `Chrome (${navigator.platform || 'Desktop'})`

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

export async function verifyOnStartup(): Promise<void> {
  const data = (await chrome.storage.local.get([
    'activationToken',
    'deviceId',
    'isPremium',
    'lastLicenseVerification',
  ])) as StorageData

  if (!data.activationToken) return

  const lastVerified = data.lastLicenseVerification ?? 0
  if (Date.now() - lastVerified < VERIFY_INTERVAL_MS) return

  const deviceId = await ensureDeviceId()

  let res: Response
  try {
    res = await fetch(`${API_URL}/functions/v1/license-validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activationToken: data.activationToken, deviceId }),
    })
  } catch {
    // Network failure — honour grace period, keep existing premium state
    if (Date.now() - lastVerified < GRACE_PERIOD_MS) return
    await chrome.storage.local.set({ isPremium: false })
    return
  }

  let body: ValidateResponse
  try {
    body = (await res.json()) as ValidateResponse
  } catch {
    return
  }

  if (body.valid) {
    await chrome.storage.local.set({
      isPremium: true,
      lastLicenseVerification: Date.now(),
    })
  } else {
    // Explicit server rejection — clear token so activation screen shows next open
    await chrome.storage.local.set({ isPremium: false, activationToken: '' })
  }
}
