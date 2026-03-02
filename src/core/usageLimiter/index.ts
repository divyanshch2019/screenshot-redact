const DEFAULT_DAILY_LIMIT = 3

type StorageData = {
  usageCount?: number
  lastUsageDate?: string
  isPremium?: boolean
  dailyLimit?: number
  __debugForceMode?: 'dev' | 'free' | 'premium'
}

export type EffectiveMode = 'dev' | 'free' | 'premium'

function isDevMode(): boolean {
  return !chrome.runtime.getManifest().update_url
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export async function getDailyLimit(): Promise<number> {
  const data = (await chrome.storage.local.get('dailyLimit')) as StorageData
  return typeof data.dailyLimit === 'number' ? data.dailyLimit : DEFAULT_DAILY_LIMIT
}

export async function getEffectiveMode(): Promise<EffectiveMode> {
  const data = (await chrome.storage.local.get(['__debugForceMode', 'isPremium'])) as StorageData
  if (data.__debugForceMode) return data.__debugForceMode
  if (isDevMode()) return 'dev'
  if (data.isPremium === true) return 'premium'
  return 'free'
}

export async function canExport(): Promise<{ allowed: boolean; remaining: number }> {
  const mode = await getEffectiveMode()
  if (mode !== 'free') return { allowed: true, remaining: Infinity }

  const data = (await chrome.storage.local.get(['usageCount', 'lastUsageDate', 'dailyLimit'])) as StorageData
  const limit = typeof data.dailyLimit === 'number' ? data.dailyLimit : DEFAULT_DAILY_LIMIT
  const count = data.lastUsageDate === today() ? (data.usageCount ?? 0) : 0
  const remaining = Math.max(0, limit - count)

  return { allowed: remaining > 0, remaining }
}

export async function recordExport(): Promise<void> {
  const data = (await chrome.storage.local.get(['usageCount', 'lastUsageDate'])) as StorageData
  const t = today()
  const count = data.lastUsageDate === t ? (data.usageCount ?? 0) : 0
  await chrome.storage.local.set({ usageCount: count + 1, lastUsageDate: t })
}
