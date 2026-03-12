import Link from 'next/link'
import Container from '../components/Container'
import Footer from '../components/Footer'
import Header from '../components/Header'
import SEO from '../components/SEO'

export default function Refunds() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SEO
        title="Refund Policy – PixelCloak"
        description="PixelCloak's refund policy. Learn about our 14-day money-back guarantee and how to request a refund."
        canonical="/refunds"
      />
      <Header />

      <section className="py-16">
        <Container>
          <div className="max-w-[720px]">
            <div className="mb-10">
              <h1 className="text-3xl font-semibold mb-2">Refund Policy</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">Last updated: March 2026</p>
            </div>

            <div className="space-y-8 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">

              <section>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-3">All Sales Are Final</h2>
                <p>
                  All purchases of PixelCloak Pro are final and non-refundable. By completing your
                  purchase, you acknowledge and agree to this policy.
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Try Before You Buy</h2>
                <p>
                  PixelCloak offers a fully functional free tier — 5 exports per day with email,
                  phone, and credit card detection — at no cost and with no credit card required.
                  We encourage you to use the free tier to evaluate the product before upgrading
                  to Pro.
                </p>
                <p className="mt-3">
                  The Pro upgrade is designed for users who have already experienced the core
                  product and want to unlock unlimited exports and advanced detection features.
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Exceptions</h2>
                <p>
                  We will consider exceptions on a case-by-case basis for:
                </p>
                <ul className="list-disc list-inside space-y-1 ml-2 mt-2">
                  <li>Duplicate purchases (charged twice for the same product)</li>
                  <li>Technical failures during checkout that result in a charge without a delivered license</li>
                </ul>
                <p className="mt-3">
                  If you believe you qualify for an exception, contact us at{' '}
                  <a
                    href="mailto:support@pixelcloak.app"
                    className="text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    support@pixelcloak.app
                  </a>{' '}
                  within 14 days of purchase with your order details.
                </p>
              </section>

              <section>
                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-3">Questions Before Purchasing</h2>
                <p>
                  Have questions about what Pro includes?{' '}
                  <Link href="/contact" className="text-emerald-600 dark:text-emerald-400 hover:underline">
                    Contact us
                  </Link>{' '}
                  before buying — we're happy to help you decide if Pro is right for you.
                </p>
              </section>

            </div>
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
