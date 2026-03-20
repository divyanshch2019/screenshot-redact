import './lib/browser-compat'
import { ensureDeviceId, verifyOnStartup } from './core/premiumGate'

const DEBUG = false

chrome.runtime.onInstalled.addListener(() => {
  void ensureDeviceId()
  void verifyOnStartup()
})

chrome.runtime.onStartup.addListener(() => {
  void verifyOnStartup()
})

function extractDOMBlocks(): { text: string; rect: { x: number; y: number; width: number; height: number } }[] {
  const results: { text: string; rect: { x: number; y: number; width: number; height: number } }[] = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)

  let node: Node | null
  while ((node = walker.nextNode())) {
    const text = (node.textContent ?? '').trim()
    if (!text) continue

    const parent = node.parentElement
    if (!parent) continue
    const style = getComputedStyle(parent)
    if (style.visibility === 'hidden' || style.display === 'none' || style.opacity === '0') continue

    const range = document.createRange()
    range.selectNodeContents(node)
    const rect = range.getBoundingClientRect()

    if (rect.width === 0 || rect.height === 0) continue
    if (rect.bottom < 0 || rect.right < 0) continue
    if (rect.top > window.innerHeight || rect.left > window.innerWidth) continue

    results.push({
      text,
      rect: {
        x: rect.x + window.scrollX,
        y: rect.y + window.scrollY,
        width: rect.width,
        height: rect.height,
      },
    })
  }
  return results
}

type EditorPayload = { image: string; domBlocks: unknown[]; createdAt: number }
const pendingData = new Map<string, EditorPayload>()

// Evict entries that were never claimed by an editor tab (TTL: 60 seconds).
setInterval(() => {
  const now = Date.now()
  for (const [token, value] of pendingData.entries()) {
    if (now - value.createdAt > 60000) {
      pendingData.delete(token)
    }
  }
}, 60000)

function generateToken(): string {
  const arr = new Uint8Array(16)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'redactly-editor') return

  port.onMessage.addListener((msg: { type: string; token: string }) => {
    if (msg.type !== 'EDITOR_HELLO') return

    const data = pendingData.get(msg.token)
    if (data) {
      if (DEBUG) console.log('[PixelCloak] Sending data for token:', msg.token)
      port.postMessage({ type: 'EDITOR_DATA', payload: data })
      pendingData.delete(msg.token)
    } else {
      console.error('[PixelCloak] No data found for token:', msg.token)
      port.postMessage({ type: 'EDITOR_ERROR', message: 'No data for token' })
    }
  })
})

function captureCurrentTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0]
    if (tab?.id === undefined || tab.windowId === undefined) return

    chrome.scripting.executeScript(
      {
        target: { tabId: tab.id },
        func: extractDOMBlocks,
      },
      (injectionResults) => {
        if (chrome.runtime.lastError || !injectionResults?.[0]) return
        const domBlocks = injectionResults[0].result ?? []

        chrome.tabs.captureVisibleTab(tab.windowId!, { format: 'png' }, (dataUrl) => {
          if (chrome.runtime.lastError || !dataUrl) return

          const token = generateToken()
          pendingData.set(token, { image: dataUrl, domBlocks, createdAt: Date.now() })

          const editorUrl =
            chrome.runtime.getURL(`src/editor/index.html?token=${token}`)
          if (DEBUG) console.log('[PixelCloak] Opening editor:', editorUrl)
          chrome.tabs.create({ url: editorUrl })
        })
      },
    )
  })
}

chrome.runtime.onMessage.addListener((message, _sender) => {
  if (message.type === 'CAPTURE_VISIBLE_TAB') captureCurrentTab()
})

chrome.commands.onCommand.addListener((command) => {
  if (command === 'pixelcloak-shortcut') captureCurrentTab()
})
