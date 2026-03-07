import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'

export default function ThemeToggle() {
  // Initialize synchronously from the DOM — no useEffect, no mounted flicker.
  // On SSR this returns false (light); suppressHydrationWarning handles the mismatch.
  const [dark, setDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false
    return document.documentElement.classList.contains('dark')
  })

  const toggle = () => {
    const next = !dark
    setDark(next)
    if (next) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  return (
    <button
      onClick={toggle}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      suppressHydrationWarning
      className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150"
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}
