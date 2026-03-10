import Container from '../components/Container'
import Footer from '../components/Footer'
import Header from '../components/Header'

export default function Contact() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Header />

      <section className="py-16">
        <Container>
          <div className="max-w-[618px]">
            <h1 className="text-3xl font-semibold mb-3">Contact</h1>
            <p className="text-zinc-500 dark:text-zinc-400 mb-10 leading-relaxed">
              We're a small team and we read every message. Expect a reply within one business day.
            </p>

            <div className="space-y-6">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
                <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2">Support</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 leading-relaxed">
                  For questions about your account, license, billing, or anything about the extension.
                </p>
                <a
                  href="mailto:support@pixelcloak.app"
                  className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  support@pixelcloak.app
                </a>
              </div>

              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 shadow-sm">
                <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wider mb-2">Privacy</p>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 leading-relaxed">
                  For data requests, privacy concerns, or account deletion.
                </p>
                <a
                  href="mailto:privacy@pixelcloak.app"
                  className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
                >
                  privacy@pixelcloak.app
                </a>
              </div>

              <p className="text-xs text-zinc-400 dark:text-zinc-600">
                Response time is typically 1 business day. For billing issues, please include your
                order email address to help us locate your account quickly.
              </p>
            </div>
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
