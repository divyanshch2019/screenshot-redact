import { Mail } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/router'
import { useState } from 'react'
import Button from '../components/Button'
import Card from '../components/Card'
import Container from '../components/Container'
import Header from '../components/Header'
import SEO from '../components/SEO'
import { supabase } from '../lib/supabase'

export default function Login() {
  const router = useRouter()
  const { redirect } = router.query
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const redirectTo =
      typeof redirect === 'string'
        ? `${window.location.origin}${redirect}`
        : `${window.location.origin}/account`

    const { error: authError } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    })

    setLoading(false)

    if (authError) {
      setError('Failed to send sign-in link. Please try again.')
      return
    }

    setSent(true)
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SEO
        title="Sign in – PixelCloak"
        description="Sign in to your PixelCloak account to manage your license and devices."
        noindex
      />
      <Header />

      {/* Vertically centered login card */}
      <Container>
        <div className="flex items-center justify-center min-h-[calc(100vh-56px)]">
          {/* Card width: 1000 / φ² ≈ 382px */}
          <Card className="w-full max-w-[382px]">
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-4">
                <Image src="/icons/icon-48.png" alt="PixelCloak" width={28} height={28} className="rounded-lg" />
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">PixelCloak</span>
              </div>
              <h1 className="text-xl font-semibold mb-1">Sign in to PixelCloak</h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                We'll send a secure login link to your email.
              </p>
            </div>

            {sent ? (
              <div className="text-center py-4">
                <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Mail size={18} />
                </div>
                <p className="font-medium text-sm mb-1">Check your email</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  We sent a secure login link to <strong>{email}</strong>
                </p>
              </div>
            ) : (
              <form onSubmit={handleMagicLink} className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1.5" htmlFor="email">
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-colors duration-150"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-500 dark:text-red-400">{error}</p>
                )}

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Sending…' : 'Send magic link'}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </Container>
    </div>
  )
}
