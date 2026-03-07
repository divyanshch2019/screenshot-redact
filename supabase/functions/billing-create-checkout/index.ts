import Stripe from 'https://esm.sh/stripe@14'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://pixelcloak.app',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}

function json(data: unknown, status: number): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  // Require a valid Supabase JWT
  const authHeader = req.headers.get('authorization')
  if (!authHeader) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_ANON_KEY')
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }

  const userClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: authHeader,
        apikey: supabaseAnonKey,
      },
    },
  })

  const { data: { user }, error: authError } = await userClient.auth.getUser()
  if (authError || !user) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  const stripeKey = Deno.env.get('STRIPE_SECRET_KEY')
  if (!stripeKey) {
    console.error('STRIPE_SECRET_KEY is not set')
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }

  const siteUrl = Deno.env.get('SITE_URL') ?? 'http://localhost:3000'
  const stripe = new Stripe(stripeKey, { apiVersion: '2024-06-20' })

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      metadata: { user_id: user.id },
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'PixelCloak Pro',
              description:
                'Lifetime license for PixelCloak — unlimited exports, custom regex detection, advanced redaction types, and activation on up to 3 devices.',
            },
            unit_amount: 999, // $9.99
          },
          quantity: 1,
        },
      ],
      success_url: `${siteUrl}/account?payment=success`,
      cancel_url: `${siteUrl}/pricing?payment=cancel`,
    })

    if (!session.url) {
      return json({ error: 'INTERNAL_ERROR' }, 500)
    }

    return json({ checkoutUrl: session.url }, 200)
  } catch (err) {
    console.error('Stripe checkout session creation failed:', err)
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }
})
