import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': 'https://pixelcloak.app',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, PATCH, OPTIONS',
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

  if (req.method !== 'GET' && req.method !== 'PATCH') {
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

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )

  if (req.method === 'PATCH') {
    let body: { name?: string }
    try {
      body = await req.json() as { name?: string }
    } catch {
      return json({ error: 'Invalid JSON' }, 400)
    }
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : null
    if (!name) return json({ error: 'Name is required' }, 400)

    await admin.from('profiles').update({ name }).eq('id', user.id)
    return json({ id: user.id, email: user.email, name }, 200)
  }

  // GET — return profile including name
  const { data: profile } = await admin
    .from('profiles')
    .select('name')
    .eq('id', user.id)
    .maybeSingle()

  return json({ id: user.id, email: user.email, name: profile?.name ?? null }, 200)
})
