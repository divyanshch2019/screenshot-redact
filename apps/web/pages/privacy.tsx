import Container from '../components/Container'
import Footer from '../components/Footer'
import Header from '../components/Header'
import SEO from '../components/SEO'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-3">{title}</h2>
      <div className="space-y-3 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        {children}
      </div>
    </section>
  )
}

export default function Privacy() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SEO
        title="Privacy Policy – PixelCloak"
        description="PixelCloak's privacy policy. We never process or store your screenshots. All OCR and detection happens locally in your browser."
        canonical="/privacy"
      />
      <Header />

      <section className="py-16">
        <Container>
          <div className="max-w-[720px]">
            <div className="mb-10">
              <h1 className="text-3xl font-semibold mb-2">Privacy Policy</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Last updated: March 2026</p>
            </div>

            <Section title="Overview">
              <p>
                PixelCloak is a privacy-first screenshot redaction tool. Our core design principle
                is that your screenshots and their content never leave your device. All image
                processing — OCR, sensitive data detection, and redaction — happens locally in your
                browser. We do not receive, store, or process any screenshot data.
              </p>
              <p>
                This policy explains what limited information we do collect to operate the
                licensing and payment system, and how we protect it.
              </p>
            </Section>

            <Section title="Information We Collect">
              <p>
                <strong className="text-zinc-800 dark:text-zinc-200">Account information:</strong>{' '}
                When you create an account or purchase a license, we collect your email address and
                an optional display name. Your email is used for authentication, license delivery,
                and account-related communications.
              </p>
              <p>
                <strong className="text-zinc-800 dark:text-zinc-200">License and device data:</strong>{' '}
                When you activate a license on a device, we record a SHA-256 hash of your device
                identifier (never the raw ID), the device name you provide (e.g., "Chrome on macOS"),
                your extension version, and timestamps for first and last activation. License keys are
                stored encrypted using AES-256-GCM and are never stored in plaintext.
              </p>
              <p>
                <strong className="text-zinc-800 dark:text-zinc-200">Payment information:</strong>{' '}
                Payments are processed by Stripe. We receive confirmation metadata — order amount,
                currency, and transaction status — but we do not store credit card numbers or full
                payment details. Stripe's privacy policy governs how your payment data is handled.
              </p>
            </Section>

            <Section title="Information We Do NOT Collect">
              <ul className="space-y-2 list-none">
                {[
                  'Screenshot images or their content — ever',
                  'Text recognized by OCR from your screenshots',
                  'The sensitive data detected (emails, keys, SSNs, etc.)',
                  'Browsing history or website content',
                  'Usage analytics or behavioral telemetry',
                  'Location data',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold mt-0.5 shrink-0">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-3">
                Daily export counts (for the free tier limit) are tracked locally in your browser
                only and are never transmitted to our servers.
              </p>
            </Section>

            <Section title="How We Use Your Information">
              <p>We use the information we collect solely to:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Authenticate you and provide access to your account</li>
                <li>Deliver your license key after purchase</li>
                <li>Verify license validity when the extension checks in</li>
                <li>Enforce device limits (up to 3 devices per license)</li>
                <li>Send transactional emails (purchase confirmation, license delivery)</li>
                <li>Provide customer support when you contact us</li>
              </ul>
              <p>We do not sell your data, use it for advertising, or share it with third parties except as described below.</p>
            </Section>

            <Section title="Third-Party Services">
              <p>We use the following third-party services to operate PixelCloak:</p>
              <ul className="space-y-3 mt-2">
                <li>
                  <strong className="text-zinc-800 dark:text-zinc-200">Supabase</strong> — Provides
                  our database and authentication infrastructure. Your account data and hashed
                  license information are stored in Supabase-hosted PostgreSQL. Supabase is
                  SOC 2 Type 2 compliant.
                </li>
                <li>
                  <strong className="text-zinc-800 dark:text-zinc-200">Stripe</strong> — Processes
                  all payments. We never handle raw card data. Stripe is PCI DSS Level 1 certified.
                </li>
                <li>
                  <strong className="text-zinc-800 dark:text-zinc-200">Resend</strong> — Used to
                  send transactional emails (license delivery, purchase confirmation). Only your
                  email address and license information are shared for this purpose.
                </li>
              </ul>
            </Section>

            <Section title="Data Security">
              <p>
                We apply the following measures to protect your data:
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>License keys are encrypted at rest using AES-256-GCM with random initialization vectors</li>
                <li>Device identifiers are stored as SHA-256 hashes — never the raw value</li>
                <li>Activation tokens are one-time hashes that expire upon re-verification</li>
                <li>All API communication uses HTTPS/TLS</li>
                <li>Database access is restricted via row-level security policies</li>
              </ul>
            </Section>

            <Section title="Data Retention">
              <p>
                We retain your account and license data for as long as your account exists or as
                required to provide the service. Billing records are retained indefinitely for
                legal and accounting purposes. If you request account deletion, we will remove
                your personal information within 30 days, subject to legal retention obligations.
              </p>
            </Section>

            <Section title="Your Rights">
              <p>
                Depending on your jurisdiction, you may have rights to access, correct, export, or
                delete your personal data. To exercise these rights or request account deletion,
                contact us at{' '}
                <a
                  href="mailto:support@pixelcloak.app"
                  className="text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  support@pixelcloak.app
                </a>
                .
              </p>
            </Section>

            <Section title="Changes to This Policy">
              <p>
                We may update this policy from time to time. We will post any changes on this page
                with an updated date. Continued use of PixelCloak after changes constitutes
                acceptance of the updated policy.
              </p>
            </Section>

            <Section title="Contact">
              <p>
                Questions about this policy? Email us at{' '}
                <a
                  href="mailto:support@pixelcloak.app"
                  className="text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  support@pixelcloak.app
                </a>
                .
              </p>
            </Section>
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
