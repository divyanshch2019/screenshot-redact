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

  if (req.method !== 'GET') {
    return json({ error: 'Method not allowed' }, 405)
  }

  const authHeader = req.headers.get('authorization')
  if (!authHeader) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  // Validate session token via user-scoped client
  const userClient = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader, apikey: Deno.env.get('SUPABASE_ANON_KEY')! } } },
  )

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser()

  if (authError || !user) {
    return json({ error: 'UNAUTHORIZED' }, 401)
  }

  // Use service role for database query — ownership is enforced by the user_id filter.
  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  try {
    const { data: license, error: licenseError } = await admin
      .from('licenses')
      .select('plan, license_key_last4, status, max_devices')
      .eq('user_id', user.id)
      .single()

    if (licenseError || !license) {
      return json({ error: 'No license found' }, 404)
    }

    return json(
      {
        plan: license.plan as string,
        licenseLast4: license.license_key_last4 as string,
        status: license.status as string,
        maxDevices: license.max_devices as number,
      },
      200,
    )
  } catch {
    return json({ error: 'INTERNAL_ERROR' }, 500)
  }
})
