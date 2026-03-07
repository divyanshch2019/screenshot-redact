import Link from 'next/link'
import { Shield, Cpu, Zap, Check } from 'lucide-react'
import Button from '../components/Button'
import Card from '../components/Card'
import Container from '../components/Container'
import FeatureCard from '../components/FeatureCard'
import Header from '../components/Header'

const FREE_FEATURES = [
  '3 exports per day',
  'Email and phone detection',
  'SSN and credit card detection',
  'API key and JWT detection',
  'PNG export',
]

const PRO_FEATURES = [
  'Unlimited exports',
  'Custom regex patterns',
  'Advanced detection types',
  'Custom keyboard shortcuts',
  'Priority support',
]

const FAQ = [
  {
    q: 'Are my screenshots uploaded to your servers?',
    a: 'No. All processing — OCR, detection, and redaction — happens entirely in your browser. No screenshot data ever leaves your device.',
  },
  {
    q: 'What sensitive data does PixelCloak detect?',
    a: 'Emails, phone numbers, SSNs, credit card numbers, API keys, and JWTs by default. Pro users can add their own regex patterns on top.',
  },
  {
    q: 'How many devices can I use one license on?',
    a: 'Up to 3 devices. Installing on a 4th automatically rotates out the oldest — no manual management needed.',
  },
]

export default function Home() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Header />

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="pt-24 pb-20 sm:pt-32 sm:pb-28">
        <Container>
          {/* Text constrained to 1000/φ ≈ 618px — golden ratio proportion */}
          <div className="max-w-[618px]">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-medium mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              Privacy-first · Processes locally
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50 mb-5">
              Share screenshots{' '}
              <span className="text-emerald-500">without exposing sensitive information</span>
            </h1>

            <p className="text-lg text-zinc-500 dark:text-zinc-400 leading-relaxed mb-8">
              Automatically detect and redact emails, API keys, tokens, and personal information
              before sharing screenshots. All processing happens locally — nothing leaves your
              device.
            </p>

            <div className="flex flex-wrap gap-3">
              <a
                href="https://chrome.google.com/webstore"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button size="lg">Install Extension</Button>
              </a>
              <Link href="/pricing">
                <Button variant="secondary" size="lg">
                  Upgrade to Pro
                </Button>
              </Link>
            </div>
          </div>
        </Container>
      </section>

      {/* ── Why PixelCloak ───────────────────────────────────────── */}
      <section className="py-16 border-t border-zinc-200 dark:border-zinc-800">
        <Container>
          <h2 className="text-2xl font-semibold mb-2">Why PixelCloak</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-10">
            Built for engineers, support teams, and anyone who shares screenshots as part of their
            work.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FeatureCard
              icon={<Shield size={18} />}
              title="Privacy-first"
              description="Your screenshots never leave your browser. No cloud uploads, no server processing, no data retention."
            />
            <FeatureCard
              icon={<Cpu size={18} />}
              title="Local processing"
              description="OCR and detection run entirely on-device. Fast, offline-capable, and completely private by design."
            />
            <FeatureCard
              icon={<Zap size={18} />}
              title="Automatic detection"
              description="Recognizes emails, API keys, SSNs, credit cards, phone numbers, and JWTs without any configuration."
            />
          </div>
        </Container>
      </section>

      {/* ── Free vs Pro ──────────────────────────────────────────── */}
      <section className="py-16 border-t border-zinc-200 dark:border-zinc-800">
        <Container>
          <h2 className="text-2xl font-semibold mb-2">Features</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-10">
            Start free. Upgrade when you need more.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Free card */}
            <Card>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-1">
                Free
              </p>
              <p className="text-3xl font-semibold mb-1">$0</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">Forever</p>
              <ul className="space-y-3">
                {FREE_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
                    <Check size={15} className="text-zinc-400 dark:text-zinc-600 mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </Card>

            {/* Pro card */}
            <Card className="border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/20">
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-1">
                Pro
              </p>
              <p className="text-3xl font-semibold mb-1">$9.99</p>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">One-time payment</p>
              <ul className="space-y-3 mb-8">
                {PRO_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                    <Check size={15} className="text-emerald-500 mt-0.5 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href="/pricing">
                <Button className="w-full">Upgrade to Pro</Button>
              </Link>
            </Card>
          </div>
        </Container>
      </section>

      {/* ── FAQ ──────────────────────────────────────────────────── */}
      <section className="py-16 border-t border-zinc-200 dark:border-zinc-800">
        <Container>
          <h2 className="text-2xl font-semibold mb-10">FAQ</h2>
          {/* Also constrained to golden ratio width */}
          <div className="space-y-8 max-w-[618px]">
            {FAQ.map(({ q, a }) => (
              <div key={q}>
                <p className="font-medium mb-1.5">{q}</p>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* ── Footer ───────────────────────────────────────────────── */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8">
        <Container>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-zinc-400 dark:text-zinc-600">
            <span>© 2026 PixelCloak</span>
            <div className="flex gap-6">
              <Link href="/pricing" className="hover:text-zinc-600 dark:hover:text-zinc-400 transition-colors duration-150">
                Pricing
              </Link>
              <Link href="/login" className="hover:text-zinc-600 dark:hover:text-zinc-400 transition-colors duration-150">
                Sign in
              </Link>
            </div>
          </div>
        </Container>
      </footer>
    </div>
  )
}
