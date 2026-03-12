import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import { useRouter } from 'next/router'
import Button from '../components/Button'
import Card from '../components/Card'
import Container from '../components/Container'
import Footer from '../components/Footer'
import Header from '../components/Header'
import SEO from '../components/SEO'
import { API_BASE_URL, apiFetch } from '../lib/api'
import { getAccessToken } from '../lib/auth'
import { supabase } from '../lib/supabase'

const SALE_ENABLED = process.env.NEXT_PUBLIC_SALE_ENABLED === 'true'
const SALE_PRICE = process.env.NEXT_PUBLIC_SALE_PRICE ?? null
const SALE_BADGE = process.env.NEXT_PUBLIC_SALE_BADGE ?? 'Sale'

const FREE_FEATURES = [
  '5 exports per day',
  'Email and phone detection',
  'Credit card detection',
  'Manual redaction canvas',
  'PNG export',
]

const PRO_FEATURES = [
  'Everything in Free',
  'Unlimited exports',
  'SSN, API key & JWT detection',
  'Custom regex detection patterns',
  'Custom keyboard shortcuts',
  '3-device license',
  'Priority support',
]

export default function Pricing() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasPro, setHasPro] = useState(false)

  useEffect(() => {
    getAccessToken().then((token) => {
      if (!token) return
      apiFetch('/functions/v1/account-license', token)
        .then(() => setHasPro(true))
        .catch(() => { /* 404 = no license, that's fine */ })
    })
  }, [])

  const handleUpgrade = async () => {
    // Use the live Supabase session rather than a cached localStorage value.
    // getSession() auto-refreshes expired tokens, so this is always accurate.
    const token = await getAccessToken()
    if (!token) {
      router.push('/login?redirect=/pricing')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `${API_BASE_URL}/functions/v1/billing-create-checkout`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
        },
      )

      if (res.status === 401) {
        // Session was rejected server-side — sign out fully and re-authenticate.
        await supabase.auth.signOut()
        router.push('/login?redirect=/pricing')
        return
      }

      if (!res.ok) {
        setError('Could not start checkout. Please try again.')
        return
      }

      const data = (await res.json()) as { checkoutUrl?: string }
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl
      }
    } catch {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SEO
        title="Pricing – PixelCloak Pro"
        description="Get PixelCloak Pro for $9.99 — a one-time payment for unlimited exports, advanced detection, custom patterns, and a 3-device license. No subscription."
        canonical="/pricing"
      />
      <Header />

      <section className="pt-20 pb-24">
        <Container>
          {/* Heading — golden-ratio-constrained */}
          <div className="max-w-[618px] mb-12">
            <h1 className="text-3xl sm:text-4xl font-semibold mb-3">Simple pricing</h1>
            <p className="text-zinc-500 dark:text-zinc-400 leading-relaxed">
              One license. One-time payment. No subscription, no renewal surprises.
            </p>
          </div>

          {/* Plans */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
            {/* Free */}
            <Card>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                Free
              </p>
              <p className="text-4xl font-semibold mb-1">$0</p>
              <p className="text-sm text-zinc-400 dark:text-zinc-500 mb-8">No credit card required</p>
              <ul className="space-y-3 mb-8">
                {FREE_FEATURES.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2.5 text-sm text-zinc-600 dark:text-zinc-400"
                  >
                    <Check size={15} className="text-zinc-400 dark:text-zinc-600 mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button variant="secondary" className="w-full" disabled>
                Current plan
              </Button>
            </Card>

            {/* Pro */}
            <Card className="border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  Pro
                </p>
                {SALE_ENABLED && (
                  <span className="text-xs font-semibold text-white bg-emerald-500 px-2.5 py-0.5 rounded-full">
                    {SALE_BADGE}
                  </span>
                )}
              </div>
              {SALE_ENABLED && SALE_PRICE ? (
                <div className="flex items-baseline gap-2 mb-1">
                  <p className="text-4xl font-semibold">${SALE_PRICE}</p>
                  <p className="text-lg text-zinc-400 dark:text-zinc-600 line-through">$9.99</p>
                </div>
              ) : (
                <p className="text-4xl font-semibold mb-1">$9.99</p>
              )}
              <p className="text-sm text-zinc-400 dark:text-zinc-500 mb-8">One-time payment · Lifetime license</p>
              <ul className="space-y-3 mb-8">
                {PRO_FEATURES.map((f) => (
                  <li
                    key={f}
                    className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300"
                  >
                    <Check size={15} className="text-emerald-500 mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              {hasPro ? (
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                  <Check size={16} className="text-emerald-500 shrink-0" />
                  <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    You already have PixelCloak Pro
                  </span>
                </div>
              ) : (
                <>
                  {error && (
                    <p className="text-sm text-red-500 dark:text-red-400 mb-3">{error}</p>
                  )}
                  <Button onClick={handleUpgrade} disabled={loading} className="w-full" size="lg">
                    {loading ? 'Redirecting…' : 'Upgrade to Pro'}
                  </Button>
                </>
              )}
            </Card>
          </div>

          {/* Guarantee note */}
          <p className="text-sm text-zinc-400 dark:text-zinc-600 text-center max-w-[618px] mx-auto">
            Payments are processed securely by Stripe. You'll receive your license key immediately
            after checkout.
          </p>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
