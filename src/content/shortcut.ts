// Content script — listens for the user-configured capture shortcut and
// sends a message to the background service worker to trigger a capture.
// Uses e.code (physical key) for matching so Alt-modified keys on macOS
// (e.g. Alt+V produces ◊ in e.key) work correctly.

const DEFAULT_SHORTCUT = 'Alt+Shift+KeyS'

interface ParsedShortcut {
  code: string
  alt: boolean
  shift: boolean
  ctrl: boolean
  meta: boolean
}

function parseShortcut(shortcut: string): ParsedShortcut {
  const parts = shortcut.split('+').map((p) => p.trim())
  const lower = parts.map((p) => p.toLowerCase())
  const code = parts[parts.length - 1] ?? ''
  return {
    code,
    alt: lower.includes('alt'),
    shift: lower.includes('shift'),
    ctrl: lower.includes('ctrl') || lower.includes('control'),
    meta: lower.includes('meta') || lower.includes('command'),
  }
}

function matchesShortcut(e: KeyboardEvent, shortcut: string): boolean {
  const parsed = parseShortcut(shortcut)
  return (
    e.code === parsed.code &&
    e.altKey === parsed.alt &&
    e.shiftKey === parsed.shift &&
    e.ctrlKey === parsed.ctrl &&
    e.metaKey === parsed.meta
  )
}

let currentShortcut = DEFAULT_SHORTCUT

chrome.storage.local.get('captureShortcut', (data) => {
  if (typeof data['captureShortcut'] === 'string') {
    currentShortcut = data['captureShortcut']
  }
})

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && typeof changes['captureShortcut']?.newValue === 'string') {
    currentShortcut = changes['captureShortcut'].newValue
  }
})

document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement
  if (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.isContentEditable
  ) return

  if (matchesShortcut(e, currentShortcut)) {
    e.preventDefault()
    chrome.runtime.sendMessage({ type: 'CAPTURE_VISIBLE_TAB' })
  }
})
