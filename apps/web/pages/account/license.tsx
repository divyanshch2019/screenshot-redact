import Link from 'next/link'
import { Check, Copy, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import Button from '../../components/Button'
import Card from '../../components/Card'
import Container from '../../components/Container'
import Header from '../../components/Header'
import { getAccessToken } from '../../lib/auth'
import { apiFetch, apiPost } from '../../lib/api'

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

type LoadState = 'idle' | 'loading' | 'no-auth' | 'loaded' | 'error' | 'no-license'

export default function LicensePage() {
  const [state, setState] = useState<LoadState>('idle')
  const [license, setLicense] = useState<License | null>(null)
  const [copied, setCopied] = useState(false)
  const [keyVisible, setKeyVisible] = useState(false)
  const [removingDeviceId, setRemovingDeviceId] = useState<string | null>(null)

  const load = () => {
    getAccessToken().then((token) => {
      if (!token) {
        setState('no-auth')
        return
      }

      setState('loading')
      apiFetch<License>('/functions/v1/account-license', token)
        .then((data) => {
          setLicense(data)
          setState('loaded')
        })
        .catch((err: unknown) => {
          const status = err instanceof Error ? err.message : ''
          setState(status === '404' ? 'no-license' : 'error')
        })
    })
  }

  useEffect(() => { load() }, [])

  const handleRemoveDevice = (deviceId: string) => {
    getAccessToken().then((token) => {
      if (!token) return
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
      <Header />

      <section className="py-16">
        <Container>
          <div className="max-w-[618px]">
            {/* Breadcrumb */}
            <div className="flex items-center gap-3 mb-8">
              <Link
                href="/account"
                className="text-sm text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors duration-150"
              >
                ← Account
              </Link>
              <span className="text-zinc-300 dark:text-zinc-700">/</span>
              <h1 className="text-2xl font-semibold">License</h1>
            </div>

            {state === 'loading' && (
              <p className="text-sm text-zinc-400 dark:text-zinc-600">Loading…</p>
            )}

            {state === 'no-auth' && (
              <Card className="text-center py-12">
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                  Sign in to view your license.
                </p>
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors duration-150"
                >
                  Sign in
                </Link>
              </Card>
            )}

            {state === 'no-license' && (
              <Card className="text-center py-12">
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-4">
                  No active license found.
                </p>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors duration-150"
                >
                  Upgrade to Pro
                </Link>
              </Card>
            )}

            {state === 'error' && (
              <Card>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-3">
                  Something went wrong loading your license.
                </p>
                <button
                  onClick={load}
                  className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Try again
                </button>
              </Card>
            )}

            {state === 'loaded' && license && (
              <div className="space-y-4">
                {/* Vault card */}
                <Card className="border-emerald-200 dark:border-emerald-800">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-emerald-500 shrink-0">
                      <ShieldCheck size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        PixelCloak Pro License
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Active · {license.activeDevices}/{license.maxDevices} devices
                      </p>
                    </div>
                  </div>

                  {license.licenseKey ? (
                    <>
                      {/* License key with show/hide + copy */}
                      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-4 mb-4">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs text-zinc-400 dark:text-zinc-600 uppercase tracking-wider font-medium">
                            License key
                          </p>
                          <button
                            type="button"
                            onClick={() => setKeyVisible((v) => !v)}
                            className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                          >
                            {keyVisible ? 'Hide' : 'Show'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-mono text-sm tracking-widest text-zinc-800 dark:text-zinc-200 break-all select-all">
                            {keyVisible
                              ? license.licenseKey
                              : `${license.licenseKey.slice(0, 4)}-••••-••••-${license.licenseLast4}`}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleCopy}
                            aria-label="Copy license key"
                            className="shrink-0"
                          >
                            {copied ? (
                              <Check size={15} className="text-emerald-500" />
                            ) : (
                              <Copy size={15} />
                            )}
                            {copied ? 'Copied' : 'Copy'}
                          </Button>
                        </div>
                      </div>
                      <p className="text-xs text-zinc-400 dark:text-zinc-600 leading-relaxed">
                        Enter this key in the extension under{' '}
                        <strong>Settings → Activate License</strong> to enable Pro.
                      </p>
                    </>
                  ) : (
                    <>
                      {/* Masked fallback for licenses predating encrypted storage */}
                      <div className="bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-4 mb-4">
                        <p className="text-xs text-zinc-400 dark:text-zinc-600 mb-2 uppercase tracking-wider font-medium">
                          License key
                        </p>
                        <span className="font-mono text-base tracking-widest text-zinc-800 dark:text-zinc-200">
                          RDX-···· -···· -{license.licenseLast4}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 dark:text-zinc-600 leading-relaxed">
                        Your full license key was emailed at purchase. Check your inbox, then
                        enter it in the extension under <strong>Settings → Activate License</strong>.
                      </p>
                      <p className="text-xs text-zinc-400 dark:text-zinc-600 mt-2">
                        Can't find the email?{' '}
                        <a
                          href="mailto:support@pixelcloak.app"
                          className="text-emerald-600 dark:text-emerald-400 hover:underline"
                        >
                          Contact support.
                        </a>
                      </p>
                    </>
                  )}
                </Card>

                {/* Details card */}
                <Card>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-4">
                    Details
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">Plan</span>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 capitalize">
                        {license.plan}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">Status</span>
                      <span className="text-sm font-medium capitalize">{license.status}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">Active devices</span>
                      <span className="text-sm font-medium">{license.activeDevices} / {license.maxDevices}</span>
                    </div>
                    {license.purchasedAt && (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-zinc-500 dark:text-zinc-400">Purchased</span>
                        <span className="text-sm font-medium">{formatDate(license.purchasedAt)}</span>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Devices card */}
                {license.devices.length > 0 && (
                  <Card>
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Active Devices
                      </p>
                      <span className="text-xs text-zinc-400 dark:text-zinc-500">
                        {license.activeDevices} / {license.maxDevices}
                      </span>
                    </div>
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {license.devices.map((device) => (
                        <div key={device.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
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
                            onClick={() => handleRemoveDevice(device.id)}
                            disabled={removingDeviceId === device.id}
                            className="shrink-0 text-xs text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 transition-colors disabled:opacity-50"
                          >
                            {removingDeviceId === device.id ? 'Removing…' : 'Remove'}
                          </button>
                        </div>
                      ))}
                    </div>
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
