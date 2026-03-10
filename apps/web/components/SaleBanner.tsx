import { useState } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'

const SALE_ENABLED = process.env.NEXT_PUBLIC_SALE_ENABLED === 'true'
const SALE_LABEL = process.env.NEXT_PUBLIC_SALE_LABEL ?? 'Limited time offer'
const SALE_LINK = process.env.NEXT_PUBLIC_SALE_LINK ?? '/pricing'

export default function SaleBanner() {
  const [dismissed, setDismissed] = useState(false)

  if (!SALE_ENABLED || dismissed) return null

  return (
    <div className="relative z-40 bg-emerald-600 dark:bg-emerald-700 text-white text-sm py-2.5 px-4">
      <div className="max-w-5xl mx-auto flex items-center justify-center gap-3">
        <span className="font-medium">{SALE_LABEL}</span>
        <Link
          href={SALE_LINK}
          className="inline-flex items-center rounded-full bg-white/20 hover:bg-white/30 px-3 py-0.5 text-xs font-semibold transition-colors"
        >
          Get the deal →
        </Link>
      </div>
      <button
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-white/20 transition-colors"
      >
        <X size={14} />
      </button>
    </div>
  )
}
