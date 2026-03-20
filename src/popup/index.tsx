import '../lib/browser-compat'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { Popup } from './Popup'
import { useUIState } from '../state/uiState'

function applyTheme() {
  const theme = useUIState.getState().theme
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark = theme === 'dark' || (theme === 'auto' && prefersDark)
  document.documentElement.classList.toggle('dark', isDark)
}

applyTheme()
useUIState.subscribe(applyTheme)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Popup />
  </StrictMode>,
)
