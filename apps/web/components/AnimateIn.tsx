import { useEffect, useRef } from 'react'

interface AnimateInProps {
  children: React.ReactNode
  className?: string
  delay?: number
  fade?: boolean // fade only (no translate) — for content that shouldn't move
}

// Wraps children and animates them into view as they enter the viewport.
// Uses IntersectionObserver — no layout shift before trigger.
export default function AnimateIn({ children, className = '', delay = 0, fade = false }: AnimateInProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    el.classList.add('reveal-hidden')

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        if (delay) {
          el.style.animationDelay = `${delay}ms`
        }
        el.classList.remove('reveal-hidden')
        el.classList.add(fade ? 'animate-reveal-fade' : 'animate-reveal')
        observer.disconnect()
      },
      { threshold: 0.12 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [delay, fade])

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
