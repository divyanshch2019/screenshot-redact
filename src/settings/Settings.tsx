import { useState, useEffect } from 'react'
import { useUIState } from '../state/uiState'
import type { RedactionStyle } from '../state/uiState'
import { DEFAULT_DETECTION_ENABLED } from '../core/detection'
import type { DetectionType, DetectionEnabled } from '../core/detection'
import { activateLicense } from '../core/premiumGate'

const APP_VERSION = '0.1.0'

const ACTIVATION_ERROR_MESSAGES: Record<string, string> = {
  LICENSE_INVALID: 'Invalid license key',
  LICENSE_REVOKED: 'This license has been revoked',
  LICENSE_EXPIRED: 'This license has expired',
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
      <path
        fillRule="evenodd"
        d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
        clipRule="evenodd"
      />
    </svg>
  )
}

const THEME_OPTIONS = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const

const DETECTION_FIELDS: Array<{ key: DetectionType; label: string; premium: boolean }> = [
  { key: 'email', label: 'Emails', premium: false },
  { key: 'phone', label: 'Phone Numbers', premium: false },
  { key: 'credit_card', label: 'Credit Cards', premium: false },
  { key: 'ssn', label: 'SSN', premium: true },
  { key: 'api_key', label: 'API Keys', premium: true },
  { key: 'jwt', label: 'JWT Tokens', premium: true },
]

type CustomPattern = { name: string; pattern: string }

export function Settings() {
  const theme = useUIState((s) => s.theme)
  const setTheme = useUIState((s) => s.setTheme)
  const redactionStyle = useUIState((s) => s.redactionStyle)
  const setRedactionStyle = useUIState((s) => s.setRedactionStyle)
  const blurOpacity = useUIState((s) => s.blurOpacity)
  const setBlurOpacity = useUIState((s) => s.setBlurOpacity)
  const [detectionEnabled, setDetectionEnabled] = useState<DetectionEnabled>(DEFAULT_DETECTION_ENABLED)
  const [isPremium, setIsPremium] = useState(false)
  const [licenseLast4, setLicenseLast4] = useState<string | null>(null)
  const [customPatterns, setCustomPatterns] = useState<CustomPattern[]>([])
  const [newPatternName, setNewPatternName] = useState('')
  const [newPatternRegex, setNewPatternRegex] = useState('')
  const [patternError, setPatternError] = useState<string | null>(null)
  // License activation state
  const [licenseKeyInput, setLicenseKeyInput] = useState('')
  const [activating, setActivating] = useState(false)
  const [activationError, setActivationError] = useState<string | null>(null)
  const [activationSuccess, setActivationSuccess] = useState(false)

  // Apply theme to this page
  useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    const isDark = theme === 'dark' || (theme === 'auto' && prefersDark)
    document.documentElement.classList.toggle('dark', isDark)
  }, [theme])

  // Load persisted settings on mount
  useEffect(() => {
    chrome.storage.local
      .get(['theme', 'redactionStyle', 'blurOpacity', 'detectionEnabled', 'isPremium', 'licenseLast4', 'customDetectionPatterns'])
      .then((data) => {
        const t = data['theme'] as 'auto' | 'light' | 'dark' | undefined
        if (t === 'auto' || t === 'light' || t === 'dark') setTheme(t)
        const rs = data['redactionStyle'] as RedactionStyle | undefined
        if (rs === 'blackout' || rs === 'blur') setRedactionStyle(rs)
        const bo = data['blurOpacity']
        if (typeof bo === 'number') setBlurOpacity(bo)
        const de = data['detectionEnabled'] as Partial<DetectionEnabled> | undefined
        if (de && typeof de === 'object') {
          setDetectionEnabled({ ...DEFAULT_DETECTION_ENABLED, ...de })
        }
        if (data['isPremium'] === true) setIsPremium(true)
        if (typeof data['licenseLast4'] === 'string') setLicenseLast4(data['licenseLast4'] as string)
        const cp = data['customDetectionPatterns']
        if (Array.isArray(cp)) setCustomPatterns(cp as CustomPattern[])
      })
  }, [])

  function handleTheme(val: 'auto' | 'light' | 'dark') {
    setTheme(val)
    chrome.storage.local.set({ theme: val })
  }

  function handleStyle(val: RedactionStyle) {
    setRedactionStyle(val)
    chrome.storage.local.set({ redactionStyle: val })
  }

  function handleBlurOpacity(val: number) {
    setBlurOpacity(val)
    chrome.storage.local.set({ blurOpacity: val })
  }

  async function handleActivate() {
    const key = licenseKeyInput.trim()
    if (!key) return
    setActivating(true)
    setActivationError(null)
    const result = await activateLicense(key)
    setActivating(false)
    if (result.ok) {
      setIsPremium(true)
      setLicenseLast4(result.licenseLast4)
      setLicenseKeyInput('')
      setActivationSuccess(true)
      setTimeout(() => setActivationSuccess(false), 5000)
    } else {
      setActivationError(ACTIVATION_ERROR_MESSAGES[result.error] ?? 'Activation failed. Please try again.')
    }
  }

  function handleDetectionToggle(key: DetectionType) {
    const updated = { ...detectionEnabled, [key]: !detectionEnabled[key] }
    setDetectionEnabled(updated)
    chrome.storage.local.set({ detectionEnabled: updated })
  }

  function handleAddPattern() {
    setPatternError(null)
    const name = newPatternName.trim()
    const pattern = newPatternRegex.trim()
    if (!name || !pattern) return
    try {
      new RegExp(pattern)
    } catch {
      setPatternError('Invalid regex pattern.')
      return
    }
    const updated = [...customPatterns, { name, pattern }]
    setCustomPatterns(updated)
    chrome.storage.local.set({ customDetectionPatterns: updated })
    setNewPatternName('')
    setNewPatternRegex('')
  }

  function handleDeletePattern(index: number) {
    const updated = customPatterns.filter((_, i) => i !== index)
    setCustomPatterns(updated)
    chrome.storage.local.set({ customDetectionPatterns: updated })
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-50 dark:bg-[#0F172A]">
      <div className="mx-auto max-w-md px-4 py-10 space-y-6 flex-1 w-full">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-slate-100">Settings</h1>

        {/* Premium */}
        <section className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-slate-300 uppercase tracking-wide mb-4">
            Premium
          </h2>

          <div className="space-y-3">
            {/* Status row */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-900 dark:text-slate-100">Status</span>
              {isPremium ? (
                <span className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                  Pro
                  {licenseLast4 && (
                    <span className="font-mono font-normal text-gray-400 dark:text-slate-500 ml-1">
                      ····{licenseLast4}
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-sm font-medium text-gray-400 dark:text-slate-500">Free</span>
              )}
            </div>

            {/* Success banner */}
            {activationSuccess && (
              <div className="flex items-start gap-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60 px-3 py-2.5">
                <span className="text-base leading-none mt-px">🎉</span>
                <div>
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">PixelCloak Pro activated</p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-0.5">
                    Unlimited exports and advanced detection are now enabled.
                  </p>
                </div>
              </div>
            )}

            {/* Activation input — always visible so users can activate or re-activate */}
            <div className="pt-1 border-t border-gray-100 dark:border-slate-700 space-y-2">
              <p className="text-xs text-gray-500 dark:text-slate-400">
                {isPremium ? 'Re-activate or switch to a different license key:' : 'Enter your license key to activate Pro:'}
              </p>
              <input
                type="text"
                placeholder="RDX-XXXX-XXXX-XXXX"
                value={licenseKeyInput}
                onChange={(e) => { setLicenseKeyInput(e.target.value); setActivationError(null) }}
                className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-gray-200 dark:border-slate-600
                  bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100
                  placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none
                  focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-400"
              />
              {activationError && (
                <p className="text-xs text-red-500 dark:text-red-400">{activationError}</p>
              )}
              <button
                type="button"
                disabled={activating || !licenseKeyInput.trim()}
                onClick={handleActivate}
                className="w-full px-4 py-2 rounded-lg text-sm font-medium
                  bg-emerald-500 hover:bg-emerald-600 text-white
                  dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900
                  transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {activating ? 'Activating…' : 'Activate License'}
              </button>
            </div>
          </div>
        </section>

        {/* Upgrade card — free users only */}
        {!isPremium && (
          <section className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-slate-300 uppercase tracking-wide mb-2">
              Upgrade to Pro
            </h2>
            <p className="text-sm text-gray-500 dark:text-slate-400 mb-4">
              Remove export limits and unlock advanced redaction tools.
            </p>
            <button
              type="button"
              className="w-full px-4 py-2 rounded-lg text-sm font-medium
                bg-emerald-500 hover:bg-emerald-600 text-white
                dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900
                transition-all duration-150"
              onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/pricing' })}
            >
              Upgrade Now
            </button>
          </section>
        )}

        {/* Theme */}
        <section className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-slate-300 uppercase tracking-wide mb-4">
            Theme
          </h2>
          <div className="flex gap-2">
            {THEME_OPTIONS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150
                  ${theme === value
                    ? 'bg-emerald-500 border-emerald-500 text-white dark:bg-emerald-400 dark:border-emerald-400 dark:text-slate-900'
                    : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
                  }`}
                onClick={() => handleTheme(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Redaction Style */}
        <section className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-slate-300 uppercase tracking-wide mb-4">
            Redaction Style
          </h2>
          <div className="flex gap-2">
            {(['blackout', 'blur'] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border transition-all duration-150
                  ${redactionStyle === s
                    ? 'bg-emerald-500 border-emerald-500 text-white dark:bg-emerald-400 dark:border-emerald-400 dark:text-slate-900'
                    : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-100'
                  }`}
                onClick={() => handleStyle(s)}
              >
                {s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
          {redactionStyle === 'blur' && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-700 dark:text-slate-300">Blur Opacity</span>
                <span className="text-sm text-gray-500 dark:text-slate-400">{Math.round(blurOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={blurOpacity}
                onChange={(e) => handleBlurOpacity(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
            </div>
          )}
        </section>

        {/* Detection Types */}
        <section className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-slate-300 uppercase tracking-wide mb-4">
            Detection Types
          </h2>
          <div className="space-y-3">
            {DETECTION_FIELDS.map(({ key, label, premium }) => {
              const locked = premium && !isPremium
              return (
                <label
                  key={key}
                  className={`flex items-center gap-3 ${locked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <input
                    type="checkbox"
                    checked={detectionEnabled[key]}
                    disabled={locked}
                    onChange={() => handleDetectionToggle(key)}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span className="text-sm text-gray-900 dark:text-slate-100 flex items-center gap-2">
                    {label}
                    {premium && !isPremium && (
                      <span className="text-xs text-gray-400 dark:text-slate-500">Pro</span>
                    )}
                  </span>
                </label>
              )
            })}
          </div>
        </section>
        {/* Custom Detection Patterns */}
        <section className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-slate-300 uppercase tracking-wide">
              Custom Detection Patterns
            </h2>
            {!isPremium && (
              <span className="text-xs text-gray-400 dark:text-slate-500 font-medium">Pro only</span>
            )}
          </div>

          {isPremium ? (
            <div className="space-y-4">
              {customPatterns.length > 0 && (
                <ul className="space-y-2">
                  {customPatterns.map((cp, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 dark:bg-slate-700">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate">{cp.name}</p>
                        <p className="text-xs text-gray-500 dark:text-slate-400 font-mono truncate">{cp.pattern}</p>
                      </div>
                      <button
                        type="button"
                        className="shrink-0 text-xs text-red-400 hover:text-red-600 dark:hover:text-red-300 transition-colors"
                        onClick={() => handleDeletePattern(i)}
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Pattern name"
                  value={newPatternName}
                  onChange={(e) => setNewPatternName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border border-gray-200 dark:border-slate-600
                    bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100
                    placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none
                    focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-400"
                />
                <input
                  type="text"
                  placeholder="Regex pattern (e.g. EMP-[0-9]{6})"
                  value={newPatternRegex}
                  onChange={(e) => { setNewPatternRegex(e.target.value); setPatternError(null) }}
                  className="w-full px-3 py-2 rounded-lg text-sm border border-gray-200 dark:border-slate-600
                    bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 font-mono
                    placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none
                    focus:ring-2 focus:ring-emerald-500 dark:focus:ring-emerald-400"
                />
                {patternError && (
                  <p className="text-xs text-red-500 dark:text-red-400">{patternError}</p>
                )}
                <button
                  type="button"
                  className="w-full px-4 py-2 rounded-lg text-sm font-medium
                    bg-emerald-500 hover:bg-emerald-600 text-white
                    dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-900
                    transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!newPatternName.trim() || !newPatternRegex.trim()}
                  onClick={handleAddPattern}
                >
                  Add Pattern
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Upgrade to Pro to add custom regex detection patterns.
            </p>
          )}
        </section>

        {/* Keyboard Shortcut */}
        <section className="bg-white dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-slate-300 uppercase tracking-wide mb-4">
            Capture Shortcut
          </h2>
          <div className="flex items-center justify-between">
            <span className="text-sm font-mono text-gray-900 dark:text-slate-100">Alt + Shift + S</span>
            {isPremium ? (
              <button
                type="button"
                className="text-sm font-medium px-3 py-1.5 rounded-lg border transition-all duration-150
                  bg-white dark:bg-slate-700 border-gray-200 dark:border-slate-600
                  text-gray-700 dark:text-slate-300
                  hover:border-emerald-500 dark:hover:border-emerald-400"
                onClick={() => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })}
              >
                Change Shortcut
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="flex items-center gap-1.5 text-sm font-medium px-3 py-1.5 rounded-lg border
                  border-gray-200 dark:border-slate-600 text-gray-400 dark:text-slate-500
                  cursor-not-allowed opacity-60"
              >
                <LockIcon />
                Change Shortcut
              </button>
            )}
          </div>
          {!isPremium && (
            <p className="mt-2 text-xs text-gray-400 dark:text-slate-500">
              Pro feature — Customize shortcut
            </p>
          )}
        </section>

      </div>
      <p className="mt-auto text-center text-xs text-gray-400 dark:text-slate-600 py-4 opacity-60">
        PixelCloak v{APP_VERSION}
      </p>
    </div>
  )
}
