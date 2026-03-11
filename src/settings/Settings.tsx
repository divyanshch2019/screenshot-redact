import { useState, useEffect } from 'react'
import { useUIState } from '../state/uiState'
import type { RedactionStyle } from '../state/uiState'
import { DEFAULT_DETECTION_ENABLED } from '../core/detection'
import type { DetectionType, DetectionEnabled } from '../core/detection'
import { activateLicense } from '../core/premiumGate'

const ACTIVATION_ERROR_MESSAGES: Record<string, string> = {
  LICENSE_INVALID: 'Invalid license key',
  LICENSE_REVOKED: 'This license has been revoked',
  LICENSE_EXPIRED: 'This license has expired',
}

// Convert stored e.code format (e.g. Alt+Shift+KeyV) to human-readable display (Alt+Shift+V)
function formatShortcut(shortcut: string): string {
  return shortcut
    .split('+')
    .map((p) => p.replace(/^Key([A-Z])$/, '$1').replace(/^Digit(\d)$/, '$1'))
    .join('+')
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

const DETECTION_FIELDS: Array<{ key: DetectionType; label: string; description: string; premium: boolean }> = [
  { key: 'email', label: 'Email Addresses', description: 'user@example.com', premium: false },
  { key: 'phone', label: 'Phone Numbers', description: '+1 (555) 000-0000', premium: false },
  { key: 'credit_card', label: 'Credit Cards', description: '4111 1111 1111 1111', premium: false },
  { key: 'ssn', label: 'SSN', description: '123-45-6789', premium: true },
  { key: 'api_key', label: 'API Keys', description: 'sk-... / ghp_...', premium: true },
  { key: 'jwt', label: 'JWT Tokens', description: 'eyJhbGci...', premium: true },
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
  const [deviceId, setDeviceId] = useState<string | null>(null)
  const [captureShortcut, setCaptureShortcut] = useState<string>('Alt+Shift+KeyS')
  const [isRecordingShortcut, setIsRecordingShortcut] = useState(false)
  const [appVersion] = useState(() => chrome.runtime.getManifest().version)
  // License form — hidden by default for pro users; visible by default for free users
  const [isLicenseFormOpen, setIsLicenseFormOpen] = useState(false)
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
      .get(['theme', 'redactionStyle', 'blurOpacity', 'detectionEnabled', 'isPremium', 'licenseLast4', 'customDetectionPatterns', 'deviceId', 'captureShortcut'])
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
        const premium = data['isPremium'] === true
        setIsPremium(premium)
        setIsLicenseFormOpen(false)
        if (typeof data['licenseLast4'] === 'string') setLicenseLast4(data['licenseLast4'] as string)
        const cp = data['customDetectionPatterns']
        if (Array.isArray(cp)) setCustomPatterns(cp as CustomPattern[])
        if (typeof data['deviceId'] === 'string') setDeviceId(data['deviceId'] as string)
        if (typeof data['captureShortcut'] === 'string') setCaptureShortcut(data['captureShortcut'] as string)
      })
  }, [])

  // Sync state changes made in the editor (different browser context)
  useEffect(() => {
    function handleStorageChange(changes: Record<string, chrome.storage.StorageChange>, area: string) {
      if (area !== 'local') return
      if (changes['detectionEnabled']?.newValue) {
        setDetectionEnabled(changes['detectionEnabled'].newValue as DetectionEnabled)
      }
      if (changes['isPremium']?.newValue !== undefined) {
        setIsPremium(changes['isPremium'].newValue as boolean)
      }
    }
    chrome.storage.onChanged.addListener(handleStorageChange)
    return () => chrome.storage.onChanged.removeListener(handleStorageChange)
  }, [])

  // Key recorder — capture the next key combo when recording mode is active
  useEffect(() => {
    if (!isRecordingShortcut) return

    function onKeyDown(e: KeyboardEvent) {
      e.preventDefault()
      e.stopPropagation()

      // Escape cancels without saving
      if (e.key === 'Escape') {
        setIsRecordingShortcut(false)
        return
      }

      // Ignore bare modifier presses
      if (['Alt', 'Shift', 'Control', 'Meta'].includes(e.key)) return

      const parts: string[] = []
      if (e.ctrlKey) parts.push('Ctrl')
      if (e.altKey) parts.push('Alt')
      if (e.shiftKey) parts.push('Shift')
      if (e.metaKey) parts.push('Meta')

      // Require at least one modifier to avoid single-key conflicts
      if (parts.length === 0) return

      // Use e.code (physical key) so Alt-modified characters on macOS
      // (e.g. Alt+V → ◊ in e.key) don't corrupt the stored shortcut
      parts.push(e.code)
      const shortcut = parts.join('+')

      setCaptureShortcut(shortcut)
      chrome.storage.local.set({ captureShortcut: shortcut })
      setIsRecordingShortcut(false)
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [isRecordingShortcut])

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
      setIsLicenseFormOpen(false)
      setActivationSuccess(true)
      setTimeout(() => setActivationSuccess(false), 5000)
      // Enable all premium detection types immediately
      const premiumTypes: (keyof DetectionEnabled)[] = ['ssn', 'api_key', 'jwt']
      setDetectionEnabled((prev) => {
        const updated = { ...prev, ...Object.fromEntries(premiumTypes.map((k) => [k, true])) } as DetectionEnabled
        chrome.storage.local.set({ detectionEnabled: updated })
        return updated
      })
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
    <div className="min-h-screen bg-gray-50 dark:bg-[#0F172A] text-gray-900 dark:text-slate-100">
      <div className="mx-auto max-w-[640px] px-6 py-8">

        {/* ── Header ──────────────────────────────────────────── */}
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-xl font-bold tracking-tight">Settings</h1>
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold
            ${isPremium
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : 'bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 border border-gray-200 dark:border-slate-700'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isPremium ? 'bg-emerald-500' : 'bg-gray-400 dark:bg-slate-500'}`} />
            {isPremium ? 'Pro' : 'Free'}
          </div>
        </header>

        {/* ── Success banner ──────────────────────────────────── */}
        {activationSuccess && (
          <div className="mb-4 flex items-start gap-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-3">
            <span className="text-base leading-none mt-0.5">🎉</span>
            <div>
              <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">PixelCloak Pro activated</p>
              <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-0.5">Unlimited exports and advanced detection enabled.</p>
            </div>
          </div>
        )}


        <div className="space-y-4">

          {/* ── Row 1: Theme + Redaction Type side by side ─────── */}
          <div className="grid grid-cols-2 gap-4">
            <section className="bg-white dark:bg-slate-800/60 rounded-2xl border border-gray-200 dark:border-slate-700 px-4 py-3">
              <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2">Theme</p>
              <div className="flex flex-col gap-1">
                {THEME_OPTIONS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium text-left transition-colors
                      ${theme === value
                        ? 'bg-emerald-500 text-white'
                        : 'text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-slate-100'
                      }`}
                    onClick={() => handleTheme(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-white dark:bg-slate-800/60 rounded-2xl border border-gray-200 dark:border-slate-700 px-4 py-3">
              <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2">Redaction Type</p>
              <div className="flex flex-col gap-1">
                {(['blackout', 'blur'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium text-left transition-colors
                      ${redactionStyle === s
                        ? 'bg-emerald-500 text-white'
                        : 'text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-700 hover:text-gray-900 dark:hover:text-slate-100'
                      }`}
                    onClick={() => handleStyle(s)}
                  >
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </button>
                ))}
              </div>
              {redactionStyle === 'blur' && (
                <div className="mt-2 pt-2 border-t border-gray-100 dark:border-slate-700">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-500 dark:text-slate-400">Opacity</span>
                    <span className="text-xs font-medium">{Math.round(blurOpacity * 100)}%</span>
                  </div>
                  <input
                    type="range" min="0" max="1" step="0.05"
                    value={blurOpacity}
                    onChange={(e) => handleBlurOpacity(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </div>
              )}
            </section>
          </div>

          {/* ── Row 2: Detection Types + Custom Patterns (stacked) ── */}
          <div className="flex flex-col gap-4">
            <section className="bg-white dark:bg-slate-800/60 rounded-2xl border border-gray-200 dark:border-slate-700 px-4 py-3">
              <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2">Detection Types</p>
              <div className="grid grid-cols-3 gap-x-2">
                {DETECTION_FIELDS.map(({ key, label, description, premium }) => {
                  const locked = premium && !isPremium
                  return (
                    <label
                      key={key}
                      title={description}
                      className={`flex items-center gap-2 py-2 transition-colors
                        ${locked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <input
                        type="checkbox"
                        checked={detectionEnabled[key]}
                        disabled={locked}
                        onChange={() => handleDetectionToggle(key)}
                        className="w-4 h-4 accent-emerald-500 shrink-0"
                      />
                      <span className="text-sm font-medium text-gray-900 dark:text-slate-100 flex items-center gap-1 whitespace-nowrap">
                        {label}
                        {premium && !isPremium && <LockIcon />}
                      </span>
                    </label>
                  )
                })}
              </div>
            </section>

            <section className="bg-white dark:bg-slate-800/60 rounded-2xl border border-gray-200 dark:border-slate-700 px-4 py-3">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider">Custom Patterns</p>
                {!isPremium && <span className="inline-flex items-center gap-1 text-xs text-gray-400 dark:text-slate-500"><LockIcon />Pro</span>}
              </div>

              {isPremium ? (
                <div className="space-y-2">
                  {customPatterns.length > 0 && (
                    <ul className="space-y-1">
                      {customPatterns.map((cp, i) => (
                        <li key={i} className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-gray-50 dark:bg-slate-700/60">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-slate-100 truncate">{cp.name}</p>
                            <p className="text-xs text-gray-400 dark:text-slate-500 font-mono truncate">{cp.pattern}</p>
                          </div>
                          <button type="button" className="shrink-0 text-sm text-red-400 hover:text-red-600 transition-colors" onClick={() => handleDeletePattern(i)}>×</button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <input
                    type="text"
                    placeholder="Pattern name"
                    value={newPatternName}
                    onChange={(e) => setNewPatternName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border border-gray-200 dark:border-slate-600
                      bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100
                      placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <input
                    type="text"
                    placeholder="Regex (e.g. EMP-[0-9]{6})"
                    value={newPatternRegex}
                    onChange={(e) => { setNewPatternRegex(e.target.value); setPatternError(null) }}
                    className="w-full px-3 py-2 rounded-lg text-sm border border-gray-200 dark:border-slate-600
                      bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 font-mono
                      placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  {patternError && <p className="text-sm text-red-500">{patternError}</p>}
                  <button
                    type="button"
                    className="w-full px-3 py-2 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white transition-colors disabled:opacity-50"
                    disabled={!newPatternName.trim() || !newPatternRegex.trim()}
                    onClick={handleAddPattern}
                  >
                    Add Pattern
                  </button>
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-slate-400">Activate a Pro license to add custom regex detection patterns.</p>
              )}
            </section>
          </div>

          {/* ── Row 3: License + About (stacked) ───────────────── */}
          <section className="bg-white dark:bg-slate-800/60 rounded-2xl border border-gray-200 dark:border-slate-700 divide-y divide-gray-100 dark:divide-slate-700">

            {/* License */}
            <div className="px-4 py-3">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider">License</p>
                {isPremium && !isLicenseFormOpen && (
                  <button
                    type="button"
                    onClick={() => setIsLicenseFormOpen(true)}
                    className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 underline underline-offset-2 transition-colors"
                  >
                    Update key
                  </button>
                )}
              </div>

              {isPremium ? (
                <>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-gray-900 dark:text-slate-100">
                      Pro {licenseLast4 && <span className="font-mono font-normal text-gray-400 dark:text-slate-500">····{licenseLast4}</span>}
                    </p>
                    {activationSuccess && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <svg viewBox="0 0 12 12" fill="currentColor" className="w-3 h-3"><path fillRule="evenodd" d="M10.28 2.28a.75.75 0 010 1.06l-5.5 5.5a.75.75 0 01-1.06 0l-2.5-2.5a.75.75 0 011.06-1.06L4.25 7.19l4.97-4.97a.75.75 0 011.06.06z" clipRule="evenodd"/></svg>
                        Activated
                      </span>
                    )}
                  </div>
                  {isLicenseFormOpen && (
                    <div className="mt-3 space-y-2">
                      <input
                        type="text"
                        placeholder="RDX-XXXX-XXXX-XXXX"
                        value={licenseKeyInput}
                        onChange={(e) => { setLicenseKeyInput(e.target.value); setActivationError(null) }}
                        autoFocus
                        className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-gray-200 dark:border-slate-600
                          bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100
                          placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      {activationError && <p className="text-sm text-red-500">{activationError}</p>}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={activating || !licenseKeyInput.trim()}
                          onClick={handleActivate}
                          className="flex-1 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white transition-colors disabled:opacity-50"
                        >
                          {activating ? 'Activating…' : 'Update'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsLicenseFormOpen(false); setLicenseKeyInput(''); setActivationError(null) }}
                          className="px-4 py-2 rounded-lg text-sm font-medium border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-slate-400 hover:text-gray-900 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-3">
                  {/* Upgrade CTA — primary */}
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-slate-100 mb-0.5">Upgrade to Pro</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400 mb-3">Unlimited exports · SSN & API key detection · Custom patterns</p>
                    <button
                      type="button"
                      onClick={() => chrome.tabs.create({ url: 'https://pixelcloak.app/pricing' })}
                      className="w-full px-4 py-2.5 rounded-lg text-sm font-semibold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors"
                    >
                      Get Pro →
                    </button>
                  </div>

                  {/* Activation form — secondary, hidden until user clicks */}
                  <div className="pt-2 border-t border-gray-100 dark:border-slate-700">
                    {!isLicenseFormOpen ? (
                      <button
                        type="button"
                        onClick={() => setIsLicenseFormOpen(true)}
                        className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 transition-colors"
                      >
                        Already purchased? Enter license key →
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-xs text-gray-400 dark:text-slate-500">Enter your license key:</p>
                        <input
                          type="text"
                          placeholder="RDX-XXXX-XXXX-XXXX"
                          value={licenseKeyInput}
                          autoFocus
                          onChange={(e) => { setLicenseKeyInput(e.target.value); setActivationError(null) }}
                          className="w-full px-3 py-2 rounded-lg text-sm font-mono border border-gray-200 dark:border-slate-600
                            bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100
                            placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        {activationError && <p className="text-sm text-red-500">{activationError}</p>}
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={activating || !licenseKeyInput.trim()}
                            onClick={handleActivate}
                            className="flex-1 px-4 py-2 rounded-lg text-sm font-medium border border-emerald-500 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors disabled:opacity-50"
                          >
                            {activating ? 'Activating…' : 'Activate License'}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setIsLicenseFormOpen(false); setLicenseKeyInput(''); setActivationError(null) }}
                            className="px-3 py-2 rounded-lg text-sm text-gray-500 dark:text-slate-400 hover:text-gray-900 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* About */}
            <div className="px-4 py-3">
              <p className="text-xs font-semibold text-gray-400 dark:text-slate-500 uppercase tracking-wider mb-2">About</p>
              <dl className="space-y-2">
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-gray-500 dark:text-slate-400">Version</dt>
                  <dd className="text-sm font-mono font-medium text-gray-900 dark:text-slate-100">v{appVersion}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-gray-500 dark:text-slate-400 shrink-0">Device ID</dt>
                  <dd className="text-xs font-mono text-gray-400 dark:text-slate-500 ml-4 truncate text-right">{deviceId ?? '—'}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-sm text-gray-500 dark:text-slate-400">Shortcut</dt>
                  <dd className="flex items-center gap-2">
                    {isRecordingShortcut ? (
                      <>
                        <kbd className="px-2 py-0.5 rounded text-sm font-mono bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 animate-pulse">
                          Press keys…
                        </kbd>
                        <button
                          type="button"
                          onClick={() => setIsRecordingShortcut(false)}
                          className="text-sm text-zinc-500 dark:text-zinc-400 hover:underline transition-colors"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <kbd className="px-2 py-0.5 rounded text-sm font-mono bg-gray-100 dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-slate-300">
                          {formatShortcut(captureShortcut)}
                        </kbd>
                        <button
                          type="button"
                          onClick={() => setIsRecordingShortcut(true)}
                          className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline transition-colors"
                        >
                          Change
                        </button>
                      </>
                    )}
                  </dd>
                </div>
              </dl>
            </div>

          </section>

        </div>
      </div>
    </div>
  )
}
