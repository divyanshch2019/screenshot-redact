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

export default function Terms() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SEO
        title="Terms of Service – PixelCloak"
        description="Terms of service for PixelCloak. Read our usage terms, license restrictions, and conditions of use."
        canonical="/terms"
      />
      <Header />

      <section className="py-16">
        <Container>
          <div className="max-w-[720px]">
            <div className="mb-10">
              <h1 className="text-3xl font-semibold mb-2">Terms of Service</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Last updated: March 2026</p>
            </div>

            <Section title="Acceptance of Terms">
              <p>
                By installing PixelCloak, creating an account, or purchasing a license, you agree
                to these Terms of Service. If you do not agree, do not use the service.
              </p>
            </Section>

            <Section title="The Service">
              <p>
                PixelCloak is a Chrome extension that captures browser screenshots, detects
                sensitive information using on-device processing, and allows you to redact that
                information before sharing. All image processing happens locally — no screenshot
                data is transmitted to our servers.
              </p>
              <p>
                We also provide a web application for account and license management.
              </p>
            </Section>

            <Section title="License">
              <p>
                PixelCloak Pro is licensed, not sold. When you purchase a Pro license, you receive
                a personal, non-exclusive, non-transferable license to use the extension on up to
                three devices.
              </p>
              <ul className="list-disc list-inside space-y-1 ml-2 mt-2">
                <li>
                  <strong className="text-zinc-800 dark:text-zinc-200">One-time payment:</strong>{' '}
                  Your Pro license is a lifetime license. There is no subscription or recurring
                  charge.
                </li>
                <li>
                  <strong className="text-zinc-800 dark:text-zinc-200">Device limit:</strong>{' '}
                  You may activate your license on up to 3 devices simultaneously. Activating on
                  a 4th device automatically deactivates the oldest device — no action is required
                  from you.
                </li>
                <li>
                  <strong className="text-zinc-800 dark:text-zinc-200">Personal use:</strong>{' '}
                  Licenses are for individual use only. You may not share, sell, or transfer your
                  license key to another person.
                </li>
              </ul>
            </Section>

            <Section title="Free Tier">
              <p>
                The free tier of PixelCloak allows up to 5 screenshot exports per day. Daily limits
                reset at midnight local time. Usage counts are tracked locally on your device.
              </p>
            </Section>

            <Section title="License Verification">
              <p>
                The extension periodically contacts our servers to verify your license status. This
                verification uses a hashed device identifier and an activation token — no personal
                data or screenshot content is transmitted. You can use Pro features for up to 7
                days without internet connectivity.
              </p>
            </Section>

            <Section title="Acceptable Use">
              <p>You agree not to:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>Reverse engineer, decompile, or modify the extension</li>
                <li>Attempt to bypass device limits or license verification</li>
                <li>Share, resell, or redistribute your license key</li>
                <li>Use the service for any illegal purpose</li>
                <li>Use the service to harm or deceive others</li>
              </ul>
            </Section>

            <Section title="Intellectual Property">
              <p>
                PixelCloak and all associated intellectual property are owned by PixelCloak. Nothing
                in these terms grants you ownership of or rights to the software beyond the license
                described above.
              </p>
            </Section>

            <Section title="Disclaimer of Warranties">
              <p>
                PixelCloak is provided &quot;as is&quot; without warranty of any kind. We do not
                warrant that the extension will detect all sensitive information in every screenshot.
                You are responsible for reviewing redacted content before sharing.
              </p>
            </Section>

            <Section title="Limitation of Liability">
              <p>
                To the maximum extent permitted by law, PixelCloak is not liable for any indirect,
                incidental, or consequential damages arising from your use of the service, including
                any data breach or accidental disclosure of sensitive information.
              </p>
            </Section>

            <Section title="Refunds">
              <p>
                All sales are final. PixelCloak offers a free tier so you can evaluate the product
                before purchasing. See our{' '}
                <a href="/refunds" className="text-emerald-600 dark:text-emerald-400 hover:underline">
                  Refund Policy
                </a>{' '}
                for details on limited exceptions (duplicate charges, failed deliveries).
              </p>
            </Section>

            <Section title="Changes to Terms">
              <p>
                We may update these terms from time to time. Continued use of PixelCloak after
                changes are posted constitutes acceptance. We will notify you of significant
                changes by email where possible.
              </p>
            </Section>

            <Section title="Contact">
              <p>
                Questions about these terms? Email{' '}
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
