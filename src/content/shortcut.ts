// Content script — listens for the user-configured capture shortcut and
// sends a message to the background service worker to trigger a capture.
// This allows the shortcut to be changed in-app (Settings) rather than
// requiring chrome://extensions/shortcuts.

const DEFAULT_SHORTCUT = 'Alt+Shift+S'

interface ParsedShortcut {
  key: string
  alt: boolean
  shift: boolean
  ctrl: boolean
  meta: boolean
}

function parseShortcut(shortcut: string): ParsedShortcut {
  const parts = shortcut.split('+').map((p) => p.trim().toLowerCase())
  const key = parts[parts.length - 1] ?? ''
  return {
    key,
    alt: parts.includes('alt'),
    shift: parts.includes('shift'),
    ctrl: parts.includes('ctrl') || parts.includes('control'),
    meta: parts.includes('meta') || parts.includes('command'),
  }
}

function matchesShortcut(e: KeyboardEvent, shortcut: string): boolean {
  const parsed = parseShortcut(shortcut)
  return (
    e.key.toLowerCase() === parsed.key &&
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
