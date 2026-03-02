import { useState, useEffect } from 'react'

type UsageInfo =
  | { kind: 'dev' }
  | { kind: 'premium' }
  | { kind: 'free'; count: number; limit: number }

type DebugMode = 'auto' | 'dev' | 'free' | 'premium'

const isDevEnv = !chrome.runtime.getManifest().update_url

// Inline SVGs — no icon library dependency

function ShieldIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
      <path
        fillRule="evenodd"
        d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function GearIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path
        fillRule="evenodd"
        d="M11.49 3.17c-.38-1.56-2.6-1.56-2.98 0a1.532 1.532 0 01-2.286.948c-1.372-.836-2.942.734-2.106 2.106.54.886.061 2.042-.947 2.287-1.561.379-1.561 2.6 0 2.978a1.532 1.532 0 01.947 2.287c-.836 1.372.734 2.942 2.106 2.106a1.532 1.532 0 012.287.947c.379 1.561 2.6 1.561 2.978 0a1.533 1.533 0 012.287-.947c1.372.836 2.942-.734 2.106-2.106a1.533 1.533 0 01.947-2.287c1.561-.379 1.561-2.6 0-2.978a1.532 1.532 0 01-.947-2.287c.836-1.372-.734-2.942-2.106-2.106a1.532 1.532 0 01-2.287-.947zM10 13a3 3 0 100-6 3 3 0 000 6z"
        clipRule="evenodd"
      />
    </svg>
  )
}

function CrownIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
      <path d="M2 6l3.293 4.39L10 2l4.707 8.39L18 6l-1.5 9h-13L2 6z" />
    </svg>
  )
}

function resolveUsage(dm: DebugMode, data: Record<string, unknown>): UsageInfo {
  const effective = dm !== 'auto' ? dm : isDevEnv ? 'dev' : data['isPremium'] === true ? 'premium' : 'free'
  if (effective === 'dev') return { kind: 'dev' }
  if (effective === 'premium') return { kind: 'premium' }
  const today = new Date().toISOString().slice(0, 10)
  const count =
    data['lastUsageDate'] === today
      ? typeof data['usageCount'] === 'number'
        ? data['usageCount']
        : 0
      : 0
  const limit = typeof data['dailyLimit'] === 'number' ? data['dailyLimit'] : 3
  return { kind: 'free', count, limit }
}

const STORAGE_KEYS = ['usageCount', 'lastUsageDate', 'isPremium', 'dailyLimit', '__debugForceMode']

export function Popup() {
  const [usage, setUsage] = useState<UsageInfo | null>(null)
  const [debugMode, setDebugMode] = useState<DebugMode>('auto')

  useEffect(() => {
    chrome.storage.local.get(STORAGE_KEYS).then((data) => {
      const raw = data['__debugForceMode'] as unknown
      const dm: DebugMode =
        raw === 'dev' || raw === 'free' || raw === 'premium' ? raw : 'auto'
      setDebugMode(dm)
      setUsage(resolveUsage(dm, data))
    })
  }, [])

  function handleDebugChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const val = e.target.value as DebugMode
    setDebugMode(val)
    const store =
      val === 'auto'
        ? chrome.storage.local.remove('__debugForceMode')
        : chrome.storage.local.set({ __debugForceMode: val })
    store.then(() => {
      chrome.storage.local.get(STORAGE_KEYS).then((data) => {
        setUsage(resolveUsage(val, data))
      })
    })
  }

  return (
    <div className="w-[360px] font-sans bg-white dark:bg-slate-800">
      <header className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700">
        <div className="w-6 h-6 rounded-lg bg-emerald-500 dark:bg-emerald-400 flex items-center justify-center text-white dark:text-slate-900">
          <ShieldIcon />
        </div>
        <h1 className="text-base font-semibold text-gray-900 dark:text-slate-100">
          Redactly
        </h1>
      </header>

      <main className="px-4 py-5 bg-white dark:bg-slate-800 flex flex-col gap-4">
        <button
          type="button"
          className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-medium text-sm
            bg-emerald-500 hover:bg-emerald-600 text-white
            dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900
            transition-all duration-150 hover:scale-[1.02] active:scale-[0.98]"
          onClick={() => {
            chrome.runtime.sendMessage({ type: 'CAPTURE_VISIBLE_TAB' })
          }}
        >
          <CameraIcon />
          Capture Visible Tab
        </button>

        <p className="text-center text-sm font-medium text-gray-900 dark:text-slate-100">
          {usage === null
            ? '\u00a0'
            : usage.kind === 'dev'
              ? 'Dev Mode'
              : usage.kind === 'premium'
                ? 'Unlimited (Pro)'
                : `Free today: ${usage.count} / ${usage.limit}`}
        </p>

        <p className="text-center text-xs text-gray-500 dark:text-slate-400">
          Local processing. No uploads.
        </p>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            className="flex items-center gap-1.5 text-sm font-medium
              text-gray-600 hover:text-gray-900
              dark:text-slate-400 dark:hover:text-slate-100
              transition-all duration-150 hover:-translate-y-px"
            onClick={() => {
              // TODO: open settings page
            }}
          >
            <GearIcon />
            Settings
          </button>

          <button
            type="button"
            className="flex items-center gap-1.5 text-sm font-medium
              text-emerald-500 hover:text-emerald-600
              dark:text-emerald-400 dark:hover:text-emerald-300
              transition-all duration-150 hover:-translate-y-px"
            onClick={() => {
              // TODO: open premium upgrade flow — Slice 8
            }}
          >
            <CrownIcon />
            Upgrade
          </button>
        </div>

        {isDevEnv && (
          <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-slate-700">
            <span className="text-xs text-gray-400 dark:text-slate-500">Debug</span>
            <select
              value={debugMode}
              onChange={handleDebugChange}
              className="text-xs text-gray-600 dark:text-slate-400 bg-transparent border border-gray-200 dark:border-slate-700 rounded px-1.5 py-0.5 cursor-pointer"
            >
              <option value="auto">Auto</option>
              <option value="free">Force Free</option>
              <option value="premium">Force Premium</option>
              <option value="dev">Force Dev</option>
            </select>
          </div>
        )}
      </main>
    </div>
  )
}
