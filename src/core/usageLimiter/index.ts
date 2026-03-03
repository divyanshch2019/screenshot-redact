const DEFAULT_DAILY_LIMIT = 3

type StorageData = {
  usageCount?: number
  lastUsageDate?: string
  isPremium?: boolean
  dailyLimit?: number
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export async function getDailyLimit(): Promise<number> {
  const data = (await chrome.storage.local.get('dailyLimit')) as StorageData
  return typeof data.dailyLimit === 'number' ? data.dailyLimit : DEFAULT_DAILY_LIMIT
}

export async function canExport(): Promise<{ allowed: boolean; remaining: number }> {
  const data = (await chrome.storage.local.get([
    'isPremium',
    'usageCount',
    'lastUsageDate',
    'dailyLimit',
  ])) as StorageData

  if (data.isPremium === true) return { allowed: true, remaining: Infinity }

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
