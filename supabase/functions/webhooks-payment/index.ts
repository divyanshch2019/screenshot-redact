import Stripe from 'https://esm.sh/stripe@14'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { encryptLicense } from '../_shared/crypto.ts'

// Generate a cryptographically random license key in the format RDX-XXXX-XXXX-XXXX.
// Each segment is 4 uppercase alphanumeric characters drawn from a 36-char alphabet.
function generateLicenseKey(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  const segments: string[] = []

  for (let i = 0; i < 3; i++) {
    let segment = ''
    for (let j = 0; j < 4; j++) {
      segment += alphabet[bytes[i * 4 + j] % alphabet.length]
    }
    segments.push(segment)
  }

  return `RDX-${segments.join('-')}`
}

async function sha256hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function json(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function sendPurchaseEmail(
  to: string,
  resendKey: string,
  fromEmail: string,
): Promise<void> {
  const html = `
<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; color: #18181b; max-width: 480px; margin: 0 auto; padding: 32px 16px;">
  <p style="font-size: 18px; font-weight: 600; margin-bottom: 8px;">Your PixelCloak Pro purchase is confirmed</p>
  <p style="color: #52525b; margin-bottom: 24px;">
    Thank you for your purchase. Your PixelCloak Pro license is ready and waiting for you.
  </p>
  <p style="font-weight: 500; margin-bottom: 8px;">To retrieve your license key:</p>
  <ol style="color: #52525b; padding-left: 20px; margin-bottom: 24px;">
    <li style="margin-bottom: 6px;">Go to <a href="https://pixelcloak.app/login" style="color: #10b981;">pixelcloak.app/login</a></li>
    <li style="margin-bottom: 6px;">Sign in with the email address you used at checkout</li>
    <li style="margin-bottom: 6px;">Navigate to <strong>Account → License</strong></li>
  </ol>
  <p style="color: #52525b; margin-bottom: 24px;">
    Your full license key is displayed on that page. Copy it and enter it in the PixelCloak
    extension under Settings to activate Pro.
  </p>
  <p style="color: #71717a; font-size: 13px;">
    Questions? Reply to this email and we'll help you out.
  </p>
  <p style="color: #71717a; font-size: 13px; margin-top: 32px;">— The PixelCloak Team</p>
</body>
</html>`.trim()

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to,
      subject: 'Your PixelCloak Pro purchase is confirmed',
      html,
    }),
  })

  if (!res.ok) {
    const body = await res.text()
    console.error('Failed to send purchase confirmation email:', res.status, body)
  }
}

Deno.serve(async (req: Request) => {
  try {
    console.log('[1] Webhook received:', req.method)

    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405)
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')

    if (!stripeKey || !webhookSecret) {
      console.error('[1] Missing STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET')
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    const encryptionKey = Deno.env.get('LICENSE_ENCRYPTION_KEY')
    if (!encryptionKey) {
      console.error('[1] Missing LICENSE_ENCRYPTION_KEY')
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    const sig = req.headers.get('stripe-signature')
    console.log('[2] Stripe signature present:', !!sig)
    if (!sig) {
      return json({ error: 'Missing stripe-signature header' }, 400)
    }

    // Raw body must be read before any parsing — Stripe verifies the exact bytes.
    const rawBody = await req.text()
    console.log('[2] Raw body length:', rawBody.length)

    const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' })

    // Step 1: Verify webhook signature. Reject immediately if invalid.
    let event: Stripe.Event
    try {
      event = await stripe.webhooks.constructEventAsync(rawBody, sig, webhookSecret)
      console.log('[3] Stripe signature verified')
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('[3] Stripe signature verification failed:', msg)
      return new Response(JSON.stringify({ error: 'Invalid signature', message: msg }), { status: 400 })
    }

    console.log('[4] Event type:', event.type)

    // Only checkout.session.completed triggers license generation.
    // All other event types are acknowledged and ignored.
    if (event.type !== 'checkout.session.completed') {
      return json({ received: true }, 200)
    }

    const session = event.data.object as Stripe.Checkout.Session
    console.log('[4] Session ID:', session.id)

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Step 2: Idempotency check — if this event was already processed, skip it.
    // We check first and insert last so that a failed license write allows Stripe to retry.
    const { data: existingEvent, error: idempotencyError } = await supabase
      .from('webhook_events')
      .select('id')
      .eq('provider', 'stripe')
      .eq('event_id', event.id)
      .single()

    if (idempotencyError && idempotencyError.code !== 'PGRST116') {
      console.error('[2] Idempotency check failed:', idempotencyError)
      return new Response(JSON.stringify({ error: 'INTERNAL_ERROR', message: idempotencyError.message }), { status: 500 })
    }

    if (existingEvent) {
      console.log('[2] Event already processed, skipping')
      return json({ received: true }, 200)
    }

    // Step 3: Extract payment details from the completed session.
    const customerEmail = session.customer_email ?? session.customer_details?.email ?? null
    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : (session.payment_intent as Stripe.PaymentIntent | null)?.id ?? session.id

    // Step 4: Link the license to a user account.
    // Prefer metadata.user_id set by billing-create-checkout (authenticated flow).
    // Fall back to email lookup for legacy/unauthenticated purchases.
    let userId: string | null = (session.metadata?.user_id as string | undefined) ?? null
    console.log('[5] user_id from metadata:', userId)
    if (!userId && customerEmail) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', customerEmail)
        .single()

      if (profile) {
        userId = profile.id as string
        console.log('[5] user_id resolved from email lookup')
      } else {
        console.log('[5] No profile found for email — license will be unlinked')
      }
    }

    // Step 5: Generate license key, hash it, and encrypt it for retrieval.
    // The raw key is never logged or stored in plaintext.
    console.log('[6] Generating license key')
    const licenseKey = generateLicenseKey()
    const licenseKeyHash = await sha256hex(licenseKey)
    const licenseKeyLast4 = licenseKey.slice(-4) // last segment, e.g. "EFGH"
    const licenseKeyEncrypted = await encryptLicense(licenseKey, encryptionKey)
    console.log('[6] License key generated, last4:', licenseKeyLast4)

    // Step 6: Insert license record.
    console.log('[7] DB insert start — licenses')
    const { error: licenseError } = await supabase.from('licenses').insert({
      user_id: userId,
      license_key_hash: licenseKeyHash,
      license_key_last4: licenseKeyLast4,
      license_key_encrypted: licenseKeyEncrypted,
      plan: 'pro',
      status: 'active',
    })

    if (licenseError) {
      console.error('[7] Failed to insert license:', licenseError)
      // Do NOT mark event as processed — let Stripe retry.
      return new Response(JSON.stringify({ error: 'INTERNAL_ERROR', message: licenseError.message }), { status: 500 })
    }

    console.log('[7] License inserted successfully')

    // Step 7: Insert billing order record.
    console.log('[7] DB insert start — billing_orders')
    const { error: orderError } = await supabase.from('billing_orders').insert({
      user_id: userId,
      provider: 'stripe',
      provider_order_id: paymentIntentId,
      amount: session.amount_total,
      currency: session.currency,
      status: 'completed',
    })

    if (orderError) {
      console.error('[7] Failed to insert billing order:', orderError)
    }

    // Step 8: Mark event as processed. From this point the webhook is idempotent.
    await supabase.from('webhook_events').insert({
      provider: 'stripe',
      event_id: event.id,
    })

    // Step 9: Send purchase confirmation email if Resend is configured.
    // Email directs user to log in and retrieve their key — does NOT include the raw key.
    const resendKey = Deno.env.get('RESEND_API_KEY')
    const fromEmail = Deno.env.get('EMAIL_FROM') ?? 'noreply@pixelcloak.app'
    if (resendKey && customerEmail) {
      await sendPurchaseEmail(customerEmail, resendKey, fromEmail)
      console.log('[8] Purchase confirmation email sent')
    } else if (!resendKey) {
      console.warn('[8] RESEND_API_KEY not set — purchase confirmation email not sent')
    }

    return json({ received: true }, 200)

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    const stack = err instanceof Error ? err.stack : undefined
    console.error('Webhook failure:', msg)
    console.error('Stack:', stack)
    return new Response(JSON.stringify({ error: 'Webhook failed', message: msg }), { status: 500 })
  }
})
