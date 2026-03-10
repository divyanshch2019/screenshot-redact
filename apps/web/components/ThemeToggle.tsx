import { Moon, Sun } from 'lucide-react'

// Renders both icons — CSS controls visibility based on .dark class.
// This avoids any React hydration mismatch since no React state tracks the theme.
export default function ThemeToggle() {
  const toggle = () => {
    const el = document.documentElement
    el.classList.add('theme-transition')
    const isDark = el.classList.toggle('dark')
    // Only persist when overriding OS preference; clear it when matching OS.
    // This ensures that toggling back to the OS default re-enables auto-detection.
    const osDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    if (isDark === osDark) {
      localStorage.removeItem('theme')
    } else {
      localStorage.setItem('theme', isDark ? 'dark' : 'light')
    }
    window.setTimeout(() => el.classList.remove('theme-transition'), 300)
  }

  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150"
    >
      {/* Sun shown in dark mode, Moon in light mode */}
      <Sun size={16} className="hidden dark:block" />
      <Moon size={16} className="dark:hidden" />
    </button>
  )
}
