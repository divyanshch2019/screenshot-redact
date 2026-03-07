import Stripe from 'https://esm.sh/stripe@14'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
