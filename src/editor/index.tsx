import '../lib/browser-compat'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { Editor } from './Editor'
import { useUIState } from '../state/uiState'
import type { DOMTextBlock } from '../core/detection'

const DEBUG = false

let domBlocksResolve: (blocks: DOMTextBlock[]) => void
export const domBlocksPromise = new Promise<DOMTextBlock[]>((resolve) => {
  domBlocksResolve = resolve
})

function applyTheme() {
  const theme = useUIState.getState().theme
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = theme === 'dark' || (theme === 'auto' && prefersDark)
  document.documentElement.classList.toggle('dark', isDark)
}

applyTheme()
useUIState.subscribe(applyTheme)

const root = createRoot(document.getElementById('root')!)
root.render(
  <StrictMode>
    <Editor imageData="" />
  </StrictMode>,
)

const token = new URLSearchParams(window.location.search).get('token')
if (token) {
  const port = chrome.runtime.connect({ name: 'redactly-editor' })

  port.onMessage.addListener((msg: { type: string; payload?: { image: string; domBlocks: DOMTextBlock[] }; message?: string }) => {
    if (msg.type === 'EDITOR_DATA' && msg.payload) {
      if (DEBUG) console.log('[PixelCloak] Data received, blocks:', msg.payload.domBlocks.length)
      domBlocksResolve(msg.payload.domBlocks)
      root.render(
        <StrictMode>
          <Editor imageData={msg.payload.image} />
        </StrictMode>,
      )
    } else if (msg.type === 'EDITOR_ERROR') {
      console.error('[PixelCloak] Editor error:', msg.message)
    }
  })

  port.postMessage({ type: 'EDITOR_HELLO', token })
} else {
  console.error('[PixelCloak] No token in URL')
}
