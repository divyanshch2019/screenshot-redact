import Link from 'next/link'
import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Card from '../../components/Card'
import Container from '../../components/Container'
import Header from '../../components/Header'
import { getAccessToken } from '../../lib/auth'

interface Me {
  id: string
  email: string
}

interface License {
  plan: string
  licenseKey: string | null
  licenseLast4: string
  status: string
  maxDevices: number
}

type LoadState = 'idle' | 'loading' | 'no-auth' | 'loaded' | 'error'

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? ''

const PRO_BENEFITS = [
  'Unlimited exports',
  'Custom regex detection',
  'Advanced detection types',
  'Custom keyboard shortcuts',
  'Up to 3 devices',
]

async function fetchWithAuth<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json() as Promise<T>
}

export default function Account() {
  const router = useRouter()
  const paymentSuccess = router.query.payment === 'success'
  const [state, setState] = useState<LoadState>('idle')
  const [me, setMe] = useState<Me | null>(null)
  const [license, setLicense] = useState<License | null>(null)
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = () => {
    getAccessToken().then((token) => {
      if (!token) {
        setState('no-auth')
        return
      }

      setState('loading')
      Promise.all([
        fetchWithAuth<Me>('/functions/v1/account-me', token),
        fetchWithAuth<License>('/functions/v1/account-license', token).catch(() => null),
      ])
        .then(([meData, licData]) => {
          setMe(meData)
          setLicense(licData)
          setState('loaded')
        })
        .catch(() => setState('error'))
    })
  }

  useEffect(() => { load() }, [])

  const handleCopy = () => {
    const key = license?.licenseKey
    if (!key) return
    navigator.clipboard.writeText(key).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Header />

      {/* Payment success banner */}
      {paymentSuccess && !bannerDismissed && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800 px-4 py-3">
          <Container>
            <div className="flex items-center justify-between gap-4 max-w-[618px]">
              <p className="text-sm text-emerald-800 dark:text-emerald-300">
                <span className="font-medium">Payment successful.</span>{' '}
                Your PixelCloak Pro license is now active.
              </p>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  href="/account/license"
                  className="text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-200 underline transition-colors duration-150"
                >
                  View License
                </Link>
                <button
                  onClick={() => setBannerDismissed(true)}
                  className="text-emerald-600 dark:text-emerald-500 hover:text-emerald-800 dark:hover:text-emerald-300 text-lg leading-none transition-colors duration-150"
                  aria-label="Dismiss"
                >
                  ×
                </button>
              </div>
            </div>
          </Container>
        </div>
      )}

      <section className="py-16">
        <Container>
          <div className="max-w-[618px]">
            <h1 className="text-2xl font-semibold mb-8">Account</h1>

            {state === 'loading' && (
              <p className="text-sm text-zinc-400 dark:text-zinc-600">Loading…</p>
            )}

            {state === 'no-auth' && (
              <Card className="text-center py-12">
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                  Sign in to view your account and license details.
                </p>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors duration-150"
                >
                  Sign in
                </Link>
              </Card>
            )}

            {state === 'error' && (
              <Card>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
                  Something went wrong loading your account.
                </p>
                <button
                  onClick={load}
                  className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Try again
                </button>
              </Card>
            )}

            {state === 'loaded' && me && (
              <div className="space-y-4">
                {/* Profile + Plan card */}
                <Card>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
                    Account
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">Email</span>
                      <span className="text-sm font-medium">{me.email}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">Plan</span>
                      {license ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          PixelCloak Pro
                        </span>
                      ) : (
                        <span className="text-sm text-zinc-500 dark:text-zinc-400">Free</span>
                      )}
                    </div>
                  </div>
                </Card>

                {license ? (
                  /* Pro — license key + details */
                  <Card>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
                      License
                    </p>
                    <div className="space-y-3">
                      {license.licenseKey && (
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-sm text-zinc-500 dark:text-zinc-400 shrink-0">
                            License key
                          </span>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-mono text-sm text-zinc-700 dark:text-zinc-300 truncate">
                              {license.licenseKey}
                            </span>
                            <button
                              onClick={handleCopy}
                              aria-label="Copy license key"
                              className="shrink-0 p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150"
                            >
                              {copied ? (
                                <Check size={14} className="text-emerald-500" />
                              ) : (
                                <Copy size={14} />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-zinc-500 dark:text-zinc-400">Devices allowed</span>
                        <span className="text-sm font-medium">{license.maxDevices}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-zinc-500 dark:text-zinc-400">Support</span>
                        <a
                          href="mailto:support@pixelcloak.app"
                          className="text-sm text-zinc-600 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors duration-150"
                        >
                          support@pixelcloak.app
                        </a>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                      <Link
                        href="/account/license"
                        className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors duration-150"
                      >
                        View full license details →
                      </Link>
                    </div>
                  </Card>
                ) : (
                  /* Free — upgrade CTA with benefits */
                  <Card>
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
                      Upgrade to PixelCloak Pro
                    </p>
                    <ul className="space-y-2.5 mb-6">
                      {PRO_BENEFITS.map((b) => (
                        <li key={b} className="flex items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                          <Check size={14} className="text-emerald-500 shrink-0" />
                          {b}
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/pricing"
                      className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors duration-150"
                    >
                      Upgrade to Pro
                    </Link>
                  </Card>
                )}
              </div>
            )}
          </div>
        </Container>
      </section>
    </div>
  )
}
