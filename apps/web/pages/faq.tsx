import { useState, useEffect, useRef } from 'react'
import { ChevronDown, Shield, MonitorDown, Globe, HelpCircle, CreditCard, Wrench } from 'lucide-react'
import Container from '../components/Container'
import Footer from '../components/Footer'
import Header from '../components/Header'
import SEO from '../components/SEO'

// ─── Types ────────────────────────────────────────────────────────────────────

type BrowserTag = 'chrome' | 'edge' | 'firefox' | 'all'

interface FAQItem {
  id: string
  q: string
  a: React.ReactNode
  tags?: BrowserTag[]
}

interface FAQSection {
  id: string
  label: string
  icon: React.ReactNode
  items: FAQItem[]
}

// ─── Browser tag badge ────────────────────────────────────────────────────────

const TAG_STYLES: Record<BrowserTag, string> = {
  chrome:  'bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950 dark:text-blue-400 dark:border-blue-900',
  edge:    'bg-teal-50 text-teal-600 border-teal-100 dark:bg-teal-950 dark:text-teal-400 dark:border-teal-900',
  firefox: 'bg-orange-50 text-orange-600 border-orange-100 dark:bg-orange-950 dark:text-orange-400 dark:border-orange-900',
  all:     'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950 dark:text-emerald-400 dark:border-emerald-900',
}

const TAG_LABELS: Record<BrowserTag, string> = {
  chrome: 'Chrome',
  edge: 'Edge',
  firefox: 'Firefox',
  all: 'All browsers',
}

function BrowserBadge({ tag }: { tag: BrowserTag }) {
  return (
    <span className={`inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full border ${TAG_STYLES[tag]}`}>
      {TAG_LABELS[tag]}
    </span>
  )
}

// ─── Step list ────────────────────────────────────────────────────────────────

function Steps({ steps }: { steps: React.ReactNode[] }) {
  return (
    <ol className="mt-3 space-y-2">
      {steps.map((step, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex-shrink-0 w-5 h-5 mt-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center">
            {i + 1}
          </span>
          <span className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{step}</span>
        </li>
      ))}
    </ol>
  )
}

// ─── Inline code ─────────────────────────────────────────────────────────────

function Code({ children }: { children: string }) {
  return (
    <code className="inline-block px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-xs font-mono text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700">
      {children}
    </code>
  )
}

// ─── External link ────────────────────────────────────────────────────────────

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2"
    >
      {children}
    </a>
  )
}

// ─── FAQ data ─────────────────────────────────────────────────────────────────

const SECTIONS: FAQSection[] = [
  {
    id: 'general',
    label: 'General',
    icon: <HelpCircle size={16} />,
    items: [
      {
        id: 'what-is-pixelcloak',
        q: 'What is PixelCloak?',
        tags: ['all'],
        a: (
          <p>
            PixelCloak is a browser extension that captures your current tab, automatically
            detects sensitive information (emails, phone numbers, API keys, credit card numbers,
            and more), and lets you redact it before exporting a clean PNG — all without
            uploading anything to a server.
          </p>
        ),
      },
      {
        id: 'what-data-detected',
        q: 'What sensitive data does PixelCloak detect?',
        tags: ['all'],
        a: (
          <div>
            <p className="mb-2">Detection is split across two tiers:</p>
            <div className="grid sm:grid-cols-2 gap-3 mt-2">
              <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500 mb-2">Free</p>
                <ul className="space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                  <li>✓ Email addresses</li>
                  <li>✓ Phone numbers</li>
                  <li>✓ Credit card numbers</li>
                  <li>✓ Manual redaction (draw anywhere)</li>
                </ul>
              </div>
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/50 dark:bg-emerald-950/30 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400 mb-2">Pro</p>
                <ul className="space-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                  <li>✓ SSN / National IDs</li>
                  <li>✓ API keys & tokens</li>
                  <li>✓ JWT tokens</li>
                  <li>✓ Custom regex patterns</li>
                </ul>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'free-limit',
        q: 'How many exports do I get for free?',
        tags: ['all'],
        a: (
          <p>
            The free tier includes <strong className="text-zinc-800 dark:text-zinc-200">5 exports per day</strong>,
            reset at midnight. Pro gives you unlimited exports. The counter resets automatically
            — no account required.
          </p>
        ),
      },
      {
        id: 'account-required',
        q: 'Do I need an account to use PixelCloak?',
        tags: ['all'],
        a: (
          <p>
            No account is needed for the free tier. An account is required only to purchase and
            manage a Pro license. You can create one at{' '}
            <ExternalLink href="https://pixelcloak.app/login">pixelcloak.app/login</ExternalLink>.
          </p>
        ),
      },
    ],
  },
  {
    id: 'privacy',
    label: 'Privacy & Security',
    icon: <Shield size={16} />,
    items: [
      {
        id: 'screenshots-uploaded',
        q: 'Are my screenshots ever uploaded to your servers?',
        tags: ['all'],
        a: (
          <p>
            Never. All image processing — capture, OCR, detection, and redaction — happens
            entirely inside your browser. No screenshot data, partial image, or pixel is
            transmitted to any server. The only network calls the extension makes are to verify
            your license.
          </p>
        ),
      },
      {
        id: 'what-permissions',
        q: 'Why does the extension need certain permissions?',
        tags: ['all'],
        a: (
          <div>
            <p className="mb-3">Each permission has a specific, minimal purpose:</p>
            <div className="space-y-2">
              {[
                { perm: 'activeTab', reason: 'Capture the currently visible tab when you click the button or use the shortcut. No other tabs are ever accessed.' },
                { perm: 'storage', reason: 'Store your settings, detection preferences, and daily usage count locally on your device.' },
                { perm: 'scripting', reason: 'Inject a script to extract visible text blocks from the page for detection — runs only on the active tab, only when triggered.' },
                { perm: 'tabs', reason: 'Open the editor in a new tab after capture.' },
              ].map(({ perm, reason }) => (
                <div key={perm} className="flex gap-3 text-sm">
                  <Code>{perm}</Code>
                  <span className="text-zinc-600 dark:text-zinc-400 leading-relaxed">{reason}</span>
                </div>
              ))}
            </div>
          </div>
        ),
      },
      {
        id: 'data-stored',
        q: 'What data is stored locally on my device?',
        tags: ['all'],
        a: (
          <p>
            Your extension settings (theme, redaction style, detection toggles), daily usage
            count, and — if you have Pro — your activation token and device ID. No screenshot
            data is ever persisted. Everything is stored in{' '}
            <Code>chrome.storage.local</Code>, which is isolated to the extension and never
            synced to the cloud.
          </p>
        ),
      },
    ],
  },
  {
    id: 'chromium',
    label: 'Chrome & Edge',
    icon: <MonitorDown size={16} />,
    items: [
      {
        id: 'install-chrome',
        q: 'How do I install PixelCloak on Chrome or Edge?',
        tags: ['chrome', 'edge'],
        a: (
          <div>
            <Steps steps={[
              <>Visit the <ExternalLink href="https://chrome.google.com/webstore">Chrome Web Store</ExternalLink> or <ExternalLink href="https://microsoftedge.microsoft.com/addons/detail/pixelcloak/hnhnekfoiehpfhmjmfialfhicmjbjbji">Edge Add-ons</ExternalLink> and search for <strong className="text-zinc-800 dark:text-zinc-200">PixelCloak</strong>.</>,
              <>Click <strong className="text-zinc-800 dark:text-zinc-200">Add to Chrome</strong> (or <strong className="text-zinc-800 dark:text-zinc-200">Get</strong> on Edge).</>,
              <>The PixelCloak icon will appear in your toolbar. Click it or press <Code>Alt+Shift+S</Code> to start.</>,
            ]} />
          </div>
        ),
      },
      {
        id: 'change-shortcut-chrome',
        q: 'How do I change the keyboard shortcut?',
        tags: ['chrome', 'edge'],
        a: (
          <div>
            <Steps steps={[
              <>Open <Code>chrome://extensions/shortcuts</Code> (Chrome) or <Code>edge://extensions/shortcuts</Code> (Edge) in your address bar.</>,
              <>Find <strong className="text-zinc-800 dark:text-zinc-200">PixelCloak</strong> in the list.</>,
              <>Click the pencil icon next to the current shortcut and press your preferred key combination.</>,
              <>The new shortcut takes effect immediately — no reload needed.</>,
            ]} />
            <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
              The default shortcut is <Code>Alt+Shift+S</Code>. You can also trigger capture by clicking the extension icon in the toolbar.
            </p>
          </div>
        ),
      },
      {
        id: 'local-file-access',
        q: 'How do I enable capturing local files (HTML, PDF)?',
        tags: ['chrome', 'edge'],
        a: (
          <div>
            <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">
              By default, extensions cannot access <Code>file://</Code> URLs. You need to grant
              permission once per browser.
            </p>
            <Steps steps={[
              <>Open <Code>chrome://extensions</Code> (Chrome) or <Code>edge://extensions</Code> (Edge).</>,
              <>Find <strong className="text-zinc-800 dark:text-zinc-200">PixelCloak</strong> and click <strong className="text-zinc-800 dark:text-zinc-200">Details</strong>.</>,
              <>Scroll down and toggle <strong className="text-zinc-800 dark:text-zinc-200">Allow access to file URLs</strong> on.</>,
              <>Open any local file in your browser and try capturing — it should work immediately.</>,
            ]} />
            <div className="mt-4 rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-3 flex gap-2">
              <span className="text-amber-500 mt-0.5">⚠</span>
              <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                This permission is browser-level and only applies to the device you set it on.
                You will need to repeat this step on other devices.
              </p>
            </div>
          </div>
        ),
      },
      {
        id: 'other-chromium',
        q: 'Does it work on Opera and other Chromium browsers?',
        tags: ['chrome'],
        a: (
          <p>
            Yes. PixelCloak is available on the{' '}
            <ExternalLink href="https://addons.opera.com/extensions/details/pixelcloak/">Opera Add-ons store</ExternalLink>{' '}
            and works on any Chromium-based browser including Brave and Vivaldi. Install as an
            unpacked extension or from the respective store.
          </p>
        ),
      },
    ],
  },
  {
    id: 'firefox',
    label: 'Firefox',
    icon: <Globe size={16} />,
    items: [
      {
        id: 'install-firefox',
        q: 'How do I install PixelCloak on Firefox?',
        tags: ['firefox'],
        a: (
          <div>
            <Steps steps={[
              <>Visit <ExternalLink href="https://addons.mozilla.org/firefox/addon/pixelcloak/">addons.mozilla.org</ExternalLink> and click <strong className="text-zinc-800 dark:text-zinc-200">Add to Firefox</strong>.</>,
              <>Confirm the permissions prompt.</>,
              <>Click the PixelCloak icon in the toolbar or press <Code>Alt+Shift+S</Code> to capture.</>,
            ]} />
          </div>
        ),
      },
      {
        id: 'change-shortcut-firefox',
        q: 'How do I change the keyboard shortcut on Firefox?',
        tags: ['firefox'],
        a: (
          <div>
            <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-400">
              Firefox does not have a direct URL shortcut for extension keyboard settings.
              Follow these steps:
            </p>
            <Steps steps={[
              <>Type <Code>about:addons</Code> in the Firefox address bar and press Enter.</>,
              <>Click the <strong className="text-zinc-800 dark:text-zinc-200">Extensions</strong> tab on the left.</>,
              <>Click the gear icon (⚙) at the top right of the extensions list.</>,
              <>Select <strong className="text-zinc-800 dark:text-zinc-200">Manage Extension Shortcuts</strong>.</>,
              <>Find <strong className="text-zinc-800 dark:text-zinc-200">PixelCloak</strong> and click the input field next to the shortcut.</>,
              <>Press your preferred key combination. It saves automatically.</>,
            ]} />
          </div>
        ),
      },
      {
        id: 'local-files-firefox',
        q: 'Can I capture local files on Firefox?',
        tags: ['firefox'],
        a: (
          <p>
            Yes — no extra permission is needed on Firefox. Unlike Chrome and Edge, Firefox
            extensions with <Code>activeTab</Code> permission can already access{' '}
            <Code>file://</Code> URLs. Just open a local file in Firefox and use PixelCloak
            normally.
          </p>
        ),
      },
      {
        id: 'firefox-differences',
        q: 'Are there any differences between the Firefox and Chrome versions?',
        tags: ['firefox'],
        a: (
          <div>
            <p className="mb-3">Functionally identical. Minor UI differences:</p>
            <ul className="space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              <li>• The "Change shortcut" link opens <Code>about:addons</Code> instructions instead of navigating directly</li>
              <li>• The "Allow local file access" setting row is hidden — not needed on Firefox</li>
              <li>• Firefox requires version 111 or newer</li>
            </ul>
          </div>
        ),
      },
    ],
  },
  {
    id: 'licensing',
    label: 'Licensing & Billing',
    icon: <CreditCard size={16} />,
    items: [
      {
        id: 'how-to-buy',
        q: 'How do I upgrade to Pro?',
        tags: ['all'],
        a: (
          <div>
            <Steps steps={[
              <>Visit <ExternalLink href="https://pixelcloak.app/pricing">pixelcloak.app/pricing</ExternalLink> and click <strong className="text-zinc-800 dark:text-zinc-200">Get Pro</strong>.</>,
              <>Complete the checkout — you will receive a license key by email.</>,
              <>Open the PixelCloak extension → Settings → Activate License.</>,
              <>Paste your license key and click Activate. Pro features unlock immediately.</>,
            ]} />
          </div>
        ),
      },
      {
        id: 'device-limit',
        q: 'How many devices can I use with one license?',
        tags: ['all'],
        a: (
          <p>
            One license supports up to{' '}
            <strong className="text-zinc-800 dark:text-zinc-200">3 devices</strong>.
            To free up a slot, log in at{' '}
            <ExternalLink href="https://pixelcloak.app/account/license">pixelcloak.app/account/license</ExternalLink>{' '}
            and remove a device. The slot becomes available immediately.
          </p>
        ),
      },
      {
        id: 'lost-license',
        q: 'I lost my license key — how do I get it back?',
        tags: ['all'],
        a: (
          <p>
            Log in to your account at{' '}
            <ExternalLink href="https://pixelcloak.app/account/license">pixelcloak.app/account/license</ExternalLink>.
            Your license key is displayed there. If you did not create an account at checkout,{' '}
            <ExternalLink href="https://pixelcloak.app/login">create one</ExternalLink> with the
            same email address used for the purchase.
          </p>
        ),
      },
      {
        id: 'refunds',
        q: 'What is your refund policy?',
        tags: ['all'],
        a: (
          <p>
            We offer a 7-day no-questions-asked refund. Contact{' '}
            <ExternalLink href="mailto:support@pixelcloak.app">support@pixelcloak.app</ExternalLink>{' '}
            with your order details and we will process the refund within one business day. See
            the full{' '}
            <ExternalLink href="https://pixelcloak.app/refunds">refund policy</ExternalLink>.
          </p>
        ),
      },
    ],
  },
  {
    id: 'troubleshooting',
    label: 'Troubleshooting',
    icon: <Wrench size={16} />,
    items: [
      {
        id: 'capture-not-working',
        q: 'The extension is not capturing the page',
        tags: ['all'],
        a: (
          <div>
            <p className="mb-3">Try these steps in order:</p>
            <Steps steps={[
              'Reload the page you want to capture, then try again.',
              <>Reload the extension: open your browser\'s extensions page, find PixelCloak, toggle it off and back on.</>,
              'Check that the extension is enabled and not blocked by a content security policy on the page.',
              <>If you are trying to capture a local file, make sure file access is enabled — see <strong className="text-zinc-800 dark:text-zinc-200">How do I enable capturing local files</strong> above.</>,
              <>Still stuck? Email <ExternalLink href="mailto:support@pixelcloak.app">support@pixelcloak.app</ExternalLink> with your browser version and a description of the page you were trying to capture.</>,
            ]} />
          </div>
        ),
      },
      {
        id: 'detection-missed',
        q: 'Detection missed some sensitive data — what can I do?',
        tags: ['all'],
        a: (
          <div>
            <p className="mb-3">A few options:</p>
            <ul className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              <li>• Use <strong className="text-zinc-800 dark:text-zinc-200">Manual Redact</strong> in the editor to draw a box over anything that was missed.</li>
              <li>• If you have Pro, add a <strong className="text-zinc-800 dark:text-zinc-200">custom regex pattern</strong> in Settings to catch your specific format on every future capture.</li>
              <li>• Found a pattern that should be detected by default? Let us know at <ExternalLink href="mailto:support@pixelcloak.app">support@pixelcloak.app</ExternalLink> — we actively update the default detection rules.</li>
            </ul>
          </div>
        ),
      },
      {
        id: 'license-not-activating',
        q: 'My license key is not activating',
        tags: ['all'],
        a: (
          <div>
            <Steps steps={[
              'Make sure you are copying the full key including any dashes (format: RDX-XXXX-XXXX-XXXX).',
              'Check that you have not already activated on 3 devices. If so, remove a device at pixelcloak.app/account/license first.',
              'Ensure you have an internet connection — activation requires a one-time server call.',
              <>Still not working? Contact <ExternalLink href="mailto:support@pixelcloak.app">support@pixelcloak.app</ExternalLink> with your license key and we will investigate.</>,
            ]} />
          </div>
        ),
      },
    ],
  },
]

// ─── Accordion item ───────────────────────────────────────────────────────────

function FAQAccordion({ item, defaultOpen = false, forceOpen = false }: { item: FAQItem; defaultOpen?: boolean; forceOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen || forceOpen)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (forceOpen) setOpen(true)
  }, [forceOpen])

  return (
    <div
      id={item.id}
      className="border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-900 shadow-[0_1px_4px_rgba(0,0,0,0.04)]"
    >
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-start justify-between gap-4 px-5 py-4 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
        aria-expanded={open}
      >
        <div className="flex flex-col gap-1.5 flex-1 min-w-0">
          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
            {item.q}
          </span>
          {item.tags && item.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {item.tags.map(tag => <BrowserBadge key={tag} tag={tag} />)}
            </div>
          )}
        </div>
        <ChevronDown
          size={16}
          className={`flex-shrink-0 mt-1 text-zinc-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <div
        ref={contentRef}
        className={`overflow-hidden transition-all duration-200 ${open ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <div className="px-5 pb-5 pt-1 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed border-t border-zinc-100 dark:border-zinc-800">
          {item.a}
        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function FAQ() {
  const [activeSection, setActiveSection] = useState('general')
  const [openItemId, setOpenItemId] = useState<string | null>(null)

  // Highlight active section in sidebar on scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id)
          }
        }
      },
      { rootMargin: '-20% 0px -70% 0px' }
    )
    SECTIONS.forEach(s => {
      const el = document.getElementById(`section-${s.id}`)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  // Open and scroll to the anchor item if URL has a hash
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const id = window.location.hash.slice(1)
      setOpenItemId(id)
      setTimeout(() => {
        const el = document.getElementById(id)
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 200)
    }
  }, [])

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SEO
        title="FAQ – PixelCloak"
        description="Frequently asked questions about PixelCloak — privacy, browser support, keyboard shortcuts, licensing, and troubleshooting."
        canonical="/faq"
      />
      <Header />

      {/* Hero */}
      <section className="pt-14 pb-10 border-b border-zinc-200 dark:border-zinc-800">
        <Container>
          <div className="max-w-[640px]">
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-3">
              Help
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-3">
              Frequently Asked Questions
            </h1>
            <p className="text-base text-zinc-500 dark:text-zinc-400 leading-relaxed">
              Everything you need to know about PixelCloak. Can't find your answer?{' '}
              <a
                href="mailto:support@pixelcloak.app"
                className="text-emerald-600 dark:text-emerald-400 hover:underline underline-offset-2"
              >
                Email us
              </a>
              .
            </p>
          </div>
        </Container>
      </section>

      {/* Body */}
      <section className="py-12">
        <Container>
          <div className="flex gap-10">

            {/* Sticky sidebar */}
            <aside className="hidden lg:block w-48 flex-shrink-0">
              <nav className="sticky top-8 space-y-0.5">
                {SECTIONS.map(s => (
                  <a
                    key={s.id}
                    href={`#section-${s.id}`}
                    onClick={e => {
                      e.preventDefault()
                      document.getElementById(`section-${s.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                      activeSection === s.id
                        ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-medium'
                        : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <span className="opacity-60">{s.icon}</span>
                    {s.label}
                  </a>
                ))}
              </nav>
            </aside>

            {/* FAQ sections */}
            <div className="flex-1 min-w-0 space-y-14">
              {SECTIONS.map(section => (
                <div key={section.id} id={`section-${section.id}`}>
                  <div className="flex items-center gap-2 mb-5">
                    <span className="text-emerald-600 dark:text-emerald-400">{section.icon}</span>
                    <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {section.label}
                    </h2>
                  </div>
                  <div className="space-y-2">
                    {section.items.map((item, i) => (
                      <FAQAccordion key={item.id} item={item} defaultOpen={i === 0 && section.id === 'general'} forceOpen={openItemId === item.id} />
                    ))}
                  </div>
                </div>
              ))}

              {/* Still need help */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100 mb-1">Still need help?</p>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">We usually respond within one business day.</p>
                </div>
                <a
                  href="mailto:support@pixelcloak.app"
                  className="flex-shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium transition-colors"
                >
                  Email support
                </a>
              </div>
            </div>

          </div>
        </Container>
      </section>

      <Footer />
    </div>
  )
}
