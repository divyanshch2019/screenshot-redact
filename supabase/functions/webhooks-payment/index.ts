import Stripe from 'https://esm.sh/stripe@14'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { encryptLicense } from '../_shared/crypto.ts'
import { envTag } from '../_shared/env.ts'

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
  licenseKey: string,
): Promise<void> {
  const siteUrl = Deno.env.get('SITE_URL') ?? 'https://pixelcloak.app'

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Your PixelCloak Pro License</title>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:'Inter','Segoe UI',sans-serif;color:#18181b;">

<table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 16px;">
  <tr>
    <td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">

        <!-- Logo -->
        <tr>
          <td style="padding-bottom:28px;" align="center">
            <img src="https://pixelcloak.app/images/logo_light.png" alt="PixelCloak" width="160" style="display:block;height:auto;" />
          </td>
        </tr>

        <!-- Card -->
        <tr>
          <td style="background:#ffffff;border-radius:12px;border:1px solid #e4e4e7;padding:36px 36px 32px;">

            <!-- Emerald accent bar -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:24px;">
              <tr>
                <td style="background:#10b981;border-radius:6px;height:4px;"></td>
              </tr>
            </table>

            <p style="margin:0 0 6px;font-size:18px;font-weight:600;color:#18181b;font-family:'Inter','Segoe UI',sans-serif;">
              Your Pro license is ready 🎉
            </p>
            <p style="margin:0 0 28px;font-size:14px;color:#52525b;line-height:1.6;font-family:'Inter','Segoe UI',sans-serif;">
              Thank you for upgrading to PixelCloak Pro. Your license key is below — paste it into
              the extension to unlock unlimited exports and advanced detection.
            </p>

            <!-- License key block -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
              <tr>
                <td style="background:#f4f4f5;border:1px solid #e4e4e7;border-radius:8px;padding:16px 20px;">
                  <p style="margin:0 0 6px;font-size:10px;font-weight:600;color:#71717a;text-transform:uppercase;letter-spacing:0.08em;font-family:'Inter','Segoe UI',sans-serif;">
                    License Key
                  </p>
                  <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:18px;letter-spacing:0.12em;color:#18181b;font-weight:600;">
                    ${licenseKey}
                  </p>
                </td>
              </tr>
            </table>

            <!-- Activation steps -->
            <p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#18181b;font-family:'Inter','Segoe UI',sans-serif;">To activate:</p>
            <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
              <tr><td style="padding:4px 0;font-size:13px;color:#52525b;line-height:1.6;font-family:'Inter','Segoe UI',sans-serif;">1.&nbsp; Open the <strong>PixelCloak</strong> extension in Chrome or Edge</td></tr>
              <tr><td style="padding:4px 0;font-size:13px;color:#52525b;line-height:1.6;font-family:'Inter','Segoe UI',sans-serif;">2.&nbsp; Click <strong>Settings &rarr; Already purchased? Enter license key</strong></td></tr>
              <tr><td style="padding:4px 0;font-size:13px;color:#52525b;line-height:1.6;font-family:'Inter','Segoe UI',sans-serif;">3.&nbsp; Paste your key and click <strong>Activate License</strong></td></tr>
            </table>

            <!-- CTA -->
            <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
              <tr>
                <td style="background:#10b981;border-radius:8px;">
                  <a href="${siteUrl}/account/license"
                     style="display:inline-block;color:#ffffff;font-size:14px;font-weight:500;text-decoration:none;padding:11px 22px;font-family:'Inter','Segoe UI',sans-serif;">
                    View License in Account &rarr;
                  </a>
                </td>
              </tr>
            </table>

            <!-- Divider -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:16px;">
              <tr>
                <td style="border-top:1px solid #f4f4f5;"></td>
              </tr>
            </table>

            <p style="margin:0;font-size:12px;color:#a1a1aa;line-height:1.7;font-family:'Inter','Segoe UI',sans-serif;">
              Your key is also retrievable at any time from
              <a href="${siteUrl}/account/license" style="color:#10b981;text-decoration:none;">
                ${siteUrl.replace('https://', '')}/account/license
              </a>.
            </p>

          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding-top:24px;" align="center">
            <p style="margin:0 0 4px;font-size:12px;color:#a1a1aa;font-family:'Inter','Segoe UI',sans-serif;">
              Questions? <a href="mailto:support@pixelcloak.app" style="color:#10b981;text-decoration:none;">support@pixelcloak.app</a>
            </p>
            <p style="margin:0;font-size:12px;color:#d4d4d8;font-family:'Inter','Segoe UI',sans-serif;">
              &copy; PixelCloak &mdash; Privacy-first screenshot redaction
            </p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>

</body>
</html>`

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to,
      subject: `${envTag}Your PixelCloak Pro license`,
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
    if (req.method !== 'POST') {
      return json({ error: 'Method not allowed' }, 405)
    }

    const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
    const encryptionKey = Deno.env.get('LICENSE_ENCRYPTION_KEY')

    if (!stripeKey || !webhookSecret) {
      console.error('Missing STRIPE_SECRET_KEY or STRIPE_WEBHOOK_SECRET')
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    if (!encryptionKey) {
      console.error('Missing LICENSE_ENCRYPTION_KEY')
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    const sig = req.headers.get('stripe-signature')
    if (!sig) {
      return json({ error: 'Missing stripe-signature header' }, 400)
    }

    // Raw body must be read before any parsing — Stripe verifies the exact bytes.
    const rawBody = await req.text()

    const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' })

    // Verify webhook signature. Reject immediately if invalid.
    let event: Stripe.Event
    try {
      event = await stripe.webhooks.constructEventAsync(rawBody, sig, webhookSecret)
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      console.error('Stripe signature verification failed:', msg)
      return json({ error: 'Invalid signature' }, 400)
    }

    // Only checkout.session.completed triggers license generation.
    if (event.type !== 'checkout.session.completed') {
      return json({ received: true }, 200)
    }

    const session = event.data.object as Stripe.Checkout.Session

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    )

    // Idempotency check — if this event was already processed, skip it.
    const { data: existingEvent, error: idempotencyError } = await supabase
      .from('webhook_events')
      .select('id')
      .eq('provider', 'stripe')
      .eq('event_id', event.id)
      .single()

    if (idempotencyError && idempotencyError.code !== 'PGRST116') {
      console.error('Idempotency check failed:', idempotencyError.message)
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    if (existingEvent) {
      return json({ received: true }, 200)
    }

    // Extract payment details from the completed session.
    const customerEmail = session.customer_email ?? session.customer_details?.email ?? null
    const paymentIntentId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : (session.payment_intent as Stripe.PaymentIntent | null)?.id ?? session.id

    // Link the license to a user account.
    // Prefer metadata.user_id set by billing-create-checkout (authenticated flow),
    // but verify the profile row exists first — auth.users and profiles are separate
    // tables and the profile may not yet exist, which would violate the FK constraint.
    // Fall back to email lookup, then null (unlinked) if no profile is found.
    let userId: string | null = null

    const metadataUserId = (session.metadata?.user_id as string | undefined) ?? null
    if (metadataUserId) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', metadataUserId)
        .single()

      if (profile) {
        userId = metadataUserId
      } else {
        console.warn('metadata.user_id not found in profiles — falling back to email lookup')
      }
    }

    if (!userId && customerEmail) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', customerEmail)
        .single()

      if (profile) {
        userId = profile.id as string
      } else {
        console.warn('No profile found for customer email — license will be unlinked until user registers')
      }
    }

    // Generate license key, hash it, and encrypt it for secure storage.
    // The plaintext key is sent in the confirmation email and is also
    // retrievable by the authenticated owner at /account/license.
    // It is never logged.
    const licenseKey = generateLicenseKey()
    const licenseKeyHash = await sha256hex(licenseKey)
    const licenseKeyLast4 = licenseKey.slice(-4)
    const licenseKeyEncrypted = await encryptLicense(licenseKey, encryptionKey)

    // Insert license record.
    const { error: licenseError } = await supabase.from('licenses').insert({
      user_id: userId,
      license_key_hash: licenseKeyHash,
      license_key_last4: licenseKeyLast4,
      license_key_encrypted: licenseKeyEncrypted,
      plan: 'pro',
      status: 'active',
      max_devices: 3,
    })

    if (licenseError) {
      console.error('Failed to insert license:', licenseError.message)
      // Do NOT mark event as processed — let Stripe retry.
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    // Insert billing order record.
    const { error: orderError } = await supabase.from('billing_orders').insert({
      user_id: userId,
      provider: 'stripe',
      provider_order_id: paymentIntentId,
      amount: session.amount_total,
      currency: session.currency,
      status: 'completed',
    })

    if (orderError) {
      console.error('Failed to insert billing order:', orderError.message)
    }

    // Mark event as processed. From this point the webhook is idempotent.
    await supabase.from('webhook_events').insert({
      provider: 'stripe',
      event_id: event.id,
    })

    // Send purchase confirmation email with the plaintext license key.
    const resendKey = Deno.env.get('RESEND_API_KEY')
    const fromEmail = Deno.env.get('EMAIL_FROM') ?? 'noreply@pixelcloak.app'
    if (resendKey && customerEmail) {
      await sendPurchaseEmail(customerEmail, resendKey, fromEmail, licenseKey)
    } else if (!resendKey) {
      console.warn('RESEND_API_KEY not set — purchase confirmation email not sent')
    }

    return json({ received: true }, 200)

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error('Webhook failure:', msg)
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }
})
