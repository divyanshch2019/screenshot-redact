import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Shield, Cpu, Zap, Check, Code, Headphones, Briefcase, Camera } from 'lucide-react'
import AnimateIn from '../components/AnimateIn'
import Card from '../components/Card'
import Container from '../components/Container'
import FeatureCard from '../components/FeatureCard'
import Footer from '../components/Footer'
import Header from '../components/Header'
import SEO from '../components/SEO'
import { detectBrowser, STORE_URLS, STORE_LABELS } from '../lib/browser'
import { getAccessToken } from '../lib/auth'
import { apiFetch } from '../lib/api'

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
  'Unlimited exports',
  'SSN, API key & JWT detection',
  'Custom regex patterns',
  'Custom keyboard shortcuts',
  '3-device license',
  'Priority support',
]

const USE_CASES = [
  {
    icon: <Code size={18} />,
    title: 'Developers',
    description: 'Share API responses, logs, and bug reports without leaking keys, tokens, or credentials.',
  },
  {
    icon: <Headphones size={18} />,
    title: 'Support Teams',
    description: 'Attach screenshots to tickets and emails without exposing customer PII or internal identifiers.',
  },
  {
    icon: <Briefcase size={18} />,
    title: 'Consultants',
    description: 'Send client deliverables with sensitive data pre-redacted — no editing in external tools.',
  },
  {
    icon: <Camera size={18} />,
    title: 'Content Creators',
    description: 'Publish tutorials and walkthroughs without accidentally revealing account details or personal info.',
  },
]

const FAQ = [
  {
    q: 'Are my screenshots uploaded to your servers?',
    a: 'No. All processing — OCR, detection, and redaction — happens entirely in your browser. No screenshot data ever leaves your device.',
  },
  {
    q: 'What sensitive data does PixelCloak detect?',
    a: 'Free: emails, phone numbers, and credit cards. Pro adds SSN, API keys, JWT tokens, and unlimited custom regex patterns.',
  },
  {
    q: 'Which browsers does PixelCloak support?',
    a: 'PixelCloak works on Chrome and Edge (any Chromium-based browser). Firefox and other browsers are coming soon.',
  },
  {
    q: 'How many devices can I use one license on?',
    a: 'Up to 3 devices. You can manage your active devices from your account page — remove a device to free up a slot.',
  },
  {
    q: 'Can I redact screenshots of local files (HTML, PDF)?',
    a: 'Yes. Open your browser\'s extension manager (chrome://extensions on Chrome, edge://extensions on Edge, opera://extensions on Opera) → find PixelCloak → Details → enable "Allow access to file URLs". Once enabled, the extension works on local files just like regular web pages.',
  },
]

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'PixelCloak',
  applicationCategory: 'BrowserApplication',
  operatingSystem: 'Chrome, Edge',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  description:
    'Automatically detect and redact emails, API keys, phone numbers, and sensitive data from screenshots. All processing happens locally — nothing leaves your device.',
  url: 'https://pixelcloak.app',
}

export default function Home() {
  const [browser, setBrowser] = useState<ReturnType<typeof detectBrowser>>('other')
  const [hasPro, setHasPro] = useState(false)

  useEffect(() => { setBrowser(detectBrowser()) }, [])
  useEffect(() => {
    getAccessToken().then((token) => {
      if (!token) return
      apiFetch('/functions/v1/account-license', token)
        .then(() => setHasPro(true))
        .catch(() => {})
    })
  }, [])

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SEO
        title="PixelCloak – Redact Screenshots Locally"
        description="Automatically detect and redact emails, API keys, phone numbers, and sensitive data from screenshots. Privacy-first Chrome and Edge extension — all processing happens in your browser."
        canonical="/"
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="pt-24 pb-20 sm:pt-32 sm:pb-28 bg-white dark:bg-zinc-950">
        <Container>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

            <div>
              <AnimateIn>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-medium mb-6">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                  Privacy-first · Processes locally
                </div>
              </AnimateIn>

              <AnimateIn delay={80}>
                <h1 className="text-4xl sm:text-5xl font-semibold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50 mb-5">
                  Share screenshots{' '}
                  <span className="text-emerald-500">without exposing sensitive information</span>
                </h1>
              </AnimateIn>

              <AnimateIn delay={160}>
                <p className="text-lg text-zinc-500 dark:text-zinc-400 leading-relaxed mb-8">
                  Automatically detect and redact emails, API keys, tokens, and personal information
                  before sharing screenshots. All processing happens locally — nothing leaves your
                  device.
                </p>
              </AnimateIn>

              <AnimateIn delay={240}>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={STORE_URLS[browser]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 px-6 py-3 text-base bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    {STORE_LABELS[browser]}
                  </a>
                  <Link
                    href="/pricing"
                    className="inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 px-6 py-3 text-base border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
                  >
                    Upgrade to Pro
                  </Link>
                </div>
              </AnimateIn>
            </div>

            {/* Demo GIF */}
            <div className="hidden lg:flex items-center justify-center">
              <AnimateIn delay={200} fade>
                <div className="animate-float w-full rounded-2xl border border-zinc-200 dark:border-zinc-700 shadow-2xl overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 bg-zinc-100 dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-700 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="text-xs text-zinc-400 ml-2 font-medium">PixelCloak</span>
                  </div>
                  <Image
                    src="/demo.gif"
                    alt="PixelCloak redacting sensitive information from a screenshot"
                    width={640}
                    height={400}
                    className="w-full h-auto"
                    unoptimized
                  />
                </div>
              </AnimateIn>
            </div>

          </div>
        </Container>
      </section>

      {/* ── Why PixelCloak ───────────────────────────────────────── */}
      <section id="why" className="py-20 border-t-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50">
        <Container>
          <AnimateIn>
            <h2 className="text-2xl font-semibold mb-2">Why PixelCloak</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-10">
              Built for engineers, support teams, and anyone who shares screenshots as part of their work.
            </p>
          </AnimateIn>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: <Shield size={18} />, title: 'Privacy-first', description: 'Your screenshots never leave your browser. No cloud uploads, no server processing, no data retention.' },
              { icon: <Cpu size={18} />, title: 'Local processing', description: 'OCR and detection run entirely on-device. Fast, offline-capable, and completely private by design.' },
              { icon: <Zap size={18} />, title: 'Automatic detection', description: 'Recognizes emails, API keys, SSNs, credit cards, phone numbers, and JWTs without any configuration.' },
            ].map((card, i) => (
              <AnimateIn key={card.title} delay={i * 100}>
                <FeatureCard icon={card.icon} title={card.title} description={card.description} />
              </AnimateIn>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Who uses it ──────────────────────────────────────────── */}
      <section className="py-20 border-t-2 border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950">
        <Container>
          <AnimateIn>
            <h2 className="text-2xl font-semibold mb-2">Who uses PixelCloak</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-10">
              Anyone who shares screenshots as part of their work.
            </p>
          </AnimateIn>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {USE_CASES.map((uc, i) => (
              <AnimateIn key={uc.title} delay={i * 80}>
                <FeatureCard icon={uc.icon} title={uc.title} description={uc.description} />
              </AnimateIn>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Free vs Pro ──────────────────────────────────────────── */}
      <section id="features" className="py-20 border-t-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50">
        <Container>
          <AnimateIn>
            <h2 className="text-2xl font-semibold mb-2">Features</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-10">
              Start free. Upgrade when you need more.
            </p>
          </AnimateIn>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch">
            <AnimateIn className="h-full">
              <Card className="h-full flex flex-col">
                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">Free</p>
                <p className="text-3xl font-semibold mb-1">$0</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">Forever</p>
                <ul className="space-y-3 flex-1">
                  {FREE_FEATURES.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                      <Check size={15} className="text-zinc-400 dark:text-zinc-600 mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </Card>
            </AnimateIn>
            <AnimateIn delay={100} className="h-full">
              <Card className="border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/20 h-full flex flex-col">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Pro</p>
                  {SALE_ENABLED
                    ? <span className="text-xs font-semibold text-white bg-emerald-500 px-2.5 py-0.5 rounded-full">{SALE_BADGE}</span>
                    : <span className="text-xs font-semibold text-white bg-emerald-500 px-2.5 py-0.5 rounded-full">Popular</span>
                  }
                </div>
                {SALE_ENABLED && SALE_PRICE ? (
                  <div className="flex items-baseline gap-2 mb-1">
                    <p className="text-3xl font-semibold">${SALE_PRICE}</p>
                    <p className="text-lg text-zinc-400 dark:text-zinc-600 line-through">$9.99</p>
                  </div>
                ) : (
                  <p className="text-3xl font-semibold mb-1">$9.99</p>
                )}
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">One-time payment</p>
                <ul className="space-y-3 mb-8 flex-1">
                  {PRO_FEATURES.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                      <Check size={15} className="text-emerald-500 mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                {hasPro ? (
                  <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    <Check size={16} className="text-emerald-500 shrink-0" />
                    <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">You already have PixelCloak Pro</span>
                  </div>
                ) : (
                  <Link
                    href="/pricing"
                    className="inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 px-4 py-2 text-sm w-full bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
                  >
                    Upgrade to Pro
                  </Link>
                )}
              </Card>
            </AnimateIn>
          </div>
        </Container>
      </section>

      {/* ── Pricing teaser ───────────────────────────────────────── */}
      <section className="py-20 border-t-2 border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950">
        <Container>
          <AnimateIn>
            <div className="rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 px-8 py-14 text-center shadow-xl shadow-emerald-500/20 dark:shadow-emerald-900/40">
              <p className="text-xs font-semibold text-emerald-200 uppercase tracking-widest mb-3">One-time · No subscription</p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white mb-3">Ready to upgrade?</h2>
              <p className="text-emerald-100 text-sm mb-8 max-w-sm mx-auto leading-relaxed">
                Unlock unlimited exports, advanced detection, and custom patterns for a single payment.
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl px-6 py-3 text-sm bg-white text-emerald-700 hover:bg-emerald-50 transition-all duration-150 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  View Pricing
                </Link>
                <a
                  href="https://chrome.google.com/webstore"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 font-medium rounded-xl px-6 py-3 text-sm text-white border border-white/40 hover:bg-white/10 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  Install Free
                </a>
              </div>
            </div>
          </AnimateIn>
        </Container>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section className="py-20 border-t-2 border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50">
        <Container>
          <AnimateIn>
            <div className="flex items-end justify-between mb-10">
              <h2 className="text-2xl font-semibold">FAQ</h2>
              <Link
                href="/faq"
                className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2 hidden sm:block"
              >
                All questions →
              </Link>
            </div>
          </AnimateIn>
          <div className="space-y-8 max-w-[618px]">
            {FAQ.map(({ q, a }, i) => (
              <AnimateIn key={q} delay={i * 80}>
                <div>
                  <p className="font-medium mb-1.5">{q}</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{a}</p>
                </div>
              </AnimateIn>
            ))}
          </div>
          <AnimateIn delay={400}>
            <div className="mt-10">
              <Link
                href="/faq"
                className="text-sm text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2"
              >
                More questions → Visit the full FAQ
              </Link>
            </div>
          </AnimateIn>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
