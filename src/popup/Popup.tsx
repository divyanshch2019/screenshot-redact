import { useState, useEffect } from 'react'
import { ShortcutKeys } from '../shared/ShortcutKeys'

type UsageInfo =
  | { kind: 'premium' }
  | { kind: 'free'; count: number; limit: number }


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

// ─── Main Popup ───────────────────────────────────────────────────────────────

export function Popup() {
  const [usage, setUsage] = useState<UsageInfo | null>(null)
  const [shortcut, setShortcut] = useState<string | null>(null)
  const [fileAccessAllowed, setFileAccessAllowed] = useState<boolean | null>(null)

  useEffect(() => {
    function loadUsage() {
      chrome.storage.local
        .get(['isPremium', 'usageCount', 'lastUsageDate', 'dailyLimit'])
        .then((data) => {
          if (data['isPremium'] === true) {
            setUsage({ kind: 'premium' })
          } else {
            const today = new Date().toISOString().slice(0, 10)
            const count =
              data['lastUsageDate'] === today
                ? typeof data['usageCount'] === 'number'
                  ? data['usageCount']
                  : 0
                : 0
            const limit = typeof data['dailyLimit'] === 'number' ? data['dailyLimit'] : 5
            setUsage({ kind: 'free', count, limit })
          }
        })
    }

    loadUsage()

    function handleStorageChange(changes: Record<string, chrome.storage.StorageChange>, area: string) {
      if (area !== 'local') return
      if ('isPremium' in changes || 'usageCount' in changes || 'lastUsageDate' in changes) {
        loadUsage()
      }
    }

    chrome.storage.onChanged.addListener(handleStorageChange)
    chrome.commands.getAll().then((commands) => {
      const cmd = commands.find((c) => c.name === 'pixelcloak-shortcut')
      setShortcut(cmd?.shortcut ?? null)
    })
    if (__BROWSER__ !== 'firefox') {
      chrome.extension.isAllowedFileSchemeAccess((allowed) => setFileAccessAllowed(allowed))
    }

    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [])

  return (
    <div className="w-[360px] font-sans bg-white dark:bg-slate-800">
      <header className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700">
        <img src="../../icons/icon-48.png" className="w-6 h-6" alt="PixelCloak" />
        <h1 className="text-base font-semibold text-gray-900 dark:text-slate-100">
          PixelCloak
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
            window.close()
          }}
        >
          <CameraIcon />
          Capture Visible Tab
        </button>

        <p className="text-center text-sm font-medium text-gray-900 dark:text-slate-100">
          {usage === null
            ? '\u00a0'
            : usage.kind === 'premium'
              ? 'Plan: Pro (Unlimited captures)'
              : usage.count >= usage.limit
              ? 'Plan: Free (Daily limit reached)'
              : `Plan: Free (${usage.limit - usage.count}/${usage.limit} left today)`}
        </p>

        {usage?.kind === 'free' && (
          <p className="text-center text-xs text-gray-600 dark:text-slate-400">
            <button
              type="button"
              className="text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 font-medium transition-colors"
              onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/pricing' })}
            >
              Upgrade to Pro
            </button>
            {' · '}
            <button
              type="button"
              className="hover:text-gray-900 dark:hover:text-slate-300 transition-colors"
              onClick={() => chrome.runtime.openOptionsPage()}
            >
              Activate license
            </button>
          </p>
        )}

        <p className="text-center text-xs text-gray-500 dark:text-slate-400">
          Local processing. No uploads.
        </p>

        {shortcut ? (
          <p className="flex items-center justify-center gap-1.5 text-xs text-gray-600 dark:text-slate-400">
            Capture:
            <ShortcutKeys shortcut={shortcut} />
          </p>
        ) : (
          <p className="text-center text-xs text-gray-500 dark:text-slate-500">
            No shortcut set —{' '}
            {__BROWSER__ === 'firefox' ? (
              <button
                type="button"
                className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-slate-200 transition-colors"
                onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/faq#change-shortcut-firefox' })}
              >
                see how to configure
              </button>
            ) : (
              <button
                type="button"
                className="underline underline-offset-2 hover:text-gray-900 dark:hover:text-slate-200 transition-colors"
                onClick={() => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })}
              >
                configure one
              </button>
            )}
          </p>
        )}

        {__BROWSER__ !== 'firefox' && fileAccessAllowed === false && (
          <p className="text-center text-xs text-amber-600 dark:text-amber-400">
            ⚠ Local files blocked —{' '}
            <button
              type="button"
              className="underline underline-offset-2 hover:text-amber-800 dark:hover:text-amber-200 transition-colors"
              onClick={() => chrome.tabs.create({ url: 'chrome://extensions' })}
            >
              enable
            </button>
            {' '}or{' '}
            <button
              type="button"
              className="underline underline-offset-2 hover:text-amber-800 dark:hover:text-amber-200 transition-colors"
              onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/faq#local-file-access' })}
            >
              learn how
            </button>
          </p>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            className="flex items-center gap-1.5 text-sm font-medium
              text-gray-600 hover:text-gray-900
              dark:text-slate-400 dark:hover:text-slate-100
              transition-all duration-150 hover:-translate-y-px"
            onClick={() => chrome.runtime.openOptionsPage()}
          >
            <GearIcon />
            Settings
          </button>
          <a
            href="mailto:support@pixelcloak.app"
            className="text-xs text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300 transition-colors"
          >
            Feedback
          </a>
        </div>
      </main>
    </div>
  )
}
