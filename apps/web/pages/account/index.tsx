import Link from 'next/link'
import { Check, Copy, Monitor } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Button from '../../components/Button'
import Card from '../../components/Card'
import Container from '../../components/Container'
import Header from '../../components/Header'
import SEO from '../../components/SEO'
import { getAccessToken } from '../../lib/auth'
import { apiFetch, apiPost } from '../../lib/api'

interface Me {
  id: string
  email: string
  name: string | null
}

interface License {
  plan: string
  licenseKey: string | null
  licenseLast4: string
  status: string
  maxDevices: number
  purchasedAt: string | null
  activeDevices: number
  devices: Array<{ id: string; name: string | null; deviceLast4: string | null; lastSeen: string }>
}

type LoadState = 'idle' | 'loading' | 'no-auth' | 'loaded' | 'error'

const PRO_BENEFITS = [
  'Unlimited exports',
  'Custom regex detection',
  'Advanced detection types',
  'Custom keyboard shortcuts',
  'Up to 3 devices',
]

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
}

function formatRelativeDate(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 30) return `${days} days ago`
  return formatDate(iso)
}

export default function Account() {
  const router = useRouter()
  const paymentSuccess = router.query.payment === 'success'
  const [state, setState] = useState<LoadState>('idle')
  const [me, setMe] = useState<Me | null>(null)
  const [license, setLicense] = useState<License | null>(null)
  const [bannerDismissed, setBannerDismissed] = useState(false)
  const [copied, setCopied] = useState(false)
  const [removingDeviceId, setRemovingDeviceId] = useState<string | null>(null)

  const load = () => {
    getAccessToken().then((tok) => {
      if (!tok) {
        setState('no-auth')
        return
      }

      setState('loading')
      Promise.all([
        apiFetch<Me>('/functions/v1/account-me', tok),
        apiFetch<License>('/functions/v1/account-license', tok).catch(() => null),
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

  const [confirmDevice, setConfirmDevice] = useState<{ id: string; name: string | null } | null>(null)

  const handleRemoveDevice = (deviceId: string) => {
    getAccessToken().then((token) => {
      if (!token) return
      setConfirmDevice(null)
      setRemovingDeviceId(deviceId)
      apiPost('/functions/v1/device-remove', token, { deviceId })
        .then(() => { load() })
        .catch(() => { alert('Failed to remove device. Please try again.') })
        .finally(() => { setRemovingDeviceId(null) })
    })
  }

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
      <SEO
        title="Account – PixelCloak"
        description="Manage your PixelCloak account, license, and devices."
        noindex
      />
      <Header />

      {/* Payment success banner */}
      {paymentSuccess && !bannerDismissed && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800 px-4 py-3">
          <Container>
            <div className="flex items-center justify-between gap-4">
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

      <section className="py-12">
        <Container>
          <div className="mb-8">
            <h1 className="text-2xl font-semibold">
              {me?.name ? `Welcome, ${me.name}` : 'Account'}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Manage your PixelCloak account and devices
            </p>
          </div>

          {state === 'loading' && (
            <p className="text-sm text-zinc-400 dark:text-zinc-600">Loading…</p>
          )}

          {state === 'no-auth' && (
            <Card className="text-center py-12 max-w-sm">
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
            <Card className="max-w-sm">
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* ── Account Summary ── */}
              <Card className="">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
                  Account Summary
                </p>
                <div className="space-y-4">
                  {me.name && (
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-500 uppercase tracking-wide mb-1">Name</p>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{me.name}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-500 uppercase tracking-wide mb-1">Email</p>
                    <p className="text-sm text-zinc-900 dark:text-zinc-100">{me.email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-500 uppercase tracking-wide mb-1">Plan Status</p>
                    {license ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                        Premium Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">
                        Free
                      </span>
                    )}
                  </div>
                  {license && (
                    <div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-500 uppercase tracking-wide mb-1">License Status</p>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 capitalize">
                        <Check size={11} />
                        {license.status}
                      </span>
                    </div>
                  )}
                </div>
              </Card>

              {/* ── License Key (pro) OR Upgrade CTA (free) ── */}
              {license ? (
                <Card className="">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
                    License Key
                  </p>
                  <div>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 mb-2">Your License</p>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 bg-zinc-50 dark:bg-zinc-900 rounded-lg px-4 py-3 border border-zinc-200 dark:border-zinc-700">
                        <p className="font-mono text-sm text-zinc-800 dark:text-zinc-200 tracking-wider">
                          {license.licenseKey
                            ? `${license.licenseKey.slice(0, 4)}-••••-••••-${license.licenseLast4}`
                            : `RDX-····-····-${license.licenseLast4}`}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleCopy}
                        disabled={!license.licenseKey}
                        aria-label="Copy license key"
                        className="shrink-0 border border-zinc-200 dark:border-zinc-700"
                      >
                        {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
                      </Button>
                    </div>
                    <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-2">Keep your license key secure and private</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                    <Link
                      href="/account/license"
                      className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors duration-150"
                    >
                      View full details →
                    </Link>
                  </div>
                </Card>
              ) : (
                <Card className="">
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

              {/* ── Device Management ── (full width, pro only) */}
              {license && license.devices.length > 0 && (
                <Card className="lg:col-span-2">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                      Device Management
                    </p>
                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-lg">
                      {license.activeDevices} of {license.maxDevices} devices
                    </span>
                  </div>
                  <div className="space-y-3">
                    {license.devices.map((device) => (
                      <div
                        key={device.id}
                        className="flex items-center justify-between gap-4 p-4 bg-zinc-50 dark:bg-zinc-900/60 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-[0_1px_4px_rgba(0,0,0,0.04),0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none hover:shadow-[0_2px_8px_rgba(0,0,0,0.08),0_4px_16px_rgba(0,0,0,0.08)] dark:hover:shadow-none hover:-translate-y-0.5 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-150"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-9 h-9 bg-white dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                            <Monitor size={16} className="text-emerald-500" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                              {device.name ?? 'Unknown device'}
                              {device.deviceLast4 && (
                                <span className="font-mono font-normal text-zinc-400 dark:text-zinc-500 ml-1.5">
                                  ({device.deviceLast4})
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                              Last seen · {formatRelativeDate(device.lastSeen)}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setConfirmDevice({ id: device.id, name: device.name })}
                          disabled={removingDeviceId === device.id}
                          className="shrink-0 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-red-500 dark:hover:text-red-400 border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          {removingDeviceId === device.id ? 'Removing…' : 'Remove'}
                        </button>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {/* ── Billing ── (full width, pro only) */}
              {license && (
                <Card className="lg:col-span-2">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
                    Billing &amp; Subscription
                  </p>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">PixelCloak Pro</p>
                      {license.purchasedAt && (
                        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-0.5">
                          Purchased {formatDate(license.purchasedAt)}
                        </p>
                      )}
                    </div>
                    <a
                      href="mailto:support@pixelcloak.app"
                      className="text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 border border-zinc-200 dark:border-zinc-700 px-4 py-2 rounded-lg transition-colors duration-150"
                    >
                      Contact support
                    </a>
                  </div>
                </Card>
              )}

            </div>
          )}
        </Container>
      </section>

      {/* Remove device confirmation modal */}
      {confirmDevice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmDevice(null)} />
          <div className="relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-xl w-full max-w-sm p-6 border-t-4 border-t-emerald-500">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
              Remove device?
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">{confirmDevice.name ?? 'This device'}</span> will be deactivated and will need to re-enter your license key to use PixelCloak Pro.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setConfirmDevice(null)}
                className="px-4 py-2 text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleRemoveDevice(confirmDevice.id)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-500 hover:bg-red-600 rounded-lg transition-colors"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
