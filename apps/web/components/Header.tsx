import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'
import Container from './Container'
import ThemeToggle from './ThemeToggle'
import { supabase } from '../lib/supabase'

export default function Header() {
  const router = useRouter()
  const [isLoggedIn, setIsLoggedIn] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session)
    })

    return () => subscription.unsubscribe()
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm">
      <Container>
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold text-zinc-900 dark:text-zinc-100 shrink-0"
          >
            <span className="w-6 h-6 bg-emerald-500 rounded-md flex items-center justify-center text-white text-xs font-bold select-none">
              P
            </span>
            PixelCloak
          </Link>

          {/* Center nav */}
          <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-500 dark:text-zinc-400">
            <Link
              href="/#features"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors duration-150"
            >
              Features
            </Link>
            <Link
              href="/pricing"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors duration-150"
            >
              Pricing
            </Link>
          </nav>

          {/* Right side */}
          <div className="flex items-center gap-1">
            <ThemeToggle />
            {isLoggedIn ? (
              <>
                <Link
                  href="/account"
                  className="text-sm px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150"
                >
                  Account
                </Link>
                <button
                  onClick={handleSignOut}
                  className="text-sm px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                className="text-sm px-3 py-1.5 rounded-lg text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150"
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
