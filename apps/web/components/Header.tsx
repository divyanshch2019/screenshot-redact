import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import Container from './Container'
import ThemeToggle from './ThemeToggle'
import { supabase } from '../lib/supabase'
import { API_BASE_URL } from '../lib/api'
import { detectBrowser, STORE_URLS, STORE_LABELS } from '../lib/browser'

const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  ''

export default function Header() {
  const router = useRouter()
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [userName, setUserName] = useState<string | null>(null)
  const [browser, setBrowser] = useState<ReturnType<typeof detectBrowser>>('other')
  useEffect(() => { setBrowser(detectBrowser()) }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session)
      if (session?.access_token) fetchName(session.access_token)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session)
      if (session?.access_token) {
        fetchName(session.access_token)
      } else {
        setUserName(null)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  function fetchName(token: string) {
    fetch(`${API_BASE_URL}/functions/v1/account-me`, {
      headers: { Authorization: `Bearer ${token}`, apikey: SUPABASE_ANON_KEY },
    })
      .then((r) => r.ok ? r.json() as Promise<{ name: string | null }> : null)
      .then((data) => { if (data?.name) setUserName(data.name) })
      .catch(() => { /* silent */ })
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    setUserName(null)
    router.push('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm">
      <Container>
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <div className="shrink-0 flex items-center gap-2">
            <Link href="/" className="flex items-center h-12 w-[130px]">
              <img src="/images/logo_light.png" alt="PixelCloak" className="h-full w-auto dark:hidden" />
              <img src="/images/logo_dark.png" alt="PixelCloak" className="h-full w-auto hidden dark:block" />
            </Link>
            {process.env.NEXT_PUBLIC_APP_ENV !== 'production' && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-amber-950 tracking-wide uppercase select-none">
                DEV
              </span>
            )}
          </div>

          {/* Center nav */}
          <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-500 dark:text-zinc-400">
            <Link
              href="/#features"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
            >
              Features
            </Link>
            <Link
              href="/pricing"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
            >
              Pricing
            </Link>
            <Link
              href="/faq"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
            >
              FAQ
            </Link>
            <a
              href={STORE_URLS[browser]}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white transition-colors duration-150"
            >
              {STORE_LABELS[browser]}
            </a>
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {isLoggedIn ? (
              <>
                {userName && (
                  <span className="hidden sm:block text-sm text-zinc-500 dark:text-zinc-400 px-2">
                    Hi, <span className="font-medium text-zinc-900 dark:text-zinc-100">{userName}</span>
                  </span>
                )}
                <Link
                  href="/account"
                  className="text-sm px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  Account
                </Link>
                <button
                  onClick={handleSignOut}
                  className="text-sm px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="text-sm px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </Container>
    </header>
  )
}
