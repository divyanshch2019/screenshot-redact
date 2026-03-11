import type { AppProps } from 'next/app'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { API_BASE_URL } from '../lib/api'
import SaleBanner from '../components/SaleBanner'
import '../styles/globals.css'

const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  ''

export default function App({ Component, pageProps }: AppProps) {
  const [showNameModal, setShowNameModal] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [nameSaving, setNameSaving] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const checkedRef = useRef(false)

  // _document.tsx applies initial theme before hydration.
  // This effect follows OS theme changes when no manual preference is set.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('theme')) {
        document.documentElement.classList.toggle('dark', e.matches)
      }
    }
    mq.addEventListener('change', handleChange)
    return () => mq.removeEventListener('change', handleChange)
  }, [])

  // Keep sb-token in sync with Supabase auth state + check name on first login
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.access_token) {
        localStorage.setItem('sb-token', session.access_token)
        // Only check once per page load to avoid repeated API calls
        if (!checkedRef.current) {
          checkedRef.current = true
          fetch(`${API_BASE_URL}/functions/v1/account-me`, {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
              apikey: SUPABASE_ANON_KEY,
            },
          })
            .then((r) => r.ok ? r.json() as Promise<{ name: string | null }> : null)
            .then((data) => {
              if (data && data.name === null) setShowNameModal(true)
            })
            .catch(() => { /* silent — non-blocking */ })
        }
      } else {
        localStorage.removeItem('sb-token')
        checkedRef.current = false
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleSaveName() {
    const name = nameInput.trim()
    if (!name) return
    setNameSaving(true)
    setNameError(null)
    const token = localStorage.getItem('sb-token')
    if (!token) { setNameSaving(false); return }
    try {
      const res = await fetch(`${API_BASE_URL}/functions/v1/account-me`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name }),
      })
      if (!res.ok) throw new Error('Failed')
      setShowNameModal(false)
    } catch {
      setNameError('Failed to save. Please try again.')
    } finally {
      setNameSaving(false)
    }
  }

  const isDevEnv = process.env.NEXT_PUBLIC_APP_ENV === 'dev'

  return (
    <>
      {isDevEnv && (
        <div className="fixed top-0 inset-x-0 z-50 flex items-center justify-center gap-2 h-7 bg-amber-400 text-amber-900 text-xs font-semibold tracking-wide select-none pointer-events-none">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-700 animate-pulse" />
          DEV — pixelcloak-dev
        </div>
      )}
      <div className={isDevEnv ? 'pt-7' : ''}>
        <SaleBanner />
        <Component {...pageProps} />
      </div>

      {showNameModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-1">What should we call you?</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-5">
              We'll use this to personalise your account page.
            </p>
            <input
              type="text"
              placeholder="Your name"
              value={nameInput}
              onChange={(e) => { setNameInput(e.target.value); setNameError(null) }}
              onKeyDown={(e) => { if (e.key === 'Enter') void handleSaveName() }}
              autoFocus
              className="w-full px-3 py-2 rounded-lg text-sm border border-zinc-200 dark:border-zinc-700
                bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100
                placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none
                focus:ring-2 focus:ring-emerald-500 mb-2"
            />
            {nameError && <p className="text-xs text-red-500 mb-2">{nameError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={nameSaving || !nameInput.trim()}
                onClick={() => void handleSaveName()}
                className="flex-1 px-4 py-2 rounded-lg text-sm font-medium
                  bg-emerald-500 hover:bg-emerald-600 text-white
                  transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {nameSaving ? 'Saving…' : 'Save'}
              </button>
              <button
                type="button"
                onClick={() => setShowNameModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium border border-zinc-200 dark:border-zinc-700
                  text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
